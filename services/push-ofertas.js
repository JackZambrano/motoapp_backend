import { applicationDefault, cert, getApps, initializeApp } from 'firebase-admin/app';
import { getMessaging } from 'firebase-admin/messaging';
import { Op } from 'sequelize';
import { DispositivoPush } from '../model/DispositivoPushModel.js';
import { Usuario, Conductor, Empresa, Viaje } from '../model/index.js';

// La oferta no depende de Firebase; nunca incluir datos personales en el aviso.
export async function enviarAvisoOferta(usuarioId, viajeId, tipo) {
    if (!process.env.GOOGLE_APPLICATION_CREDENTIALS && !process.env.FIREBASE_SERVICE_ACCOUNT_JSON) return;
    try {
        const usuario = await Usuario.findByPk(usuarioId, { attributes: ['id', 'estado', 'version_sesion'] });
        if (!usuario || usuario.estado !== 'activo') return;
        const dispositivos = await DispositivoPush.findAll({ where: { usuario_id: usuarioId, version_sesion: usuario.version_sesion } });
        if (!dispositivos.length) return;
        const credential = process.env.FIREBASE_SERVICE_ACCOUNT_JSON ? cert(JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT_JSON)) : applicationDefault();
        const app = getApps()[0] || initializeApp({ credential });
        for (const dispositivo of dispositivos) {
            try {
                await getMessaging(app).send({
                    token: dispositivo.token,
                    notification: { title: tipo === 'conductor_llego' ? 'Tu conductor llegó' : tipo === 'nueva_solicitud' ? 'Nueva solicitud de servicio' : 'Nueva respuesta a tu solicitud', body: ({ conductor_llego: 'El conductor llegó al punto de recogida.', oferta: 'Un conductor aceptó tu tarifa.', contraoferta: 'Un conductor envió una contraoferta.', pasajero_contraoferta: 'El pasajero envió una contraoferta.', pasajero_acepto: 'El pasajero confirmó tu oferta.', pasajero_rechazo: 'El pasajero rechazó tu oferta.', nueva_solicitud: 'Hay un servicio disponible en el radar.' })[tipo] || 'Tienes una respuesta a tu solicitud.' },
                    data: { viaje_id: String(viajeId), usuario_id: String(usuarioId), tipo: ['nueva_solicitud', 'conductor_llego'].includes(tipo) ? tipo : 'oferta' },
                    android: { priority: 'high' },
                });
            } catch (error) {
                if (['messaging/registration-token-not-registered', 'messaging/invalid-registration-token'].includes(error.code)) await dispositivo.destroy();
                else console.error('No se pudo enviar el aviso push:', error.code || 'error');
            }
        }
    } catch (error) { console.error('No se pudo preparar el aviso push:', error.code || error.message); }
}

// Solo conductores habilitados y libres; un fallo de FCM no afecta a la solicitud.
export async function avisarNuevaSolicitud(viajeId) {
    if (!process.env.GOOGLE_APPLICATION_CREDENTIALS && !process.env.FIREBASE_SERVICE_ACCOUNT_JSON) return;
    try {
        const conductores = await Conductor.findAll({
            where: { estado_operativo: 'disponible', estado_aprobacion: 'aprobado' },
            attributes: ['id', 'usuario_id'],
            include: [
                { model: Usuario, as: 'usuario', attributes: [], where: { estado: 'activo' } },
                { model: Empresa, as: 'empresa', attributes: [], where: { estado: 'activo' } },
            ],
        });
        if (!conductores.length) return;
        const activos = await Viaje.findAll({ where: { conductor_id: { [Op.in]: conductores.map(c => c.id) }, estado: { [Op.in]: ['asignado', 'conductor_en_camino', 'conductor_en_punto', 'en_curso'] } }, attributes: ['conductor_id'], raw: true });
        const ocupados = new Set(activos.map(v => Number(v.conductor_id)));
        const disponibles = conductores.filter(c => !ocupados.has(Number(c.id)));
        for (let i = 0; i < disponibles.length; i += 20) {
            await Promise.all(disponibles.slice(i, i + 20).map(c => enviarAvisoOferta(c.usuario_id, viajeId, 'nueva_solicitud')));
        }
    } catch (error) { console.error('No se pudo preparar el aviso de nueva solicitud:', error.code || 'error'); }
}
