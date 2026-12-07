import { sequelize } from '../db/conexion.js';
import { Viaje, Encomienda } from '../model/index.js';

const registrar = (accion) => async (req, res) => {
    try {
        const resultado = await sequelize.transaction(async (transaction) => {
            const viaje = await Viaje.findByPk(req.params.id, { transaction, lock: transaction.LOCK.UPDATE });
            if (!viaje || viaje.tipo_servicio !== 'encomienda') return { status: 404, message: 'Encomienda no encontrada' };
            if (viaje.conductor_id !== req.user.conductor_id) return { status: 403, message: 'No tienes asignado este servicio' };
            const encomienda = await Encomienda.findOne({ where: { viaje_id: viaje.id }, transaction });
            if (!encomienda) return { status: 404, message: 'Encomienda no encontrada' };
            const ahora = new Date();
            if (accion === 'recogida') {
                if (viaje.estado !== 'conductor_en_punto' || encomienda.estado_entrega !== 'pendiente') return { status: 409, message: 'La encomienda no está lista para recogida' };
                await encomienda.update({ estado_entrega: 'recogida', fecha_recogida: ahora }, { transaction });
                await viaje.update({ estado: 'en_curso', fecha_inicio: ahora }, { transaction });
            } else {
                if (viaje.estado !== 'en_curso' || encomienda.estado_entrega !== 'recogida') return { status: 409, message: 'Debes registrar la recogida antes de la entrega' };
                await encomienda.update({ estado_entrega: 'entregada', fecha_entrega: ahora }, { transaction });
                await viaje.update({ estado: 'finalizado', fecha_finalizacion: ahora }, { transaction });
            }
            return {};
        });
        if (resultado.status) return res.status(resultado.status).json({ message: resultado.message });
        return res.json({ message: accion === 'recogida' ? 'Recogida registrada' : 'Entrega registrada' });
    } catch (error) {
        console.error('Error al actualizar encomienda:', error);
        return res.status(500).json({ message: 'No se pudo actualizar la encomienda' });
    }
};

export const registrarRecogida = registrar('recogida');
export const registrarEntrega = registrar('entrega');
