import { Router } from 'express';
import * as admin from '../controllers/admin.controller.js';
import * as categorias from '../controllers/categorias.controller.js';
import * as subastas from '../controllers/subastas.controller.js';
import * as ofertas from '../controllers/ofertas.controller.js';
import { verificarSesion, soloAdmin } from '../middlewares/auth.js';
import { validar } from '../middlewares/validar.js';
import { idValido, reglasCategoria, reglasEditarSubasta, reglasActivo } from '../middlewares/reglas.js';

const router = Router();

// Primero se valida el token y después el rol, antes de cualquier ruta del panel
router.use(verificarSesion, soloAdmin);

router.get('/resumen', admin.resumen);

router.get('/usuarios', admin.listarUsuarios);
router.delete('/usuarios/:id', idValido(), validar, admin.desactivarUsuario);
router.patch('/usuarios/:id', idValido(), reglasActivo, validar, admin.cambiarActivo);

router.post('/categorias', reglasCategoria, validar, categorias.crear);
router.put('/categorias/:id', idValido(), reglasCategoria, validar, categorias.actualizar);
router.delete('/categorias/:id', idValido(), validar, categorias.eliminar);

router.put('/subastas/:id', idValido(), reglasEditarSubasta, validar, subastas.actualizarAdmin);

router.get('/ofertas', ofertas.listarAdmin);

export default router;
