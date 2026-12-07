import { Router } from 'express';
import { verifyToken } from '../middleware/auth.js';
import { requiereRol } from '../middleware/roles.js';
import { listarEmpresas, registrarEmpresa, editarEmpresa, cambiarEstadoEmpresa, eliminarEmpresa } from '../controller/SuperAdminController.js';

export const SuperAdminRouter = Router();
SuperAdminRouter.use(verifyToken, requiereRol('superadministrador'));
SuperAdminRouter.get('/empresas', listarEmpresas);
SuperAdminRouter.post('/empresas', registrarEmpresa);
SuperAdminRouter.put('/empresas/:id', editarEmpresa);
SuperAdminRouter.patch('/empresas/:id/estado', cambiarEstadoEmpresa);
SuperAdminRouter.delete('/empresas/:id', eliminarEmpresa);
