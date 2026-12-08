import { Router } from 'express';
import * as categorias from '../controllers/categorias.controller.js';

const router = Router();

router.get('/', categorias.listar);

export default router;
