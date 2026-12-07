import { Op, fn, col } from 'sequelize';
import { Viaje, Oferta, Conductor, Usuario, Pasajero, Notificacion, Calificacion } from '../model/index.js';
import { enviarAvisoOferta } from '../services/push-ofertas.js';
import { serializarOferta } from '../utils/serializers.js';
import { tarifaValida } from '../utils/tarifa.js';
import { esAdministrador, esSuperadministrador, puedeAccederEmpresa } from '../middleware/roles.js';
import { sequelize } from '../db/conexion.js';
import { conductorDisponible } from '../utils/disponibilidad-conductor.js';

const ESTADOS_DISPONIBLES = ['pendiente', 'en_negociacion'];

// 1. EL CONDUCTOR ENVÍA UNA OFERTA O CONTRAOFERTA
export const crearOferta = async (req, res) => {
    try {
        const { solicitud_id, precio } = req.body;

        if (!solicitud_id || precio === undefined) {
            return res.status(400).json({
                message: 'Solicitud y precio son obligatorios',
            });
        }

        if (!tarifaValida(precio)) {
            return res.status(400).json({ message: 'La tarifa mínima es $0,75 y debe variar en pasos de $0,25' });
        }

        // El conductor siempre proviene del token, nunca del cuerpo.
        const conductor = await Conductor.findOne({ where: { usuario_id: req.user.id } });
        if (!conductor) {
            return res.status(404).json({ message: 'El conductor no está registrado' });
        }

        const resultado = await sequelize.transaction(async (transaction) => {
        const viaje = await Viaje.findByPk(solicitud_id, { transaction, lock: transaction.LOCK.UPDATE });

        if (!viaje || !ESTADOS_DISPONIBLES.includes(viaje.estado)) {
            return { status: 409, message: 'Este viaje ya no está disponible para ofertar' };
        }

        if (new Date(viaje.fecha_caducidad) <= new Date()) {
            await viaje.update({ estado: 'caducado' }, { transaction });
            return { status: 409, message: 'La solicitud ha caducado' };
        }

        if (!await conductorDisponible(conductor.id, transaction)) {
            return { status: 409, message: 'Ya tienes un servicio activo. Finalízalo antes de ofertar.' };
        }
        const estadoActual = await Conductor.findByPk(conductor.id, { transaction, lock: transaction.LOCK.UPDATE });
        if (estadoActual.estado_operativo !== 'disponible') return { status: 409, message: 'Activa tu disponibilidad antes de enviar ofertas.' };

        const anterior = await Oferta.findOne({
            where: { viaje_id: viaje.id, conductor_id: conductor.id },
            order: [['id', 'DESC']], transaction,
        });

        if (anterior) {
            // Solo puede responderse a una propuesta pendiente del pasajero.
            const pasajero = await Pasajero.findByPk(viaje.pasajero_id, { transaction });
            if (!pasajero || anterior.estado !== 'pendiente' || anterior.usuario_id !== pasajero.usuario_id) {
                return { status: 409, message: 'No hay una propuesta del pasajero pendiente de respuesta' };
            }
        }
        const ronda = anterior ? anterior.numero_ronda + 1 : 1;
        if (ronda > 2) return { status: 409, message: 'Se alcanzó el máximo de dos rondas' };
        if (anterior) await anterior.update({ estado: 'rechazada', fecha_respuesta: new Date() }, { transaction });

        const tipo = Number(precio) === Number(viaje.precio_inicial) ? 'oferta' : 'contraoferta';

        const nuevaOferta = await Oferta.create({
            viaje_id: viaje.id,
            usuario_id: conductor.usuario_id,
            conductor_id: conductor.id,
            precio: Number(precio),
            tipo,
            numero_ronda: ronda,
            estado: 'pendiente',
        }, { transaction });

        if (viaje.estado === 'pendiente') {
            await viaje.update({
                estado: 'en_negociacion',
                estado_negociacion: 'en_negociacion',
            }, { transaction });
        }

        const destinatario = await Pasajero.findByPk(viaje.pasajero_id, { transaction });
        if (!destinatario) throw new Error('Pasajero no encontrado');
        await Notificacion.create({ usuario_id: destinatario.usuario_id, titulo: 'Nueva respuesta a tu solicitud', mensaje: tipo === 'oferta' ? 'Un conductor aceptó tu tarifa.' : 'Un conductor envió una contraoferta.', tipo: 'oferta' }, { transaction });
        return { oferta: nuevaOferta, destinatario: destinatario.usuario_id, viajeId: viaje.id, tipo };
        });

        if (resultado.status) return res.status(resultado.status).json({ message: resultado.message });

        void enviarAvisoOferta(resultado.destinatario, resultado.viajeId, resultado.tipo);

        return res.status(201).json({
            message: 'Oferta enviada al pasajero',
            data: resultado.oferta,
        });
    } catch (error) {
        console.error('Error al crear oferta:', error);
        return res.status(500).json({ message: 'Error al ofertar' });
    }
};

// El pasajero responde a la oferta pendiente de un conductor concreto.
export const contraofertar = async (req, res) => {
    const { id_oferta, precio } = req.body;
    if (!id_oferta || !tarifaValida(precio)) {
        return res.status(400).json({ message: 'Indica una oferta y una tarifa válida' });
    }
    try {
        const referencia = await Oferta.findByPk(id_oferta);
        if (!referencia) return res.status(404).json({ message: 'Oferta no encontrada' });
        const resultado = await sequelize.transaction(async (transaction) => {
            const viaje = await Viaje.findByPk(referencia.viaje_id, { transaction, lock: transaction.LOCK.UPDATE });
            const pasajero = await Pasajero.findOne({ where: { usuario_id: req.user.id }, transaction });
            if (!viaje || !pasajero || viaje.pasajero_id !== pasajero.id) return { status: 403, message: 'Esta solicitud no te pertenece' };
            if (!ESTADOS_DISPONIBLES.includes(viaje.estado)) return { status: 409, message: 'La solicitud ya no está disponible' };
            if (new Date(viaje.fecha_caducidad) <= new Date()) {
                await viaje.update({ estado: 'caducado' }, { transaction });
                return { status: 409, message: 'La solicitud ha caducado' };
            }
            const anterior = await Oferta.findOne({ where: { viaje_id: viaje.id, conductor_id: referencia.conductor_id }, order: [['id', 'DESC']], transaction });
            if (!anterior || anterior.id !== Number(id_oferta) || anterior.estado !== 'pendiente' || anterior.usuario_id === req.user.id || anterior.tipo !== 'contraoferta' || anterior.numero_ronda >= 2) {
                return { status: 409, message: 'No se puede responder a esta oferta' };
            }
            await anterior.update({ estado: 'rechazada', fecha_respuesta: new Date() }, { transaction });
            const oferta = await Oferta.create({ viaje_id: viaje.id, usuario_id: req.user.id, conductor_id: anterior.conductor_id, precio: Number(precio), tipo: 'contraoferta', numero_ronda: anterior.numero_ronda, estado: 'pendiente' }, { transaction });
            const conductor = await Conductor.findByPk(anterior.conductor_id, { transaction });
            if (!conductor) throw new Error('Conductor no encontrado');
            await Notificacion.create({ usuario_id: conductor.usuario_id, titulo: 'Nueva respuesta a tu solicitud', mensaje: 'El pasajero envió una contraoferta.', tipo: 'oferta' }, { transaction });
            return { oferta, destinatario: conductor.usuario_id, viajeId: viaje.id };
        });
        if (resultado.status) return res.status(resultado.status).json({ message: resultado.message });
        void enviarAvisoOferta(resultado.destinatario, resultado.viajeId, 'pasajero_contraoferta');
        return res.status(201).json({ message: 'Contraoferta enviada', data: resultado.oferta });
    } catch (error) {
        console.error('Error al contraofertar:', error);
        return res.status(500).json({ message: 'Error al contraofertar' });
    }
};

export const aceptarContraoferta = async (req, res) => {
    try {
        const referencia = await Oferta.findByPk(req.body.id_oferta);
        if (!referencia) return res.status(404).json({ message: 'Oferta no encontrada' });
        const resultado = await sequelize.transaction(async (transaction) => {
            const viaje = await Viaje.findByPk(referencia.viaje_id, { transaction, lock: transaction.LOCK.UPDATE });
            if (!viaje || !ESTADOS_DISPONIBLES.includes(viaje.estado)) return { status: 409, message: 'La solicitud ya no está disponible' };
            if (new Date(viaje.fecha_caducidad) <= new Date()) {
                await viaje.update({ estado: 'caducado' }, { transaction });
                return { status: 409, message: 'La solicitud ha caducado' };
            }
            const oferta = await Oferta.findByPk(referencia.id, { transaction });
            const pasajero = await Pasajero.findByPk(viaje.pasajero_id, { transaction });
            const ultima = await Oferta.findOne({ where: { viaje_id: viaje.id, conductor_id: req.user.conductor_id }, order: [['id', 'DESC']], transaction });
            if (!pasajero || oferta.conductor_id !== req.user.conductor_id || oferta.usuario_id !== pasajero.usuario_id || oferta.estado !== 'pendiente' || ultima?.id !== oferta.id) {
                return { status: 403, message: 'No puedes aceptar esta oferta' };
            }
            if (!await conductorDisponible(req.user.conductor_id, transaction)) {
                return { status: 409, message: 'Ya tienes un servicio activo. Finalízalo antes de aceptar otro.' };
            }
            const estadoActual = await Conductor.findByPk(req.user.conductor_id, { transaction, lock: transaction.LOCK.UPDATE });
            if (estadoActual.estado_operativo !== 'disponible') return { status: 409, message: 'Activa tu disponibilidad antes de aceptar una oferta.' };
            await oferta.update({ estado: 'aceptada', fecha_respuesta: new Date() }, { transaction });
            const confirmacion = await Oferta.create({
                viaje_id: viaje.id,
                usuario_id: req.user.id,
                conductor_id: req.user.conductor_id,
                precio: oferta.precio,
                tipo: 'oferta',
                numero_ronda: oferta.numero_ronda + 1,
                estado: 'pendiente',
            }, { transaction });
            await Notificacion.create({ usuario_id: pasajero.usuario_id, titulo: 'Nueva respuesta a tu solicitud', mensaje: 'Un conductor aceptó tu tarifa.', tipo: 'oferta' }, { transaction });
            return { confirmacion, destinatario: pasajero.usuario_id, viajeId: viaje.id };
        });
        if (resultado.status) return res.status(resultado.status).json({ message: resultado.message });
        void enviarAvisoOferta(resultado.destinatario, resultado.viajeId, 'oferta');
        return res.json({ message: 'Contraoferta aceptada; esperando confirmación del pasajero', data: resultado.confirmacion });
    } catch (error) {
        console.error('Error al aceptar contraoferta:', error);
        return res.status(500).json({ message: 'Error al aceptar contraoferta' });
    }
};

// Rechazar cierra únicamente la negociación con el conductor de la oferta.
export const rechazarOferta = async (req, res) => {
    try {
        const referencia = await Oferta.findByPk(req.body.id_oferta);
        if (!referencia) return res.status(404).json({ message: 'Oferta no encontrada' });
        const resultado = await sequelize.transaction(async (transaction) => {
            const viaje = await Viaje.findByPk(referencia.viaje_id, { transaction, lock: transaction.LOCK.UPDATE });
            if (!viaje || !ESTADOS_DISPONIBLES.includes(viaje.estado)) return { status: 409, message: 'La solicitud ya no está disponible' };
            const pasajero = await Pasajero.findByPk(viaje.pasajero_id, { transaction });
            const oferta = await Oferta.findByPk(referencia.id, { transaction });
            const autorizado = pasajero && (
                (req.user.rol === 'pasajero' && req.user.id === pasajero.usuario_id && oferta.usuario_id !== req.user.id)
                || (req.user.rol === 'conductor' && req.user.conductor_id === oferta.conductor_id && oferta.usuario_id === pasajero.usuario_id)
            );
            if (!autorizado) return { status: 403, message: 'No puedes rechazar esta oferta' };
            if (new Date(viaje.fecha_caducidad) <= new Date()) {
                await viaje.update({ estado: 'caducado' }, { transaction });
                return { status: 409, message: 'La solicitud ha caducado' };
            }
            const ultima = await Oferta.findOne({ where: { viaje_id: viaje.id, conductor_id: oferta.conductor_id }, order: [['id', 'DESC']], transaction });
            if (oferta.estado !== 'pendiente' || ultima?.id !== oferta.id) return { status: 409, message: 'La oferta ya no está pendiente' };
            await oferta.update({ estado: 'sin_acuerdo', fecha_respuesta: new Date() }, { transaction });
            if (req.user.rol !== 'pasajero') return {};
            const conductor = await Conductor.findByPk(oferta.conductor_id, { transaction });
            if (!conductor) throw new Error('Conductor no encontrado');
            await Notificacion.create({ usuario_id: conductor.usuario_id, titulo: 'Nueva respuesta a tu solicitud', mensaje: 'El pasajero rechazó tu oferta.', tipo: 'oferta' }, { transaction });
            return { destinatario: conductor.usuario_id, viajeId: viaje.id };
        });
        if (resultado.status) return res.status(resultado.status).json({ message: resultado.message });
        if (resultado.destinatario) void enviarAvisoOferta(resultado.destinatario, resultado.viajeId, 'pasajero_rechazo');
        return res.json({ message: 'Negociación cerrada sin acuerdo' });
    } catch (error) {
        console.error('Error al rechazar oferta:', error);
        return res.status(500).json({ message: 'Error al rechazar oferta' });
    }
};

// 2. EL PASAJERO VE LAS OFERTAS DE SU VIAJE
export const obtenerOfertasPorViaje = async (req, res) => {
    try {
        const { id_solicitud } = req.params;

        const viaje = await Viaje.findByPk(id_solicitud);
        if (!viaje) {
            return res.status(404).json({ message: 'Viaje no encontrado' });
        }

        let autorizado = esSuperadministrador(req);

        if (!autorizado && req.user.rol === 'pasajero') {
            const pasajero = await Pasajero.findOne({ where: { usuario_id: req.user.id } });
            autorizado = Boolean(pasajero) && Number(viaje.pasajero_id) === Number(pasajero.id);
        }

        if (!autorizado && esAdministrador(req)) {
            autorizado = puedeAccederEmpresa(req, viaje.empresa_id);
        }

        if (!autorizado && req.user.rol === 'conductor') {
            // Un conductor solo puede ver las ofertas del viaje en el que participa.
            const ofertaPropia = await Oferta.findOne({
                where: { viaje_id: viaje.id, conductor_id: req.user.conductor_id },
            });
            autorizado = Boolean(ofertaPropia);
        }

        if (!autorizado) {
            return res.status(403).json({ message: 'No tienes acceso a las ofertas de este servicio' });
        }

        const ofertas = await Oferta.findAll({
            where: {
                viaje_id: viaje.id,
                ...(req.user.rol === 'conductor' ? { conductor_id: req.user.conductor_id } : {}),
            },
            include: [{
                model: Conductor,
                as: 'conductor',
                include: [{
                    model: Usuario,
                    as: 'usuario',
                    attributes: ['id', 'nombres', 'apellidos', 'telefono'],
                }],
            }],
            order: [['precio', 'ASC']],
        });

        const conductores = [...new Set(ofertas.map((oferta) => Number(oferta.conductor_id)))];
        const resumen = conductores.length ? await Calificacion.findAll({
            attributes: ['conductor_id', [fn('AVG', col('puntuacion')), 'promedio'], [fn('COUNT', col('id')), 'cantidad']],
            where: { conductor_id: { [Op.in]: conductores } },
            group: ['conductor_id'],
            raw: true,
        }) : [];
        const calificaciones = new Map(resumen.map((fila) => [Number(fila.conductor_id), { promedio: Number(fila.promedio), cantidad: Number(fila.cantidad) }]));
        return res.json(ofertas.map((oferta) => serializarOferta(oferta, calificaciones.get(Number(oferta.conductor_id)))));
    } catch (error) {
        console.error('Error al obtener ofertas:', error);
        return res.status(500).json({ message: 'Error al obtener ofertas' });
    }
};
