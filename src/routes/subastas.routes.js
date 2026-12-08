import { Router } from 'express';
import * as subastas from '../controllers/subastas.controller.js';
import { verificarSesion, sesionOpcional } from '../middlewares/auth.js';
import { validar } from '../middlewares/validar.js';
import { idValido, reglasCrearSubasta } from '../middlewares/reglas.js';
import { query } from 'express-validator';
import { ESTADOS_SUBASTA } from '../models/subasta.model.js';

const router = Router();

router.get('/', query('estado').optional().isIn(ESTADOS_SUBASTA).withMessage('Estado de subasta inválido'), validar, subastas.listar);
router.get('/:id', sesionOpcional, idValido(), validar, subastas.obtener);
router.post('/', verificarSesion, reglasCrearSubasta, validar, subastas.crear);

export default router;
