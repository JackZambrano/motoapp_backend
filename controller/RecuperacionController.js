import { createHash, randomBytes } from 'node:crypto';
import bcrypt from 'bcryptjs';
import nodemailer from 'nodemailer';
import { DataTypes } from 'sequelize';
import { sequelize } from '../db/conexion.js';
import { Usuario } from '../model/index.js';

const Recuperacion = sequelize.define('RecuperacionContrasena', {
    usuario_id: { type: DataTypes.INTEGER, primaryKey: true },
    token_hash: { type: DataTypes.STRING(64), allowNull: false },
    expira: { type: DataTypes.DATE, allowNull: false },
}, { tableName: 'recuperacion_contrasena', timestamps: false });
const hashToken = (token) => createHash('sha256').update(token).digest('hex');
const respuestaGenerica = 'Si la cuenta existe, recibirás un enlace de recuperación.';

export const solicitarRecuperacion = async (req, res) => {
    const email = req.body.email;
    if (typeof email !== 'string' || email.length > 150 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) return res.status(400).json({ message: 'Ingresa un correo válido.' });
    const { SMTP_USER, SMTP_PASSWORD, RESET_BASE_URL } = process.env;
    if (!SMTP_USER || !SMTP_PASSWORD || !RESET_BASE_URL) return res.status(503).json({ message: 'La recuperación aún no está configurada.' });
    let base;
    try {
        base = new URL(RESET_BASE_URL);
        if (base.protocol !== 'https:' && !(base.protocol === 'http:' && ['localhost', '127.0.0.1'].includes(base.hostname))) throw new Error('URL insegura');
    } catch { return res.status(503).json({ message: 'La recuperación aún no está configurada.' }); }
    try {
        const usuario = await Usuario.findOne({ where: { email: email.trim().toLowerCase(), estado: 'activo' } });
        if (usuario) {
            const token = randomBytes(32).toString('hex');
            await Recuperacion.upsert({ usuario_id: usuario.id, token_hash: hashToken(token), expira: new Date(Date.now() + 15 * 60 * 1000) });
            const enlace = new URL('/restablecer-contrasena', base);
            enlace.hash = token;
            const correo = nodemailer.createTransport({ service: 'gmail', auth: { user: SMTP_USER, pass: SMTP_PASSWORD } });
            await correo.sendMail({ from: SMTP_USER, to: usuario.email, subject: 'Recuperación de contraseña', text: `Para elegir una nueva contraseña abre este enlace en los próximos 15 minutos:\n\n${enlace.href}\n\nSi no solicitaste este cambio, ignora este correo.` });
        }
        return res.json({ message: respuestaGenerica });
    } catch (error) {
        console.error('Error al procesar recuperación:', error.code || 'error');
        return res.json({ message: respuestaGenerica });
    }
};

export const restablecerContrasena = async (req, res) => {
    const { token, password } = req.body;
    if (typeof token !== 'string' || !/^[a-f0-9]{64}$/.test(token) || typeof password !== 'string' || password.length < 8 || Buffer.byteLength(password, 'utf8') > 72) return res.status(400).json({ message: 'El enlace o la contraseña no son válidos. Usa entre 8 y 72 bytes para la contraseña.' });
    try {
        const passwordHash = await bcrypt.hash(password, 10);
        const exito = await sequelize.transaction(async (transaction) => {
            const recuperacion = await Recuperacion.findOne({ where: { token_hash: hashToken(token) }, transaction, lock: transaction.LOCK.UPDATE });
            if (!recuperacion || new Date(recuperacion.expira) <= new Date()) return false;
            const usuario = await Usuario.findByPk(recuperacion.usuario_id, { transaction, lock: transaction.LOCK.UPDATE });
            if (!usuario || usuario.estado !== 'activo') return false;
            await usuario.update({ password: passwordHash, version_sesion: usuario.version_sesion + 1, cambio_password_obligatorio: false }, { transaction });
            await recuperacion.destroy({ transaction });
            return true;
        });
        return exito ? res.json({ message: 'Contraseña actualizada. Ya puedes iniciar sesión.' }) : res.status(400).json({ message: 'El enlace no es válido o ha caducado.' });
    } catch (error) {
        console.error('Error al restablecer contraseña:', error.message);
        return res.status(500).json({ message: 'No se pudo actualizar la contraseña.' });
    }
};
