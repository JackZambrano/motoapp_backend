import { Router } from 'express';
import { destinos } from '../controller/DestinoController.js';
import { verifyToken } from '../middleware/auth.js';
import { requiereRol } from '../middleware/roles.js';

const router = Router();
router.use(verifyToken, requiereRol('pasajero'));
router.get('/', destinos);
router.post('/', destinos);
router.get('/:id', destinos);
router.put('/:id', destinos);
router.delete('/:id', destinos);
export const DestinoRouter = router;
