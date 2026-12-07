import { Op } from 'sequelize';
import { sequelize } from '../db/conexion.js';
import { Conductor, Empresa, Usuario, Viaje, Ubicacion } from '../model/index.js';

const activos = ['asignado', 'conductor_en_camino', 'conductor_en_punto', 'en_curso'];

export async function consultarDisponibilidad(req, res) {
    const conductor = await Conductor.findByPk(req.user.conductor_id, { attributes: ['estado_operativo'] });
    if (!conductor) return res.status(404).json({ message: 'Conductor no encontrado' });
    return res.json({ disponible: conductor.estado_operativo === 'disponible' });
}

export async function cambiarDisponibilidad(req, res) {
    if (typeof req.body.disponible !== 'boolean') return res.status(400).json({ message: 'Indica si estás disponible' });
    try {
        await Conductor.update({ estado_operativo: req.body.disponible ? 'disponible' : 'desconectado' }, { where: { id: req.user.conductor_id } });
        return res.json({ disponible: req.body.disponible });
    } catch { return res.status(500).json({ message: 'No se pudo actualizar la disponibilidad' }); }
}

export async function actualizarPosicionDisponible(req, res) {
    const { latitud, longitud } = req.body;
    if (typeof latitud !== 'number' || !Number.isFinite(latitud) || Math.abs(latitud) > 90 || typeof longitud !== 'number' || !Number.isFinite(longitud) || Math.abs(longitud) > 180) return res.status(400).json({ message: 'Coordenadas no válidas' });
    try {
        const guardada = await sequelize.transaction(async (transaction) => {
            const conductor = await Conductor.findByPk(req.user.conductor_id, { transaction, lock: transaction.LOCK.UPDATE });
            if (!conductor || conductor.estado_operativo !== 'disponible') return false;
            const anterior = await Ubicacion.findOne({ where: { conductor_id: conductor.id, viaje_id: null }, order: [['id', 'DESC']], transaction });
            if (anterior) await anterior.update({ latitud, longitud, fecha_registro: new Date() }, { transaction });
            else await Ubicacion.create({ conductor_id: conductor.id, viaje_id: null, latitud, longitud }, { transaction });
            return true;
        });
        return guardada ? res.sendStatus(204) : res.status(409).json({ message: 'Activa tu disponibilidad primero' });
    } catch { return res.status(500).json({ message: 'No se pudo actualizar la ubicación' }); }
}

export async function conductoresDisponibles(req, res) {
    try {
        const conductores = await Conductor.findAll({
            where: { estado_operativo: 'disponible', estado_aprobacion: 'aprobado' },
            attributes: ['id'],
            include: [{ model: Usuario, as: 'usuario', attributes: [], where: { estado: 'activo' } }, { model: Empresa, as: 'empresa', attributes: [], where: { estado: 'activo' } }],
        });
        const ids = conductores.map((c) => c.id);
        if (!ids.length) return res.json([]);
        const [ocupados, ubicaciones] = await Promise.all([
            Viaje.findAll({ where: { conductor_id: { [Op.in]: ids }, estado: { [Op.in]: activos } }, attributes: ['conductor_id'], raw: true }),
            Ubicacion.findAll({ where: { conductor_id: { [Op.in]: ids }, viaje_id: null, fecha_registro: { [Op.gte]: new Date(Date.now() - 60000) } }, order: [['fecha_registro', 'DESC']], raw: true }),
        ]);
        const ocupadosIds = new Set(ocupados.map((v) => v.conductor_id));
        const vistos = new Set();
        return res.json(ubicaciones.filter((u) => !ocupadosIds.has(u.conductor_id) && !vistos.has(u.conductor_id) && vistos.add(u.conductor_id)).map((u) => ({ id: u.conductor_id, latitud: Number(u.latitud), longitud: Number(u.longitud) })));
    } catch { return res.status(500).json({ message: 'No se pudieron consultar los conductores' }); }
}
