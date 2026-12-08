import { Router } from 'express';
import * as prefs from '../controllers/preferencias.controller.js';
import { validar } from '../middlewares/validar.js';
import { reglasPreferencias } from '../middlewares/reglas.js';

const router = Router();

router.get('/', prefs.obtenerPreferencias);
router.put('/', reglasPreferencias, validar, prefs.guardarPreferencias);
router.delete('/', prefs.borrarPreferencias);

export default router;
