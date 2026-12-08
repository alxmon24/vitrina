import { Router } from 'express';
import * as ofertas from '../controllers/ofertas.controller.js';
import { verificarSesion } from '../middlewares/auth.js';
import { validar } from '../middlewares/validar.js';
import { reglasOferta } from '../middlewares/reglas.js';

const router = Router();

router.post('/', verificarSesion, reglasOferta, validar, ofertas.crear);

export default router;
