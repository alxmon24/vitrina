import { Imagen } from '../models/imagen.model.js';
import { errorHttp } from '../utils.js';

// GET /api/imagenes/:id → regresa el archivo con su tipo real
export async function obtener(req, res) {
  const imagen = await Imagen.findById(req.params.id);
  if (!imagen) {
    throw errorHttp(404, 'La imagen no existe');
  }
  res.set('Content-Type', imagen.tipo);
  res.set('Cache-Control', 'public, max-age=86400');
  res.send(imagen.datos);
}
