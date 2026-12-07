import { Router } from 'express';
import {
    crearSolicitud,
    obtenerPendientes,
    aceptarOfertaFinal,
    actualizarEstado,
    verificarViajeActivo,
    obtenerPorId,
    obtenerHistorialConductor,
    historialPasajero,
    calificarViaje,
    actualizarUbicacion,
    obtenerUbicacion,
    cancelarSolicitud,
    servicioActivoPasajero,
    solicitudPendientePasajero
} from '../controller/RequestsController.js';
import { verifyToken } from '../middleware/auth.js';
import { requiereRol } from '../middleware/roles.js';
import { registrarRecogida, registrarEntrega } from '../controller/EncomiendaController.js';

const router = Router();

// ==========================================
// 1. RUTAS ESPECÍFICAS (VAN PRIMERO)
// ==========================================
router.post('/crear', verifyToken, requiereRol('pasajero'), crearSolicitud);

router.get('/pendientes', verifyToken, requiereRol('conductor'), obtenerPendientes);

router.post('/aceptar-oferta', verifyToken, requiereRol('pasajero'), aceptarOfertaFinal);

router.post('/actualizar-estado', verifyToken, requiereRol('conductor'), actualizarEstado);
router.post('/:id/recogida', verifyToken, requiereRol('conductor'), registrarRecogida);
router.post('/:id/entrega', verifyToken, requiereRol('conductor'), registrarEntrega);
router.get('/historial-pasajero', verifyToken, requiereRol('pasajero'), historialPasajero);
router.get('/activo-pasajero', verifyToken, requiereRol('pasajero'), servicioActivoPasajero);
router.get('/pendiente-pasajero', verifyToken, requiereRol('pasajero'), solicitudPendientePasajero);
router.post('/:id/calificacion', verifyToken, requiereRol('pasajero'), calificarViaje);
router.put('/:id/ubicacion', verifyToken, requiereRol('conductor'), actualizarUbicacion);
router.get('/:id/ubicacion', verifyToken, requiereRol('pasajero'), obtenerUbicacion);
router.post('/:id/cancelar', verifyToken, requiereRol('pasajero'), cancelarSolicitud);

// Esta ruta también es específica, debe ir antes de la genérica
router.get('/activo/:conductor_id', verifyToken, requiereRol('conductor'), verificarViajeActivo);

router.get('/historial/:conductor_id', verifyToken, requiereRol('conductor'), obtenerHistorialConductor);

// ==========================================
// 2. RUTA GENÉRICA (VA AL FINAL DE TODO)
// ==========================================
// El controlador decide quién puede ver cada viaje.
router.get('/:id', verifyToken, obtenerPorId);

export const RequestsRouter = router;
