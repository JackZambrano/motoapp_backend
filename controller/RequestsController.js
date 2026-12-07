import { Op, fn, col } from 'sequelize';
import { createHash } from 'node:crypto';
import { sequelize } from '../db/conexion.js';
import {
    Pasajero,
    Usuario,
    Viaje,
    Oferta,
    Conductor,
    Encomienda,
    Empresa,
    Calificacion,
    Ubicacion,
    Notificacion,
} from '../model/index.js';
import { enviarAvisoOferta, avisarNuevaSolicitud } from '../services/push-ofertas.js';
import { soloDigitos, textoValido } from '../utils/validacion-campos.js';
import { serializarViaje, serializarSolicitudDisponible } from '../utils/serializers.js';
import { tarifaValida } from '../utils/tarifa.js';
import { conductorDisponible } from '../utils/disponibilidad-conductor.js';
import { esAdministrador, esSuperadministrador, puedeAccederEmpresa } from '../middleware/roles.js';

const ESTADOS_ACTIVOS = ['asignado', 'conductor_en_camino', 'conductor_en_punto', 'en_curso'];

const ESTADOS_DISPONIBLES = ['pendiente', 'en_negociacion'];

// Transiciones aceptadas desde el frontend actual y desde el nuevo esquema.
const TRANSICIONES_ESTADO = {
    aceptado: 'asignado',
    asignado: 'asignado',
    conductor_en_camino: 'conductor_en_camino',
    llegado: 'conductor_en_punto',
    conductor_en_punto: 'conductor_en_punto',
    en_curso: 'en_curso',
    finalizado: 'finalizado',
};

const SIGUIENTES_ESTADOS = {
    asignado: ['conductor_en_camino', 'conductor_en_punto'],
    conductor_en_camino: ['conductor_en_punto'],
    conductor_en_punto: ['en_curso'],
    en_curso: ['finalizado'],
};

const incluirDetalle = [
    {
        model: Pasajero,
        as: 'pasajero',
        include: [{
            model: Usuario,
            as: 'usuario',
            attributes: ['id', 'nombres', 'apellidos', 'telefono'],
        }],
    },
    {
        model: Conductor,
        as: 'conductor',
        include: [{
            model: Usuario,
            as: 'usuario',
            attributes: ['id', 'nombres', 'apellidos', 'telefono'],
        }],
    },
    { model: Encomienda, as: 'encomienda' },
];

export const historialPasajero = async (req, res) => {
    try {
        const pasajero = await Pasajero.findOne({ where: { usuario_id: req.user.id } });
        if (!pasajero) return res.status(403).json({ message: 'Perfil de pasajero no disponible' });
        const viajes = await Viaje.findAll({
            where: { pasajero_id: pasajero.id, estado: 'finalizado' },
            include: [
                ...incluirDetalle.map((item) => item.as === 'conductor' ? { ...item, include: [...item.include, { model: Empresa, as: 'empresa', attributes: ['nombre'] }] } : item),
                { model: Calificacion, as: 'calificacion' },
            ],
            order: [['fecha_finalizacion', 'DESC']],
        });
        return res.json(viajes.map(serializarViaje));
    } catch (error) {
        return responderError(res, error, 'Error al obtener el historial');
    }
};

export const servicioActivoPasajero = async (req, res) => {
    try {
        const pasajero = await Pasajero.findOne({ where: { usuario_id: req.user.id } });
        if (!pasajero) return res.status(403).json({ message: 'Perfil de pasajero no disponible' });
        const viaje = await Viaje.findOne({
            where: { pasajero_id: pasajero.id, estado: { [Op.in]: ESTADOS_ACTIVOS } },
            include: incluirDetalle,
            order: [['fecha_asignacion', 'DESC'], ['id', 'DESC']],
        });
        return res.json({ activo: Boolean(viaje), viaje: viaje ? serializarViaje(viaje) : null });
    } catch (error) { return responderError(res, error, 'No se pudo consultar el servicio activo'); }
};

export const solicitudPendientePasajero = async (req, res) => {
    try {
        const pasajero = await Pasajero.findOne({ where: { usuario_id: req.user.id } });
        if (!pasajero) return res.status(403).json({ message: 'Perfil de pasajero no disponible' });
        const viajes = await Viaje.findAll({
            where: { pasajero_id: pasajero.id, estado: { [Op.in]: ESTADOS_DISPONIBLES }, fecha_caducidad: { [Op.gt]: new Date() } },
            order: [['fecha_solicitud', 'DESC'], ['id', 'DESC']],
        });
        const solicitudes = viajes.map(serializarViaje);
        return res.json({ pendiente: solicitudes.length > 0, viaje: solicitudes[0] ?? null, viajes: solicitudes });
    } catch (error) { return responderError(res, error, 'No se pudo consultar la solicitud pendiente'); }
};

export const calificarViaje = async (req, res) => {
    const { puntuacion, comentario } = req.body;
    if (!Number.isInteger(puntuacion) || puntuacion < 1 || puntuacion > 5 || (comentario != null && typeof comentario !== 'string') || (typeof comentario === 'string' && comentario.length > 2000)) {
        return res.status(400).json({ message: 'La puntuación debe ser un número entero entre 1 y 5 y el comentario válido' });
    }
    try {
        const resultado = await sequelize.transaction(async (transaction) => {
            const pasajero = await Pasajero.findOne({ where: { usuario_id: req.user.id }, transaction });
            if (!pasajero) return { status: 403, message: 'Perfil de pasajero no disponible' };
            const viaje = await Viaje.findOne({ where: { id: req.params.id, pasajero_id: pasajero.id }, transaction, lock: transaction.LOCK.UPDATE });
            if (!viaje) return { status: 404, message: 'Servicio no encontrado' };
            if (viaje.estado !== 'finalizado' || !viaje.conductor_id) return { status: 409, message: 'Solo puedes calificar un servicio finalizado' };
            if (await Calificacion.findOne({ where: { viaje_id: viaje.id }, transaction })) return { status: 409, message: 'Este servicio ya fue calificado' };
            const calificacion = await Calificacion.create({ viaje_id: viaje.id, pasajero_id: pasajero.id, conductor_id: viaje.conductor_id, puntuacion, comentario: comentario?.trim() || null }, { transaction });
            return { calificacion };
        });
        if (resultado.status) return res.status(resultado.status).json({ message: resultado.message });
        return res.status(201).json(resultado.calificacion);
    } catch (error) {
        if (error.name === 'SequelizeUniqueConstraintError') {
            return res.status(409).json({ message: 'Este servicio ya fue calificado' });
        }
        return responderError(res, error, 'Error al guardar la calificación');
    }
};

const errorConEstado = (mensaje, status) => {
    const error = new Error(mensaje);
    error.status = status;
    return error;
};

const responderError = (res, error, mensaje) => {
    console.error(`${mensaje}:`, error.message);
    const status = error.status || 500;
    return res.status(status).json({
        message: status === 500 ? mensaje : error.message,
    });
};

/** Devuelve el pasajero del usuario autenticado, creándolo si aún no existe. */
const pasajeroDelUsuario = async (usuarioId, transaction) => {
    const pasajero = await Pasajero.findOne({ where: { usuario_id: usuarioId }, transaction });
    if (pasajero) return pasajero;
    return Pasajero.create({ usuario_id: usuarioId }, { transaction });
};

/**
 * Indica si el usuario autenticado puede consultar un viaje concreto:
 * el pasajero dueño, el conductor asignado, un administrador de la empresa
 * del viaje o el superadministrador.
 */
const puedeVerViaje = (req, viaje) => {
    if (esSuperadministrador(req)) return true;

    if (req.user.rol === 'pasajero') {
        return Number(viaje.pasajero?.usuario_id) === Number(req.user.id);
    }

    if (req.user.rol === 'conductor') {
        return viaje.conductor_id !== null
            && Number(viaje.conductor_id) === Number(req.user.conductor_id);
    }

    if (esAdministrador(req)) {
        return puedeAccederEmpresa(req, viaje.empresa_id);
    }

    return false;
};

export const actualizarUbicacion = async (req, res) => {
    const { latitud, longitud } = req.body;
    if (typeof latitud !== 'number' || !Number.isFinite(latitud) || Math.abs(latitud) > 90 ||
        typeof longitud !== 'number' || !Number.isFinite(longitud) || Math.abs(longitud) > 180) {
        return res.status(400).json({ message: 'Coordenadas no válidas' });
    }
    try {
        const resultado = await sequelize.transaction(async (transaction) => {
            const viaje = await Viaje.findByPk(req.params.id, { transaction, lock: transaction.LOCK.UPDATE });
            if (!viaje || Number(viaje.conductor_id) !== Number(req.user.conductor_id)) return 404;
            if (!ESTADOS_ACTIVOS.includes(viaje.estado)) return 409;
            const ubicacion = await Ubicacion.findOne({ where: { viaje_id: viaje.id, conductor_id: viaje.conductor_id }, transaction });
            if (ubicacion) await ubicacion.update({ latitud, longitud, fecha_registro: new Date() }, { transaction });
            else await Ubicacion.create({ viaje_id: viaje.id, conductor_id: viaje.conductor_id, latitud, longitud }, { transaction });
            return 200;
        });
        if (resultado === 404) return res.status(404).json({ message: 'Servicio no encontrado' });
        if (resultado === 409) return res.status(409).json({ message: 'El servicio no está activo' });
        return res.sendStatus(204);
    } catch (error) { return responderError(res, error, 'No se pudo guardar la ubicación'); }
};

export const obtenerUbicacion = async (req, res) => {
    try {
        const pasajero = await Pasajero.findOne({ where: { usuario_id: req.user.id } });
        const viaje = pasajero && await Viaje.findOne({ where: { id: req.params.id, pasajero_id: pasajero.id, estado: { [Op.in]: ESTADOS_ACTIVOS } } });
        if (!viaje) return res.status(404).json({ message: 'Servicio activo no encontrado' });
        const ubicacion = await Ubicacion.findOne({ where: { viaje_id: viaje.id, conductor_id: viaje.conductor_id }, order: [['fecha_registro', 'DESC']] });
        return res.json(ubicacion ? { latitud: Number(ubicacion.latitud), longitud: Number(ubicacion.longitud), fecha_registro: ubicacion.fecha_registro } : null);
    } catch (error) { return responderError(res, error, 'No se pudo consultar la ubicación'); }
};

export const cancelarSolicitud = async (req, res) => {
    try {
        const resultado = await sequelize.transaction(async (transaction) => {
            const pasajero = await Pasajero.findOne({ where: { usuario_id: req.user.id }, transaction });
            if (!pasajero) return 404;
            const viaje = await Viaje.findOne({ where: { id: req.params.id, pasajero_id: pasajero.id }, transaction, lock: transaction.LOCK.UPDATE });
            if (!viaje) return 404;
            if (!ESTADOS_DISPONIBLES.includes(viaje.estado)) return 409;
            await viaje.update({ estado: 'cancelado' }, { transaction });
            await Oferta.update({ estado: 'expirada', fecha_respuesta: new Date() }, { where: { viaje_id: viaje.id, estado: 'pendiente' }, transaction });
            return 200;
        });
        if (resultado === 404) return res.status(404).json({ message: 'Solicitud no encontrada' });
        if (resultado === 409) return res.status(409).json({ message: 'La solicitud ya tiene un conductor asignado o dejó de estar disponible' });
        return res.json({ message: 'Solicitud cancelada' });
    } catch (error) { return responderError(res, error, 'No se pudo cancelar la solicitud'); }
};

// 1. CREAR SOLICITUD (pasajero)
export const crearSolicitud = async (req, res) => {
    try {
        const { origen, destino, precio, tipo } = req.body;
        const clave = req.get('Idempotency-Key');
        if (clave && !/^[a-zA-Z0-9-]{16,64}$/.test(clave)) return res.status(400).json({ message: 'Identificador de solicitud no válido' });
        const camposHash = ['origen', 'destino', 'precio', 'tipo', 'latitud_origen', 'longitud_origen', 'latitud_destino', 'longitud_destino', 'descripcion', 'tipo_objeto', 'tamano', 'destinatario', 'contacto_destinatario', 'observaciones', 'direccion_entrega'];
        for (const campo of ['referencia_origen', 'referencia_destino']) {
            if (req.body[campo] != null && (typeof req.body[campo] !== 'string' || req.body[campo].length > 255)) {
                return res.status(400).json({ message: 'Las referencias deben tener como máximo 255 caracteres' });
            }
        }
        const referencias = [req.body.referencia_origen?.trim() || null, req.body.referencia_destino?.trim() || null];
        const contenidoHash = camposHash.map((campo) => req.body[campo] ?? null);
        if (referencias.some(Boolean)) contenidoHash.push(...referencias);
        const hash = clave ? createHash('sha256').update(JSON.stringify(contenidoHash)).digest('hex') : null;

        if (!textoValido(origen, 255) || !textoValido(destino, 255)) {
            return res.status(400).json({ message: 'Origen y destino son obligatorios' });
        }

        for (const ubicacion of ['origen', 'destino']) {
            const latitud = req.body[`latitud_${ubicacion}`];
            const longitud = req.body[`longitud_${ubicacion}`];
            const ausente = (valor) => valor === null || valor === undefined;
            const valida = (valor, limite) => (typeof valor === 'number' || (typeof valor === 'string' && valor.trim() !== '')) && Number.isFinite(Number(valor)) && Math.abs(Number(valor)) <= limite;
            if (!(ausente(latitud) && ausente(longitud)) && !(valida(latitud, 90) && valida(longitud, 180))) {
                return res.status(400).json({ message: `Coordenadas de ${ubicacion} no válidas` });
            }
        }

        if (!tarifaValida(precio)) {
            return res.status(400).json({ message: 'La tarifa mínima es $0,75 y debe variar en pasos de $0,25' });
        }

        const tipoServicio = tipo === 'encomienda' ? 'encomienda' : 'viaje';
        if (tipoServicio === 'encomienda') {
            const campos = ['descripcion', 'destinatario', 'contacto_destinatario'];
            if (campos.some((campo) => typeof req.body[campo] !== 'string' || !req.body[campo].trim())) {
                return res.status(400).json({ message: 'Completa la descripción y los datos del destinatario' });
            }
            if (!textoValido(req.body.descripcion, 255) || !textoValido(req.body.destinatario, 150) || !soloDigitos(req.body.contacto_destinatario)) return res.status(400).json({ message: 'Revisa la descripción, el destinatario y su teléfono de 10 dígitos.' });
        }
        const resultado = await sequelize.transaction(async (transaction) => {
            const pasajero = await pasajeroDelUsuario(req.user.id, transaction);

            // El bloqueo del pasajero serializa reintentos simultáneos de la misma cuenta.
            await Pasajero.findByPk(pasajero.id, { transaction, lock: transaction.LOCK.UPDATE });
            if (clave) {
                const existente = await Viaje.findOne({ where: { pasajero_id: pasajero.id, clave_solicitud: clave }, transaction, lock: transaction.LOCK.UPDATE });
                if (existente) {
                    if (existente.hash_solicitud !== hash) throw errorConEstado('El identificador ya se usó para otra solicitud', 409);
                    return { viaje: existente, nuevo: false };
                }
            }

            // La lectura bloqueante ve los cambios confirmados después de esperar
            // el bloqueo del pasajero, incluso con REPEATABLE READ de MariaDB.
            const ahora = new Date();
            const vigente = await Viaje.findOne({
                where: {
                    pasajero_id: pasajero.id,
                    [Op.or]: [
                        { estado: { [Op.in]: ESTADOS_ACTIVOS } },
                        { estado: { [Op.in]: ESTADOS_DISPONIBLES }, fecha_caducidad: { [Op.gt]: ahora } },
                    ],
                },
                transaction,
                lock: transaction.LOCK.UPDATE,
            });
            if (vigente) throw errorConEstado('Ya tienes una solicitud vigente o un servicio en curso. Termínalo o cancela la solicitud antes de crear otra.', 409);
            const fechaCaducidad = new Date(ahora.getTime() + 5 * 60 * 1000);

            const nuevoViaje = await Viaje.create({
                pasajero_id: pasajero.id,
                clave_solicitud: clave || null,
                hash_solicitud: hash,
                tipo_servicio: tipoServicio,
                origen,
                destino,
                referencia_origen: referencias[0],
                referencia_destino: referencias[1],
                latitud_origen: req.body.latitud_origen ?? null,
                longitud_origen: req.body.longitud_origen ?? null,
                latitud_destino: req.body.latitud_destino ?? null,
                longitud_destino: req.body.longitud_destino ?? null,
                precio_inicial: Number(precio),
                estado: 'pendiente',
                estado_negociacion: 'sin_negociacion',
                forma_pago: 'efectivo',
                fecha_solicitud: ahora,
                fecha_caducidad: fechaCaducidad,
            }, { transaction });

            if (tipoServicio === 'encomienda') {
                await Encomienda.create({
                    viaje_id: nuevoViaje.id,
                    descripcion: req.body.descripcion ?? null,
                    tipo_objeto: req.body.tipo_objeto ?? null,
                    tamano: req.body.tamano ?? null,
                    destinatario: req.body.destinatario ?? null,
                    contacto_destinatario: req.body.contacto_destinatario
                        ?? req.body.telefono_receptor
                        ?? null,
                    direccion_entrega: req.body.direccion_entrega ?? destino,
                    observaciones: req.body.observaciones ?? null,
                    estado_entrega: 'pendiente',
                }, { transaction });
            }

            return { viaje: nuevoViaje, nuevo: true };
        });

        const { viaje, nuevo } = resultado;
        if (nuevo) void avisarNuevaSolicitud(viaje.id);
        const completo = await Viaje.findByPk(viaje.id, { include: incluirDetalle });

        return res.status(201).json({
            message: 'Solicitud creada',
            data: serializarViaje(completo),
        });
    } catch (error) {
        return responderError(res, error, 'Error al crear la solicitud');
    }
};

// 2. LISTAR PENDIENTES (conductor)
export const obtenerPendientes = async (req, res) => {
    try {
        if (req.usuario.conductor?.estado_operativo !== 'disponible') return res.json([]);
        const solicitudes = await Viaje.findAll({
            where: {
                estado: { [Op.in]: ESTADOS_DISPONIBLES },
                fecha_caducidad: { [Op.gt]: new Date() },
            },
            include: [{ model: Encomienda, as: 'encomienda', attributes: ['descripcion'] }],
            order: [['fecha_solicitud', 'DESC']],
        });

        const ofertasPropias = await Oferta.findAll({
            where: { conductor_id: req.user.conductor_id, viaje_id: { [Op.in]: solicitudes.map((viaje) => viaje.id) } },
            order: [['id', 'DESC']],
        });
        const ultimas = new Map();
        for (const oferta of ofertasPropias) {
            if (!ultimas.has(oferta.viaje_id)) ultimas.set(oferta.viaje_id, oferta.toJSON());
        }
        // Una negociación cerrada deja de mostrarse solo al conductor involucrado.
        return res.json(solicitudes.filter((viaje) => ultimas.get(viaje.id)?.estado !== 'sin_acuerdo').map((viaje) => {
            const oferta = ultimas.get(viaje.id);
            return {
                ...serializarSolicitudDisponible(viaje),
                oferta_propia: oferta ? {
                    id: oferta.id,
                    precio: oferta.precio,
                    estado: oferta.estado,
                    respuesta_del_pasajero: Number(oferta.usuario_id) !== Number(req.user.id),
                } : null,
            };
        }));
    } catch (error) {
        return responderError(res, error, 'Error al obtener solicitudes');
    }
};

// 3. ACEPTAR OFERTA FINAL (pasajero elige al conductor)
export const aceptarOfertaFinal = async (req, res) => {
    try {
        const { id_oferta } = req.body;

        if (!id_oferta) {
            return res.status(400).json({ message: 'Debe indicar la oferta a aceptar' });
        }

        const referencia = await Oferta.findByPk(id_oferta);
        if (!referencia) return res.status(404).json({ message: 'Esa oferta ya no existe' });
        const resultado = await sequelize.transaction(async (transaction) => {

            const viaje = await Viaje.findByPk(referencia.viaje_id, {
                transaction,
                lock: transaction.LOCK.UPDATE,
            });

            if (!viaje) {
                throw errorConEstado('El viaje asociado no existe', 404);
            }

            const oferta = await Oferta.findByPk(id_oferta, { transaction });
            const ultima = await Oferta.findOne({ where: { viaje_id: viaje.id, conductor_id: oferta.conductor_id }, order: [['id', 'DESC']], transaction });
            if (oferta.estado !== 'pendiente' || ultima.id !== oferta.id || oferta.usuario_id === req.user.id) {
                throw errorConEstado('La oferta ya no está disponible', 409);
            }

            const pasajero = await Pasajero.findOne({
                where: { usuario_id: req.user.id },
                transaction,
            });

            if (!pasajero || Number(viaje.pasajero_id) !== Number(pasajero.id)) {
                throw errorConEstado('Esta solicitud no te pertenece', 403);
            }

            if (!ESTADOS_DISPONIBLES.includes(viaje.estado)) {
                throw errorConEstado('La solicitud ya no está disponible', 409);
            }

            if (new Date(viaje.fecha_caducidad) <= new Date()) {
                await viaje.update({ estado: 'caducado' }, { transaction });
                return { caducado: true };
            }

            const conductorGanador = await Conductor.findByPk(oferta.conductor_id, {
                transaction,
                include: [
                    { model: Usuario, as: 'usuario', attributes: ['id', 'estado'] },
                    { model: Empresa, as: 'empresa', attributes: ['id', 'estado'] },
                ],
            });
            if (!conductorGanador) {
                throw errorConEstado('El conductor de la oferta no existe', 404);
            }
            if (conductorGanador.estado_aprobacion !== 'aprobado'
                || conductorGanador.usuario?.estado !== 'activo'
                || conductorGanador.empresa?.estado !== 'activo') {
                throw errorConEstado('El conductor ya no está habilitado', 409);
            }

            // Serializa la confirmación con la suspensión de la empresa.
            const empresaActual = await Empresa.findByPk(conductorGanador.empresa_id, { transaction, lock: transaction.LOCK.UPDATE });
            if (!empresaActual || empresaActual.estado !== 'activo') throw errorConEstado('La empresa ya no está habilitada.', 409);

            if (!await conductorDisponible(conductorGanador.id, transaction)) {
                throw errorConEstado('El conductor ya tiene un servicio activo. Elige otra oferta.', 409);
            }
            const estadoActual = await Conductor.findByPk(conductorGanador.id, { transaction, lock: transaction.LOCK.UPDATE });
            if (estadoActual.estado_operativo !== 'disponible') {
                throw errorConEstado('El conductor ya no está disponible. Elige otra oferta.', 409);
            }

            await viaje.update({
                conductor_id: conductorGanador.id,
                empresa_id: conductorGanador.empresa_id,
                precio_acordado: oferta.precio,
                estado: 'asignado',
                estado_negociacion: 'acuerdo',
                fecha_asignacion: new Date(),
            }, { transaction });

            await oferta.update({
                estado: 'aceptada',
                fecha_respuesta: new Date(),
            }, { transaction });

            await Notificacion.create({ usuario_id: conductorGanador.usuario.id, titulo: 'Nueva respuesta a tu solicitud', mensaje: 'El pasajero confirmó tu oferta.', tipo: 'oferta' }, { transaction });
            return { conductor: conductorGanador, viajeId: viaje.id };
        });

        if (resultado.caducado) {
            return res.status(409).json({ message: 'La solicitud ha caducado' });
        }

        void enviarAvisoOferta(resultado.conductor.usuario.id, resultado.viajeId, 'pasajero_acepto');
        return res.json({
            message: '¡Viaje confirmado! El conductor va en camino.',
            conductor_id: resultado.conductor.id,
        });
    } catch (error) {
        return responderError(res, error, 'Error al confirmar el viaje');
    }
};

// 4. ACTUALIZAR ESTADO (solo el conductor asignado)
export const actualizarEstado = async (req, res) => {
    try {
        const { id_solicitud, nuevo_estado } = req.body;

        const estado = TRANSICIONES_ESTADO[nuevo_estado];
        if (!estado) {
            return res.status(400).json({ message: `Estado no válido: ${nuevo_estado}` });
        }

        const viaje = await Viaje.findByPk(id_solicitud);
        if (!viaje) {
            return res.status(404).json({ message: 'Viaje no encontrado' });
        }

        if (Number(viaje.conductor_id) !== Number(req.user.conductor_id)) {
            return res.status(403).json({ message: 'No tienes asignado este servicio' });
        }

        if (viaje.tipo_servicio === 'encomienda' && ['en_curso', 'finalizado'].includes(estado)) {
            return res.status(409).json({ message: 'Registra la recogida o entrega de la encomienda' });
        }

        if (!SIGUIENTES_ESTADOS[viaje.estado]?.includes(estado)) {
            return res.status(409).json({ message: 'La transición de estado no está permitida' });
        }

        const cambios = { estado };

        if (estado === 'en_curso' && !viaje.fecha_inicio) {
            cambios.fecha_inicio = new Date();
        }

        if (estado === 'finalizado') {
            cambios.fecha_finalizacion = new Date();
        }

        const [actualizadas] = await Viaje.update(cambios, {
            where: { id: viaje.id, conductor_id: req.user.conductor_id, estado: viaje.estado },
        });
        if (actualizadas !== 1) {
            return res.status(409).json({ message: 'El estado del servicio cambió; vuelve a consultarlo' });
        }

        if (estado === 'conductor_en_punto') {
            void Pasajero.findByPk(viaje.pasajero_id, { attributes: ['usuario_id'] })
                .then(pasajero => { if (pasajero) return enviarAvisoOferta(pasajero.usuario_id, viaje.id, 'conductor_llego'); })
                .catch(error => console.error('No se pudo avisar la llegada:', error.name));
        }

        return res.json({ message: `Estado actualizado a ${estado}` });
    } catch (error) {
        return responderError(res, error, 'Error al actualizar el estado');
    }
};

// 5. VERIFICAR SI EL CONDUCTOR TIENE UN VIAJE ACTIVO (polling temporal)
export const verificarViajeActivo = async (req, res) => {
    try {
        const { conductor_id } = req.params;
        const esElMismoUsuario = Number(conductor_id) === Number(req.user.id);
        const esAdmin = esAdministrador(req) || esSuperadministrador(req);

        if (!esElMismoUsuario && !esAdmin) {
            return res.status(403).json({ message: 'No puedes consultar otro conductor' });
        }

        const conductor = await Conductor.findOne({ where: { usuario_id: conductor_id } });
        if (!conductor) {
            return res.json({ activo: false });
        }

        const viajeActivo = await Viaje.findOne({
            where: {
                conductor_id: conductor.id,
                estado: { [Op.in]: ESTADOS_ACTIVOS },
            },
            include: incluirDetalle,
            order: [['fecha_solicitud', 'DESC']],
        });

        if (!viajeActivo) {
            return res.json({ activo: false });
        }

        return res.json({ activo: true, viaje: serializarViaje(viajeActivo) });
    } catch (error) {
        return responderError(res, error, 'Error al verificar el viaje activo');
    }
};

// 6. DETALLE DE UN VIAJE
export const obtenerPorId = async (req, res) => {
    try {
        const { id } = req.params;

        const viaje = await Viaje.findByPk(id, { include: incluirDetalle });

        if (!viaje) {
            return res.status(404).json({ message: 'Viaje no encontrado' });
        }

        if (!puedeVerViaje(req, viaje)) {
            return res.status(403).json({ message: 'No tienes acceso a este servicio' });
        }

        const detalle = serializarViaje(viaje);
        if (viaje.conductor_id && detalle.conductor_info) {
            const resumen = await Calificacion.findOne({
                attributes: [[fn('AVG', col('puntuacion')), 'promedio'], [fn('COUNT', col('id')), 'cantidad']],
                where: { conductor_id: viaje.conductor_id }, raw: true,
            });
            const cantidad = Number(resumen?.cantidad || 0);
            detalle.conductor_info.calificacion = cantidad ? { promedio: Number(resumen.promedio), cantidad } : null;
        }
        return res.json(detalle);
    } catch (error) {
        return responderError(res, error, 'Error al obtener el viaje');
    }
};

// 7. HISTORIAL DEL CONDUCTOR
export const obtenerHistorialConductor = async (req, res) => {
    try {
        const { conductor_id } = req.params;
        const esElMismoUsuario = Number(conductor_id) === Number(req.user.id);
        const esAdmin = esAdministrador(req) || esSuperadministrador(req);

        if (!esElMismoUsuario && !esAdmin) {
            return res.status(403).json({ message: 'No puedes consultar otro conductor' });
        }

        const conductor = await Conductor.findOne({ where: { usuario_id: conductor_id } });
        if (!conductor) {
            return res.json([]);
        }

        const historial = await Viaje.findAll({
            where: {
                conductor_id: conductor.id,
                estado: 'finalizado',
            },
            include: incluirDetalle,
            order: [['fecha_solicitud', 'DESC']],
        });

        return res.json(historial.map(serializarViaje));
    } catch (error) {
        return responderError(res, error, 'Error al obtener el historial');
    }
};
