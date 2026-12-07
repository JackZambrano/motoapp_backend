import { DispositivoPush } from '../model/DispositivoPushModel.js';

const tokenValido = (token) => typeof token === 'string' && /^[A-Za-z0-9_:\-.]{20,512}$/.test(token);
export const registrarDispositivo = async (req, res) => {
    if (!tokenValido(req.body.token)) return res.status(400).json({ message: 'Identificador de dispositivo no válido.' });
    try {
        await DispositivoPush.upsert({ token: req.body.token, usuario_id: req.user.id, version_sesion: req.usuario.version_sesion });
        return res.sendStatus(204);
    } catch (error) {
        console.error('No se pudo registrar el dispositivo:', error.message);
        return res.status(500).json({ message: 'No se pudo registrar el dispositivo.' });
    }
};
export const quitarDispositivo = async (req, res) => {
    if (!tokenValido(req.body.token)) return res.status(400).json({ message: 'Identificador de dispositivo no válido.' });
    try {
        await DispositivoPush.destroy({ where: { token: req.body.token, usuario_id: req.user.id } });
        return res.sendStatus(204);
    } catch { return res.status(500).json({ message: 'No se pudo retirar el dispositivo.' }); }
};
