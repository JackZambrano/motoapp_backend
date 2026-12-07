import { crearOferta, contraofertar, aceptarContraoferta, rechazarOferta, obtenerOfertasPorViaje } from '../controller/OfertController.js';
import { verifyToken } from '../middleware/auth.js';
import { requiereRol } from '../middleware/roles.js';
import Router from 'express';

const router = Router();

// El conductor se resuelve desde el token, no desde el cuerpo.
router.post('/crear', verifyToken, requiereRol('conductor'), crearOferta);
router.post('/contraofertar', verifyToken, requiereRol('pasajero'), contraofertar);
router.post('/aceptar-contraoferta', verifyToken, requiereRol('conductor'), aceptarContraoferta);
router.post('/rechazar', verifyToken, requiereRol('pasajero', 'conductor'), rechazarOferta);

// El controlador valida si el usuario participa en el viaje.
router.get('/viaje/:id_solicitud', verifyToken, obtenerOfertasPorViaje);

export const OfertRouter = router;
