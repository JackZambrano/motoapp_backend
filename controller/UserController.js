import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { randomBytes } from 'node:crypto';
import { OAuth2Client } from 'google-auth-library';
import { sequelize } from '../db/conexion.js';
import { Usuario, Pasajero, Conductor, Empresa } from '../model/index.js';
import { TOKEN_KEY, JWT_EXPIRES_IN, GOOGLE_CLIENT_ID } from '../config/config.js';
import { nombreCompleto } from '../utils/serializers.js';
import { soloDigitos, cedulaValida, correoValido, textoValido } from '../utils/validacion-campos.js';

const ROLES_VALIDOS = ['pasajero', 'conductor', 'administrador', 'superadministrador'];

const datosPublicos = (usuario) => ({
    id: usuario.id,
    nombre: nombreCompleto(usuario),
    nombres: usuario.nombres,
    apellidos: usuario.apellidos,
    email: usuario.email,
    telefono: usuario.telefono,
    rol: usuario.rol,
    estado: usuario.estado,
    placa: usuario.conductor?.placa ?? null,
    color: usuario.conductor?.color ?? null,
    cambio_password_obligatorio: Boolean(usuario.cambio_password_obligatorio),
});

const firmarToken = (usuario) => jwt.sign(
    { id: usuario.id, rol: usuario.rol, version_sesion: usuario.version_sesion ?? 0 },
    TOKEN_KEY,
    { expiresIn: JWT_EXPIRES_IN },
);

const googleClient = new OAuth2Client(GOOGLE_CLIENT_ID);

export const LoginGoogle = async (req, res) => {
    const { credential, telefono, password } = req.body;
    if (typeof credential !== 'string' || credential.length > 10000) return res.status(400).json({ message: 'Credencial de Google no válida' });
    let perfil;
    try {
        const ticket = await googleClient.verifyIdToken({ idToken: credential, audience: GOOGLE_CLIENT_ID });
        perfil = ticket.getPayload();
        if (!perfil?.sub || !perfil.email || perfil.email_verified !== true) throw new Error('Correo sin verificar');
    } catch {
        return res.status(401).json({ message: 'No se pudo verificar la cuenta de Google. Inténtalo nuevamente.' });
    }
    try {
        let usuario = await Usuario.findOne({ where: { google_sub: perfil.sub } });
        if (!usuario) {
            const email = perfil.email.trim().toLowerCase();
            usuario = await Usuario.findOne({ where: { email } });
            if (usuario) {
                if (usuario.rol !== 'pasajero' || usuario.estado !== 'activo' || usuario.google_sub) return res.status(403).json({ message: 'No se puede vincular esta cuenta. Inicia sesión con tu método habitual.' });
                if (typeof password !== 'string' || !password) return res.status(409).json({ codigo: 'REQUIERE_PASSWORD', message: 'Para vincular Google, confirma la contraseña de tu cuenta existente.' });
                if (!await bcrypt.compare(password, usuario.password)) return res.status(401).json({ message: 'Contraseña incorrecta.' });
                const [actualizados] = await Usuario.update({ google_sub: perfil.sub }, { where: { id: usuario.id, google_sub: null, estado: 'activo', rol: 'pasajero' } });
                if (actualizados !== 1) return res.status(409).json({ message: 'La cuenta cambió; intenta iniciar sesión nuevamente.' });
                usuario.google_sub = perfil.sub;
            } else {
                if (!soloDigitos(telefono)) return res.status(409).json({ codigo: 'REQUIERE_TELEFONO', message: 'Indica un teléfono de exactamente 10 dígitos.' });
                const hash = await bcrypt.hash(randomBytes(32).toString('hex'), 10);
                usuario = await sequelize.transaction(async (transaction) => {
                    const nuevo = await Usuario.create({ nombres: (perfil.given_name || perfil.name || 'Pasajero').slice(0, 100), apellidos: (perfil.family_name || '').slice(0, 100), email, telefono: telefono.trim(), password: hash, google_sub: perfil.sub, rol: 'pasajero', estado: 'activo' }, { transaction });
                    await Pasajero.create({ usuario_id: nuevo.id }, { transaction });
                    return nuevo;
                });
            }
        }
        if (usuario.rol !== 'pasajero' || usuario.estado !== 'activo') return res.status(403).json({ message: 'La cuenta no está habilitada para acceder.' });
        return res.json({ token: firmarToken(usuario), usuario: datosPublicos(usuario) });
    } catch (error) {
        if (error.name === 'SequelizeUniqueConstraintError') return res.status(409).json({ message: 'La cuenta cambió; intenta iniciar sesión nuevamente.' });
        console.error('Error en inicio de sesión con Google:', error.message);
        return res.status(500).json({ message: 'No se pudo iniciar sesión con Google.' });
    }
};

export const RegisterUser = async (req, res) => {
    try {
        const {
            Usuario: nombre,
            nombres,
            apellidos,
            Password,
            Email,
            Phone,
            telefono,
        } = req.body;

        const nombresFinal = typeof (nombres || nombre) === 'string' ? (nombres || nombre).trim() : '';
        const telefonoFinal = typeof (telefono || Phone) === 'string' ? (telefono || Phone).trim() : '';

        if (!nombresFinal || !Email || !Password || !telefonoFinal) {
            return res.status(400).json({
                message: 'Nombres, correo, teléfono y contraseña son obligatorios',
            });
        }
        if (!textoValido(nombresFinal, 100) || !textoValido(apellidos ?? '', 100, false) || !correoValido(Email) || !soloDigitos(telefonoFinal) || typeof Password !== 'string' || Password.length < 8 || Buffer.byteLength(Password, 'utf8') > 72) return res.status(400).json({ message: 'Revisa el nombre, correo y teléfono de 10 dígitos. La contraseña debe tener al menos 8 caracteres y hasta 72 bytes.' });

        const existente = await Usuario.findOne({ where: { email: Email } });
        if (existente) {
            return res.status(409).json({ message: 'El correo ya está registrado' });
        }

        const passwordHash = await bcrypt.hash(Password, 10);

        const usuario = await sequelize.transaction(async (transaction) => {
            const nuevoUsuario = await Usuario.create({
                nombres: nombresFinal,
                apellidos: (apellidos || '').trim(),
                email: Email,
                telefono: telefonoFinal,
                password: passwordHash,
                rol: 'pasajero',
                estado: 'activo',
            }, { transaction });

            await Pasajero.create({ usuario_id: nuevoUsuario.id }, { transaction });

            return nuevoUsuario;
        });

        return res.status(201).json({
            message: 'Usuario creado correctamente',
            token: firmarToken(usuario),
            data: datosPublicos(usuario),
            usuario: datosPublicos(usuario),
        });
    } catch (error) {
        console.error('Error al registrar usuario:', error);
        return res.status(500).json({ error: 'No se pudo registrar el usuario' });
    }
};

export const Login = async (req, res) => {
    try {
        const { Email, Password, email, password } = req.body;
        const correo = Email || email;
        const clave = Password || password;

        if (typeof correo !== 'string' || !correo.trim() || typeof clave !== 'string' || !clave) {
            return res.status(400).json({ success: false, message: 'Correo y contraseña son obligatorios' });
        }

        const user = await Usuario.findOne({
            where: { email: correo },
            include: [{ model: Conductor, as: 'conductor', attributes: ['placa', 'color'] }],
        });

        if (!user) {
            return res.status(401).json({ success: false, message: 'Credenciales incorrectas' });
        }

        const passwordValida = await bcrypt.compare(clave, user.password);
        if (!passwordValida) {
            return res.status(401).json({ success: false, message: 'Credenciales incorrectas' });
        }

        if (user.estado !== 'activo') {
            return res.status(403).json({ success: false, message: 'La cuenta está suspendida' });
        }

        return res.json({
            success: true,
            message: 'Bienvenido',
            token: firmarToken(user),
            usuario: datosPublicos(user),
        });
    } catch (error) {
        console.error('Error en login:', error);
        return res.status(500).json({ error: 'No se pudo iniciar sesión' });
    }
};

export const crearConductor = async (req, res) => {
    try {
        const {
            Usuario: nombre,
            nombres,
            apellidos,
            Email,
            Phone,
            telefono,
            Password,
            identificacion,
            licencia,
            matricula_vehiculo,
            placa,
            color,
            numero_unidad,
            fotografia,
            documentacion,
        } = req.body;

        // La empresa nunca se toma del cliente: es la del administrador
        // autenticado (RN-06, RNF-04).
        const empresaId = req.user?.empresa_id;

        if (!empresaId) {
            return res.status(403).json({ message: 'El administrador no tiene una empresa asignada' });
        }

        const empresa = await Empresa.findByPk(empresaId);
        if (!empresa) {
            return res.status(400).json({ message: 'La empresa no existe' });
        }
        if (empresa.estado !== 'activo') {
            return res.status(403).json({ message: 'La empresa está suspendida' });
        }

        const nombresFinal = typeof (nombres || nombre) === 'string' ? (nombres || nombre).trim() : '';
        const telefonoFinal = typeof (telefono || Phone) === 'string' ? (telefono || Phone).trim() : '';

        const faltantes = [
            ['nombres', nombresFinal],
            ['email', Email],
            ['teléfono', telefonoFinal],
            ['contraseña', Password],
            ['identificación', identificacion],
            ['licencia', licencia],
            ['matrícula del vehículo', matricula_vehiculo],
            ['placa', placa],
            ['color', color],
        ].filter(([, valor]) => !valor).map(([campo]) => campo);

        if (faltantes.length > 0) {
            return res.status(400).json({
                message: `Faltan datos obligatorios: ${faltantes.join(', ')}`,
            });
        }
        if (!textoValido(nombresFinal, 100) || !textoValido(apellidos ?? '', 100, false) || !correoValido(Email) || !soloDigitos(telefonoFinal) || !cedulaValida(identificacion) || !textoValido(licencia, 50) || !textoValido(matricula_vehiculo, 30) || !textoValido(placa, 15) || !textoValido(color, 30)) return res.status(400).json({ message: 'Revisa los datos: la cédula y el teléfono deben tener 10 dígitos.' });

        if (typeof Password !== 'string' || Password.length < 8 || Buffer.byteLength(Password, 'utf8') > 72) {
            return res.status(400).json({ message: 'La contraseña temporal debe tener al menos 8 caracteres y hasta 72 bytes.' });
        }
        if (numero_unidad != null && (typeof numero_unidad !== 'string' || !numero_unidad.trim() || numero_unidad.trim().length > 20)) {
            return res.status(400).json({ message: 'El número de unidad debe tener entre 1 y 20 caracteres.' });
        }

        const existente = await Usuario.findOne({ where: { email: Email } });
        if (existente) {
            return res.status(409).json({ message: 'El correo ya está registrado' });
        }

        const passwordHash = await bcrypt.hash(Password, 10);

        const conductor = await sequelize.transaction(async (transaction) => {
            const usuario = await Usuario.create({
                nombres: nombresFinal,
                apellidos: (apellidos || '').trim(),
                email: Email,
                telefono: telefonoFinal,
                password: passwordHash,
                rol: 'conductor',
                estado: 'activo',
                cambio_password_obligatorio: true,
            }, { transaction });

            return Conductor.create({
                usuario_id: usuario.id,
                empresa_id: empresa.id,
                numero_unidad: numero_unidad?.trim() || null,
                identificacion,
                licencia,
                matricula_vehiculo,
                placa,
                color,
                fotografia: fotografia ?? null,
                documentacion: documentacion ?? null,
                estado_aprobacion: 'aprobado',
                estado_operativo: 'desconectado',
            }, { transaction });
        });

        return res.status(201).json({
            message: 'Conductor creado exitosamente',
            data: {
                id: conductor.id,
                usuario_id: conductor.usuario_id,
                empresa_id: conductor.empresa_id,
                placa: conductor.placa,
                color: conductor.color,
            },
        });
    } catch (error) {
        console.error('Error al crear conductor:', error);
        return res.status(500).json({ error: 'No se pudo crear el conductor' });
    }
};

export const listarRoles = (_req, res) => res.json({ roles: ROLES_VALIDOS });
