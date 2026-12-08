import { Router } from 'express';
import * as imagenes from '../controllers/imagenes.controller.js';
import { validar } from '../middlewares/validar.js';
import { idValido } from '../middlewares/reglas.js';

const router = Router();

router.get('/:id', idValido(), validar, imagenes.obtener);

export default router;
