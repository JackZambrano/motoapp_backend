import { Op } from 'sequelize';
import { Conductor, Viaje } from '../model/index.js';

const ESTADOS_ACTIVOS = ['asignado', 'conductor_en_camino', 'conductor_en_punto', 'en_curso'];

// El bloqueo del conductor serializa ofertas y asignaciones simultáneas para él.
export async function conductorDisponible(conductorId, transaction) {
    const conductor = await Conductor.findByPk(conductorId, { transaction, lock: transaction.LOCK.UPDATE });
    if (!conductor) return false;
    const activo = await Viaje.findOne({
        where: { conductor_id: conductorId, estado: { [Op.in]: ESTADOS_ACTIVOS } },
        transaction,
        lock: transaction.LOCK.UPDATE,
    });
    return !activo;
}
