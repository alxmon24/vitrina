import { Usuario } from '../models/usuario.model.js';
import { Coleccionable } from '../models/coleccionable.model.js';
import { Oferta } from '../models/oferta.model.js';
import { Subasta } from '../models/subasta.model.js';
import { errorHttp } from '../utils.js';
import { subastasVigentes } from '../services/subastas.service.js';
import { coleccionablePublico } from './coleccionables.controller.js';

// GET /api/usuarios/:id → perfil con un resumen de actividad
export async function obtener(req, res) {
  const usuario = await Usuario.findById(req.params.id);
  if (!usuario) {
    throw errorHttp(404, 'El usuario no existe');
  }
  const [publicados, ofertas, ganadas] = await Promise.all([
    Coleccionable.countDocuments({ vendedor: usuario._id }),
    Oferta.countDocuments({ usuario: usuario._id }),
    Subasta.countDocuments({ ganador: usuario._id, estado: 'finalizada' }),
  ]);
  res.json({ ...usuario.aPublico(), resumen: { publicados, ofertas, subastas_ganadas: ganadas } });
}

// PUT /api/usuarios/:id → el dueño cambia su nombre
export async function actualizar(req, res) {
  const usuario = await Usuario.findByIdAndUpdate(
    req.params.id,
    { $set: { nombre: req.body.nombre } },
    { returnDocument: 'after', runValidators: true },
  );
  if (!usuario) {
    throw errorHttp(404, 'El usuario no existe');
  }
  res.json(usuario.aPublico());
}

// GET /api/usuarios/:id/coleccionables → lo que ha publicado
export async function coleccionables(req, res) {
  const lista = await Coleccionable.find({ vendedor: req.params.id }).sort({ fecha_alta: -1 }).populate('categoria', 'nombre');
  const vigentes = await subastasVigentes(lista.map((c) => c._id));
  res.json(lista.map((c) => coleccionablePublico(c, vigentes.get(c._id.toString()))));
}
