import { Categoria } from '../models/categoria.model.js';
import { Coleccionable } from '../models/coleccionable.model.js';
import { errorHttp } from '../utils.js';

function aPublico(categoria, total = undefined) {
  return {
    id: categoria._id.toString(),
    nombre: categoria.nombre,
    descripcion: categoria.descripcion,
    icono: categoria.icono,
    ...(total !== undefined && { total_coleccionables: total }),
  };
}

// GET /api/categorias
export async function listar(req, res) {
  const categorias = await Categoria.find().sort({ nombre: 1 });
  const conteos = await Coleccionable.aggregate([{ $group: { _id: '$categoria', total: { $sum: 1 } } }]);
  const totales = new Map(conteos.map((c) => [c._id.toString(), c.total]));
  res.json(categorias.map((c) => aPublico(c, totales.get(c._id.toString()) || 0)));
}

// POST /api/admin/categorias
export async function crear(req, res) {
  if (await Categoria.exists({ nombre: req.body.nombre })) {
    throw errorHttp(409, 'Ya existe una categoría con ese nombre');
  }
  const categoria = await Categoria.create(req.body);
  res.status(201).json(aPublico(categoria));
}

// PUT /api/admin/categorias/:id
export async function actualizar(req, res) {
  const { nombre, descripcion, icono } = req.body;
  const repetida = await Categoria.exists({ nombre, _id: { $ne: req.params.id } });
  if (repetida) {
    throw errorHttp(409, 'Ya existe una categoría con ese nombre');
  }
  const categoria = await Categoria.findByIdAndUpdate(
    req.params.id,
    { $set: { nombre, descripcion, icono } },
    { returnDocument: 'after', runValidators: true },
  );
  if (!categoria) {
    throw errorHttp(404, 'La categoría no existe');
  }
  res.json(aPublico(categoria));
}

// DELETE /api/admin/categorias/:id (sólo si no tiene coleccionables)
export async function eliminar(req, res) {
  const usados = await Coleccionable.countDocuments({ categoria: req.params.id });
  if (usados > 0) {
    throw errorHttp(409, `No se puede eliminar: tiene ${usados} coleccionables`);
  }
  const borrada = await Categoria.findByIdAndDelete(req.params.id);
  if (!borrada) {
    throw errorHttp(404, 'La categoría no existe');
  }
  res.status(204).end();
}
