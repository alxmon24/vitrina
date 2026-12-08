import { Router } from 'express';
import * as auth from '../controllers/auth.controller.js';
import { verificarSesion, sesionOpcional } from '../middlewares/auth.js';
import { validar } from '../middlewares/validar.js';
import { reglasRegistro, reglasLogin } from '../middlewares/reglas.js';

const router = Router();

router.post('/registro', reglasRegistro, validar, auth.registrar);
router.post('/login', reglasLogin, validar, auth.iniciarSesion);
router.get('/sesion', sesionOpcional, auth.sesionActual);
router.post('/renovar', verificarSesion, auth.renovarSesion);
router.post('/logout', verificarSesion, auth.cerrarSesion);

export default router;
