import { Pasajero, DestinoGuardado } from '../model/index.js';

const datosValidos = ({ nombre, direccion, latitud, longitud }) => {
    const coordenada = (valor, limite) => (typeof valor === 'number' || (typeof valor === 'string' && valor.trim() !== ''))
        && Number.isFinite(Number(valor)) && Math.abs(Number(valor)) <= limite;
    return typeof nombre === 'string' && !!nombre.trim() && nombre.trim().length <= 100
        && typeof direccion === 'string' && !!direccion.trim() && direccion.trim().length <= 255
        && coordenada(latitud, 90) && coordenada(longitud, 180);
};

export const destinos = async (req, res) => {
    try {
        const pasajero = await Pasajero.findOne({ where: { usuario_id: req.user.id } });
        if (!pasajero) return res.status(403).json({ message: 'Perfil de pasajero no disponible' });
        const where = { pasajero_id: pasajero.id };
        if (req.method === 'GET' && !req.params.id) {
            return res.json(await DestinoGuardado.findAll({ where, order: [['nombre', 'ASC']] }));
        }
        if (req.method === 'POST') {
            if (!datosValidos(req.body)) return res.status(400).json({ message: 'Nombre, dirección y coordenadas válidas son obligatorios' });
            const { nombre, direccion, latitud, longitud } = req.body;
            const destino = await DestinoGuardado.create({ pasajero_id: pasajero.id, nombre: nombre.trim(), direccion: direccion.trim(), latitud, longitud });
            return res.status(201).json(destino);
        }
        const destino = await DestinoGuardado.findOne({ where: { ...where, id: req.params.id } });
        if (!destino) return res.status(404).json({ message: 'Destino no encontrado' });
        if (req.method === 'GET') return res.json(destino);
        if (req.method === 'DELETE') {
            await destino.destroy();
            return res.status(204).send();
        }
        if (!datosValidos(req.body)) return res.status(400).json({ message: 'Nombre, dirección y coordenadas válidas son obligatorios' });
        const { nombre, direccion, latitud, longitud } = req.body;
        await destino.update({ nombre: nombre.trim(), direccion: direccion.trim(), latitud, longitud });
        return res.json(destino);
    } catch (error) {
        console.error('Error al gestionar destinos:', error);
        return res.status(500).json({ message: 'No se pudo gestionar el destino' });
    }
};
