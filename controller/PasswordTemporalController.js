import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { sequelize } from '../db/conexion.js';
import { Usuario } from '../model/index.js';
import { TOKEN_KEY, JWT_EXPIRES_IN } from '../config/config.js';

export async function cambiarPasswordTemporal(req, res) {
    const { actual, nueva } = req.body;
    if (typeof actual !== 'string' || !actual || typeof nueva !== 'string' || nueva.length < 8 || Buffer.byteLength(nueva, 'utf8') > 72 || actual === nueva) {
        return res.status(400).json({ message: 'Usa una contraseña distinta de al menos 8 caracteres y hasta 72 bytes.' });
    }
    try {
        const resultado = await sequelize.transaction(async transaction => {
            const usuario = await Usuario.findByPk(req.user.id, { transaction, lock: transaction.LOCK.UPDATE });
            if (!usuario || !['conductor', 'administrador'].includes(usuario.rol) || !usuario.cambio_password_obligatorio || !await bcrypt.compare(actual, usuario.password)) return null;
            await usuario.update({ password: await bcrypt.hash(nueva, 10), cambio_password_obligatorio: false, version_sesion: usuario.version_sesion + 1 }, { transaction });
            return usuario;
        });
        if (!resultado) return res.status(400).json({ message: 'La contraseña temporal es incorrecta o ya fue cambiada.' });
        const token = jwt.sign({ id: resultado.id, rol: resultado.rol, version_sesion: resultado.version_sesion }, TOKEN_KEY, { expiresIn: JWT_EXPIRES_IN });
        return res.json({ token, message: 'Contraseña actualizada.' });
    } catch (error) {
        console.error('No se pudo cambiar la contraseña temporal:', error.name);
        return res.status(500).json({ message: 'No se pudo actualizar la contraseña.' });
    }
}
