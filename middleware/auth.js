import jwt from 'jsonwebtoken';
import { TOKEN_KEY } from '../config/config.js';
import { Usuario, Conductor, Empresa } from '../model/index.js';

/**
 * Verifica el JWT y recarga el usuario desde la base de datos.
 *
 * No basta con confiar en el contenido del token: si una cuenta se suspende
 * o un conductor deja de estar habilitado, el token emitido antes debe dejar
 * de servir. Por eso en cada petición se consulta el estado actual.
 */
export const verifyToken = async (req, res, next) => {
  try {
    const tokenHeader = req.header('Authorization');

    if (!tokenHeader || !tokenHeader.startsWith('Bearer ')) {
      return res.status(401).json({ message: 'Debes iniciar sesión' });
    }

    const token = tokenHeader.slice('Bearer '.length).trim();

    let payload;
    try {
      payload = jwt.verify(token, TOKEN_KEY);
    } catch {
      return res.status(401).json({ message: 'Sesión inválida o expirada' });
    }

    const usuario = await Usuario.findByPk(payload.id, {
      attributes: ['id', 'nombres', 'apellidos', 'email', 'telefono', 'rol', 'estado', 'version_sesion', 'cambio_password_obligatorio'],
      include: [
        {
          model: Conductor,
          as: 'conductor',
          attributes: ['id', 'empresa_id', 'placa', 'color', 'estado_aprobacion', 'estado_operativo'],
          include: [{ model: Empresa, as: 'empresa', attributes: ['id', 'estado'] }],
        },
        {
          model: Empresa,
          as: 'empresa_administrada',
          attributes: ['id', 'nombre', 'estado'],
        },
      ],
    });

    if (!usuario) {
      return res.status(401).json({ message: 'Sesión inválida o expirada' });
    }

    if (Number(payload.version_sesion ?? 0) !== Number(usuario.version_sesion)) {
      return res.status(401).json({ message: 'Sesión inválida o expirada' });
    }

    if (usuario.estado !== 'activo') {
      return res.status(403).json({ message: 'La cuenta está suspendida' });
    }

    if (usuario.rol === 'conductor') {
      if (!usuario.conductor) {
        return res.status(403).json({ message: 'El conductor no está registrado en una empresa' });
      }
      if (usuario.conductor.estado_aprobacion !== 'aprobado') {
        return res.status(403).json({ message: 'La cuenta del conductor no está habilitada' });
      }
      if (!usuario.conductor.empresa || usuario.conductor.empresa.estado !== 'activo') {
        return res.status(403).json({ message: 'La empresa no está habilitada' });
      }
    }

    if (['conductor', 'administrador'].includes(usuario.rol) && usuario.cambio_password_obligatorio && !(req.baseUrl === '/api/usuarios' && req.path === '/cambiar-password-temporal' && req.method === 'POST')) {
      return res.status(403).json({ codigo: 'CAMBIO_PASSWORD_OBLIGATORIO', message: 'Debes cambiar tu contraseña temporal antes de continuar.' });
    }

    let empresaId = null;

    if (usuario.rol === 'conductor') {
      empresaId = usuario.conductor.empresa_id;
    } else if (usuario.rol === 'administrador') {
      if (!usuario.empresa_administrada) {
        return res.status(403).json({ message: 'El administrador no tiene una empresa asignada' });
      }
      if (usuario.empresa_administrada.estado !== 'activo') {
        return res.status(403).json({ message: 'La empresa está suspendida' });
      }
      empresaId = usuario.empresa_administrada.id;
    }

    req.usuario = usuario;
    req.user = {
      id: usuario.id,
      rol: usuario.rol,
      empresa_id: empresaId,
      conductor_id: usuario.conductor?.id ?? null,
    };

    return next();
  } catch (error) {
    console.error('Error al verificar el token:', error);
    return res.status(500).json({ message: 'No se pudo validar la sesión' });
  }
};
