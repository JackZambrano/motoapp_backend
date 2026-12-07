import { Op } from 'sequelize';
import { Viaje } from '../model/index.js';
import { reintentarBloqueo } from '../utils/reintentar-bloqueo.js';

// La condición se evalúa en la misma actualización: no modifica viajes que
// hayan sido asignados mientras se ejecuta el proceso.
export async function caducarSolicitudes(ahora = new Date()) {
    const [actualizadas] = await reintentarBloqueo(() => Viaje.update(
        { estado: 'caducado' },
        { where: { estado: { [Op.in]: ['pendiente', 'en_negociacion'] }, fecha_caducidad: { [Op.lte]: ahora } } },
    ));
    return actualizadas;
}

export function iniciarCaducidad(intervaloMs = 5000) {
    let ejecutando = false;
    const ejecutar = async () => {
        if (ejecutando) return;
        ejecutando = true;
        try {
            await caducarSolicitudes();
        } catch (error) {
            console.error('Error al actualizar solicitudes caducadas:', error);
        } finally {
            ejecutando = false;
        }
    };
    void ejecutar();
    const temporizador = setInterval(ejecutar, intervaloMs);
    temporizador.unref();
    return () => clearInterval(temporizador);
}
