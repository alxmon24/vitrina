import { Router } from 'express';
import * as usuarios from '../controllers/usuarios.controller.js';
import * as ofertas from '../controllers/ofertas.controller.js';
import { verificarSesion, duenoOAdmin } from '../middlewares/auth.js';
import { validar } from '../middlewares/validar.js';
import { idValido, reglasPerfil } from '../middlewares/reglas.js';

const router = Router();

// Todas: sesión iniciada + id válido + ser el dueño de la cuenta o administrador
router.use('/:id', verificarSesion, idValido(), validar, duenoOAdmin);

router.get('/:id', usuarios.obtener);
router.put('/:id', reglasPerfil, validar, usuarios.actualizar);
router.get('/:id/ofertas', ofertas.deUsuario);
router.get('/:id/coleccionables', usuarios.coleccionables);

export default router;
