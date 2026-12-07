import { Pasajero } from '../model/index.js';
import { Op } from 'sequelize';

const INTERVALO_FOTO = 30 * 24 * 60 * 60 * 1000;

function tipoImagen(datos) {
    if (datos.length >= 3 && datos[0] === 0xff && datos[1] === 0xd8 && datos[2] === 0xff) return 'image/jpeg';
    if (datos.length >= 8 && datos.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'image/png';
    if (datos.length >= 12 && datos.toString('ascii', 0, 4) === 'RIFF' && datos.toString('ascii', 8, 12) === 'WEBP') return 'image/webp';
    return null;
}

export async function obtenerFotoPasajero(req, res) {
    try {
        const pasajero = await Pasajero.unscoped().findOne({ where: { usuario_id: req.user.id }, attributes: ['foto_datos', 'foto_tipo'] });
        if (!pasajero?.foto_datos) return res.sendStatus(404);
        return res.set({ 'Content-Type': pasajero.foto_tipo, 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff' }).send(pasajero.foto_datos);
    } catch { return res.status(500).json({ message: 'No se pudo cargar la foto' }); }
}

export async function guardarFotoPasajero(req, res) {
    if (!Buffer.isBuffer(req.body) || !req.body.length || req.body.length > 2 * 1024 * 1024) return res.status(400).json({ message: 'Selecciona una imagen de hasta 2 MB' });
    const tipo = tipoImagen(req.body);
    if (!tipo || tipo !== req.get('Content-Type')?.split(';')[0].toLowerCase()) return res.status(400).json({ message: 'Usa una imagen JPG, PNG o WebP válida' });
    try {
        const ahora = new Date();
        const [actualizadas] = await Pasajero.update(
            { foto_datos: req.body, foto_tipo: tipo, foto_actualizada_en: ahora },
            { where: { usuario_id: req.user.id, [Op.or]: [{ foto_actualizada_en: null }, { foto_actualizada_en: { [Op.lte]: new Date(ahora.getTime() - INTERVALO_FOTO) } }] } },
        );
        if (actualizadas) return res.json({ message: 'Foto actualizada' });
        const pasajero = await Pasajero.unscoped().findOne({ where: { usuario_id: req.user.id }, attributes: ['foto_actualizada_en'] });
        if (!pasajero) return res.status(404).json({ message: 'Perfil no encontrado' });
        return res.status(429).json({ message: 'Solo puedes cambiar tu foto cada 30 días', proximo_cambio: new Date(new Date(pasajero.foto_actualizada_en).getTime() + INTERVALO_FOTO).toISOString() });
    } catch { return res.status(500).json({ message: 'No se pudo guardar la foto' }); }
}
