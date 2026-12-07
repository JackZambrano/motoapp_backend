import bcrypt from 'bcryptjs';
import { Op } from 'sequelize';
import { sequelize } from '../db/conexion.js';
import { Empresa, Usuario, Conductor, Viaje, Oferta, Ubicacion, Calificacion } from '../model/index.js';
import { soloDigitos, rucValido } from '../utils/validacion-campos.js';

const texto = (v, max, requerido = true) => typeof v === 'string' && v.trim().length <= max && (!requerido || !!v.trim());
const activos = ['asignado', 'conductor_en_camino', 'conductor_en_punto', 'en_curso'];
const emailValido = v => texto(v, 150) && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim());
const datosValidos = d => texto(d.nombre, 150) && rucValido(d.identificacion) && texto(d.direccion ?? '', 255, false) && (!d.telefono || soloDigitos(d.telefono)) && (!d.correo || emailValido(d.correo));

export async function listarEmpresas(_req, res) {
    try {
        const [empresas, conductores, pasajeros] = await Promise.all([
            Empresa.findAll({ attributes: ['id', 'nombre', 'identificacion', 'direccion', 'telefono', 'correo', 'estado'], include: [{ model: Usuario, as: 'administrador', attributes: ['id', 'nombres', 'apellidos', 'email', 'telefono'] }], order: [['id', 'DESC']] }),
            Conductor.findAll({ attributes: ['empresa_id', 'estado_aprobacion'], raw: true }),
            Usuario.count({ where: { rol: 'pasajero', estado: 'activo' } }),
        ]);
        const filas = empresas.map(empresa => {
            const datos = empresa.toJSON();
            const propios = conductores.filter(c => Number(c.empresa_id) === Number(datos.id));
            return { ...datos, conductores_total: propios.length, conductores_habilitados: propios.filter(c => c.estado_aprobacion === 'aprobado').length };
        });
        return res.json({ empresas: filas, pasajeros_habilitados: pasajeros });
    } catch { return res.status(500).json({ message: 'No se pudieron cargar las empresas.' }); }
}

export async function registrarEmpresa(req, res) {
    const d = req.body;
    if (!datosValidos(d) || !texto(d.admin_nombres, 100) || !texto(d.admin_apellidos ?? '', 100, false) || !soloDigitos(d.admin_telefono) || !emailValido(d.admin_email) || typeof d.admin_password !== 'string' || d.admin_password.length < 8 || Buffer.byteLength(d.admin_password, 'utf8') > 72) return res.status(400).json({ message: 'Revisa los datos: el RUC debe tener 13 dígitos y los teléfonos 10. La contraseña debe tener al menos 8 caracteres y hasta 72 bytes.' });
    try {
        const hash = await bcrypt.hash(d.admin_password, 10);
        const empresa = await sequelize.transaction(async transaction => {
            const admin = await Usuario.create({ nombres: d.admin_nombres.trim(), apellidos: (d.admin_apellidos || '').trim(), telefono: d.admin_telefono.trim(), email: d.admin_email.trim().toLowerCase(), password: hash, rol: 'administrador', estado: 'activo', cambio_password_obligatorio: true }, { transaction });
            return Empresa.create({ nombre: d.nombre.trim(), identificacion: d.identificacion.trim(), direccion: d.direccion?.trim() || null, telefono: d.telefono?.trim() || null, correo: d.correo?.trim().toLowerCase() || null, administrador_id: admin.id, estado: 'activo' }, { transaction });
        });
        return res.status(201).json({ message: 'Empresa y administrador creados.', id: empresa.id });
    } catch (error) {
        if (error.name === 'SequelizeUniqueConstraintError') return res.status(409).json({ message: 'La identificación o el correo del administrador ya están registrados.' });
        return res.status(500).json({ message: 'No se pudo crear la empresa.' });
    }
}

export async function editarEmpresa(req, res) {
    const d = req.body;
    if (!datosValidos(d)) return res.status(400).json({ message: 'Revisa los datos de la empresa.' });
    try {
        const empresa = await Empresa.findByPk(req.params.id);
        if (!empresa) return res.status(404).json({ message: 'Empresa no encontrada.' });
        await empresa.update({ nombre: d.nombre.trim(), identificacion: d.identificacion.trim(), direccion: d.direccion?.trim() || null, telefono: d.telefono?.trim() || null, correo: d.correo?.trim().toLowerCase() || null });
        return res.json({ message: 'Empresa actualizada.' });
    } catch (error) {
        if (error.name === 'SequelizeUniqueConstraintError') return res.status(409).json({ message: 'La identificación ya está registrada.' });
        return res.status(500).json({ message: 'No se pudo actualizar la empresa.' });
    }
}

export async function cambiarEstadoEmpresa(req, res) {
    if (typeof req.body.activa !== 'boolean') return res.status(400).json({ message: 'Indica el estado de la empresa.' });
    try {
        const resultado = await sequelize.transaction(async transaction => {
            const empresa = await Empresa.findByPk(req.params.id, { transaction, lock: transaction.LOCK.UPDATE });
            if (!empresa) return 404;
            if (!req.body.activa) {
                const activo = await Viaje.findOne({ where: { empresa_id: empresa.id, estado: { [Op.in]: activos } }, transaction, lock: transaction.LOCK.UPDATE });
                if (activo) return 409;
            }
            await empresa.update({ estado: req.body.activa ? 'activo' : 'suspendido' }, { transaction });
            return 200;
        });
        if (resultado === 404) return res.status(404).json({ message: 'Empresa no encontrada.' });
        if (resultado === 409) return res.status(409).json({ message: 'La empresa tiene un servicio activo. Espera a que finalice para suspenderla.' });
        return res.json({ message: req.body.activa ? 'Empresa reactivada.' : 'Empresa suspendida.' });
    } catch { return res.status(500).json({ message: 'No se pudo cambiar el estado de la empresa.' }); }
}

export async function eliminarEmpresa(req, res) {
    if (typeof req.body?.confirmacion !== 'string') return res.status(400).json({ message: 'Confirma la identificación de la empresa.' });
    try {
        const resultado = await sequelize.transaction(async transaction => {
            const empresa = await Empresa.findByPk(req.params.id, { transaction, lock: transaction.LOCK.UPDATE });
            if (!empresa) return 404;
            if (req.body.confirmacion !== empresa.identificacion) return 400;
            if (empresa.estado !== 'suspendido') return 409;
            const conductores = await Conductor.findAll({ where: { empresa_id: empresa.id }, attributes: ['id', 'usuario_id'], transaction, lock: transaction.LOCK.UPDATE });
            const conductorIds = conductores.map(c => c.id);
            const usuarioIds = conductores.map(c => c.usuario_id);
            const filtroViajes = { [Op.or]: [{ empresa_id: empresa.id }, ...(conductorIds.length ? [{ conductor_id: { [Op.in]: conductorIds } }] : [])] };
            const activo = await Viaje.findOne({ where: { ...filtroViajes, estado: { [Op.in]: activos } }, transaction, lock: transaction.LOCK.UPDATE });
            if (activo) return 409;
            const viajes = await Viaje.findAll({ where: filtroViajes, attributes: ['id'], transaction, lock: transaction.LOCK.UPDATE });
            const viajeIds = viajes.map(v => v.id);
            const filtrosOfertas = [ ...(viajeIds.length ? [{ viaje_id: { [Op.in]: viajeIds } }] : []), ...(conductorIds.length ? [{ conductor_id: { [Op.in]: conductorIds } }] : []), ...(usuarioIds.length ? [{ usuario_id: { [Op.in]: usuarioIds } }] : []) ];
            if (filtrosOfertas.length) await Oferta.destroy({ where: { [Op.or]: filtrosOfertas }, transaction });
            if (conductorIds.length) {
                await Ubicacion.destroy({ where: { conductor_id: { [Op.in]: conductorIds } }, transaction });
                await Calificacion.destroy({ where: { conductor_id: { [Op.in]: conductorIds } }, transaction });
            }
            if (viajeIds.length) await Viaje.destroy({ where: { id: { [Op.in]: viajeIds } }, transaction });
            if (conductorIds.length) await Conductor.destroy({ where: { id: { [Op.in]: conductorIds } }, transaction });
            const adminId = empresa.administrador_id;
            await empresa.destroy({ transaction });
            if (adminId) usuarioIds.push(adminId);
            if (usuarioIds.length) await Usuario.destroy({ where: { id: { [Op.in]: usuarioIds }, rol: { [Op.in]: ['conductor', 'administrador'] } }, transaction });
            return 200;
        });
        if (resultado === 404) return res.status(404).json({ message: 'Empresa no encontrada.' });
        if (resultado === 400) return res.status(400).json({ message: 'La identificación no coincide.' });
        if (resultado === 409) return res.status(409).json({ message: 'Suspende la empresa y espera a que finalicen sus servicios activos antes de eliminarla.' });
        return res.json({ message: 'Empresa y datos asociados eliminados definitivamente.' });
    } catch (error) {
        console.error('No se pudo eliminar la empresa:', error.name);
        return res.status(500).json({ message: 'No se pudo eliminar la empresa. No se aplicaron cambios.' });
    }
}
