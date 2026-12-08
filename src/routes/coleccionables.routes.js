import { Router } from 'express';
import * as coleccionables from '../controllers/coleccionables.controller.js';
import { verificarSesion } from '../middlewares/auth.js';
import { recibirImagen, guardarImagen } from '../middlewares/subir-imagen.js';
import { validar } from '../middlewares/validar.js';
import { idValido, reglasListado, reglasCrearColeccionable, reglasEditarColeccionable } from '../middlewares/reglas.js';

const router = Router();

router.get('/', reglasListado, validar, coleccionables.listar);
router.get('/:id', idValido(), validar, coleccionables.obtener);
// multer va antes de las reglas porque el formulario llega como multipart/form-data
router.post('/', verificarSesion, recibirImagen, reglasCrearColeccionable, validar, guardarImagen, coleccionables.crear);
router.put('/:id', verificarSesion, recibirImagen, idValido(), reglasEditarColeccionable, validar, guardarImagen, coleccionables.actualizar);
router.delete('/:id', verificarSesion, idValido(), validar, coleccionables.eliminar);

export default router;
