import { Router } from 'express';
import { verifyToken } from '../middleware/auth.js';
import { requiereRol } from '../middleware/roles.js';
import { resumenEmpresa, editarConductorEmpresa, cambiarEstadoConductor, reportesEmpresa } from '../controller/PanelEmpresaController.js';

export const PanelEmpresaRouter = Router();
PanelEmpresaRouter.use(verifyToken, requiereRol('administrador'));
PanelEmpresaRouter.get('/resumen', resumenEmpresa);
PanelEmpresaRouter.get('/reportes', reportesEmpresa);
PanelEmpresaRouter.put('/conductores/:id', editarConductorEmpresa);
PanelEmpresaRouter.patch('/conductores/:id/estado', cambiarEstadoConductor);
