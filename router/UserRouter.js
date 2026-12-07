import { RegisterUser, Login, LoginGoogle, crearConductor } from '../controller/UserController.js';
import { verifyToken } from '../middleware/auth.js';
import { requiereRol } from '../middleware/roles.js';
import { limitarGoogle } from '../middleware/limite-google.js';
import { solicitarRecuperacion, restablecerContrasena } from '../controller/RecuperacionController.js';
import { registrarDispositivo, quitarDispositivo } from '../controller/PushController.js';
import Router from 'express';
import express from 'express';
import { obtenerFotoPasajero, guardarFotoPasajero } from '../controller/FotoPasajeroController.js';
import { consultarDisponibilidad, cambiarDisponibilidad, actualizarPosicionDisponible, conductoresDisponibles } from '../controller/DisponibilidadController.js';
import { cambiarPasswordTemporal } from '../controller/PasswordTemporalController.js';
import { miPerfilConductor } from '../controller/PerfilConductorController.js';

const router = Router();

// Públicas
router.post('/Register', RegisterUser);
router.post('/login', Login);
router.post('/cambiar-password-temporal', verifyToken, requiereRol('conductor', 'administrador'), cambiarPasswordTemporal);
router.post('/google', limitarGoogle, LoginGoogle);
router.post('/recuperar-contrasena', limitarGoogle, solicitarRecuperacion);
router.post('/restablecer-contrasena', limitarGoogle, restablecerContrasena);
router.post('/dispositivo-push', verifyToken, requiereRol('pasajero', 'conductor'), registrarDispositivo);
router.delete('/dispositivo-push', verifyToken, requiereRol('pasajero', 'conductor'), quitarDispositivo);
router.get('/mi-foto', verifyToken, requiereRol('pasajero'), obtenerFotoPasajero);
router.put('/mi-foto', verifyToken, requiereRol('pasajero'), express.raw({ type: ['image/jpeg', 'image/png', 'image/webp'], limit: '2mb' }), guardarFotoPasajero);
router.get('/mi-disponibilidad', verifyToken, requiereRol('conductor'), consultarDisponibilidad);
router.get('/mi-perfil-conductor', verifyToken, requiereRol('conductor'), miPerfilConductor);
router.put('/mi-disponibilidad', verifyToken, requiereRol('conductor'), cambiarDisponibilidad);
router.put('/mi-ubicacion-disponible', verifyToken, requiereRol('conductor'), actualizarPosicionDisponible);
router.get('/conductores-disponibles', verifyToken, requiereRol('pasajero'), conductoresDisponibles);

// Solo el administrador de una empresa registra conductores (DERCAS 9.3).
// La empresa se toma del token, no del cuerpo de la petición.
router.post('/crear-conductor', verifyToken, requiereRol('administrador'), crearConductor);

export const RegisterRouter = router;
