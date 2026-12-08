import { Coleccionable } from '../models/coleccionable.model.js';
import { Subasta } from '../models/subasta.model.js';
import { Oferta } from '../models/oferta.model.js';
import { Imagen } from '../models/imagen.model.js';
import { Categoria } from '../models/categoria.model.js';
import { errorHttp } from '../utils.js';
import { revisarSiHaceFalta, subastasVigentes, resumenSubasta } from '../services/subastas.service.js';

export function coleccionablePublico(c, subasta = null) {
  return {
    id: c._id.toString(),
    nombre: c.nombre,
    descripcion: c.descripcion,
    condicion: c.condicion,
    anio: c.anio,
    imagen_url: c.imagen_url,
    fecha_alta: c.fecha_alta,
    categoria: c.categoria?._id ? { id: c.categoria._id.toString(), nombre: c.categoria.nombre } : c.categoria,
    vendedor: c.vendedor?._id ? { id: c.vendedor._id.toString(), nombre: c.vendedor.nombre } : c.vendedor,
    subasta: resumenSubasta(subasta),
  };
}

function escaparRegex(texto) {
  return texto.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

// GET /api/coleccionables?q=&categoria=&condicion=&min=&max=&estado=&pagina=&limite=
export async function listar(req, res) {
  await revisarSiHaceFalta();
  const { q, categoria, min, max, estado, condicion } = req.query;
  const pagina = Number(req.query.pagina) || 1;
  const limite = Number(req.query.limite) || 12;

  const filtro = {};
  if (q) filtro.nombre = { $regex: escaparRegex(q), $options: 'i' };
  if (categoria) filtro.categoria = categoria;
  if (condicion) filtro.condicion = condicion;

  // Precio y estado son datos de la subasta: primero se buscan las subastas que cumplen
  if (min !== undefined || max !== undefined || estado) {
    const filtroSubasta = {};
    if (estado) filtroSubasta.estado = { $in: estado.split(',') };
    if (min !== undefined || max !== undefined) {
      filtroSubasta.precio_actual = {};
      if (min !== undefined) filtroSubasta.precio_actual.$gte = Number(min);
      if (max !== undefined) filtroSubasta.precio_actual.$lte = Number(max);
    }
    filtro._id = { $in: await Subasta.distinct('coleccionable', filtroSubasta) };
  }

  const total = await Coleccionable.countDocuments(filtro);
  const coleccionables = await Coleccionable.find(filtro)
    .sort({ fecha_alta: -1 })
    .skip((pagina - 1) * limite)
    .limit(limite)
    .populate('categoria', 'nombre')
    .populate('vendedor', 'nombre');
  const vigentes = await subastasVigentes(coleccionables.map((c) => c._id));

  res.json({
    datos: coleccionables.map((c) => coleccionablePublico(c, vigentes.get(c._id.toString()))),
    paginacion: { pagina, limite, total, total_paginas: Math.max(1, Math.ceil(total / limite)) },
    hora_servidor: new Date(),
  });
}

// GET /api/coleccionables/:id
export async function obtener(req, res) {
  await revisarSiHaceFalta();
  const coleccionable = await Coleccionable.findById(req.params.id)
    .populate('categoria', 'nombre')
    .populate('vendedor', 'nombre');
  if (!coleccionable) {
    throw errorHttp(404, 'El coleccionable no existe');
  }
  const vigentes = await subastasVigentes([coleccionable._id]);
  res.json(coleccionablePublico(coleccionable, vigentes.get(coleccionable._id.toString())));
}

// POST /api/coleccionables (multipart/form-data con el campo "imagen")
export async function crear(req, res) {
  if (!(await Categoria.exists({ _id: req.body.categoria }))) {
    throw errorHttp(400, 'La categoría no existe');
  }
  const coleccionable = await Coleccionable.create({
    nombre: req.body.nombre,
    descripcion: req.body.descripcion,
    condicion: req.body.condicion,
    anio: Number(req.body.anio),
    categoria: req.body.categoria,
    vendedor: req.usuario._id,
    ...(req.imagenUrl && { imagen_url: req.imagenUrl }),
  });
  await coleccionable.populate('categoria', 'nombre');
  res.status(201).json(coleccionablePublico(coleccionable));
}

async function buscarPropio(req) {
  const coleccionable = await Coleccionable.findById(req.params.id);
  if (!coleccionable) {
    throw errorHttp(404, 'El coleccionable no existe');
  }
  const esDueno = coleccionable.vendedor.equals(req.usuario._id);
  if (!esDueno && req.usuario.rol !== 'administrador') {
    throw errorHttp(403, 'No tienes permisos');
  }
  return coleccionable;
}

async function borrarImagenSubida(url) {
  if (url?.startsWith('/api/imagenes/')) {
    await Imagen.findByIdAndDelete(url.split('/').pop());
  }
}

// PUT /api/coleccionables/:id (dueño o administrador)
export async function actualizar(req, res) {
  const coleccionable = await buscarPropio(req);
  if (req.body.categoria && !(await Categoria.exists({ _id: req.body.categoria }))) {
    throw errorHttp(400, 'La categoría no existe');
  }
  for (const campo of ['nombre', 'descripcion', 'condicion', 'categoria']) {
    if (req.body[campo] !== undefined) coleccionable[campo] = req.body[campo];
  }
  if (req.body.anio !== undefined) coleccionable.anio = Number(req.body.anio);
  if (req.imagenUrl) {
    await borrarImagenSubida(coleccionable.imagen_url);
    coleccionable.imagen_url = req.imagenUrl;
  }
  await coleccionable.save();
  await coleccionable.populate([{ path: 'categoria', select: 'nombre' }, { path: 'vendedor', select: 'nombre' }]);
  res.json(coleccionablePublico(coleccionable));
}

// DELETE /api/coleccionables/:id (dueño o administrador)
export async function eliminar(req, res) {
  const coleccionable = await buscarPropio(req);
  const conOfertas = await Subasta.exists({ coleccionable: coleccionable._id, estado: 'activa', total_ofertas: { $gt: 0 } });
  if (conOfertas) {
    throw errorHttp(409, 'No se puede dar de baja: tiene una subasta activa con ofertas');
  }
  const subastas = await Subasta.find({ coleccionable: coleccionable._id }).distinct('_id');
  await Oferta.deleteMany({ subasta: { $in: subastas } });
  await Subasta.deleteMany({ _id: { $in: subastas } });
  await borrarImagenSubida(coleccionable.imagen_url);
  await coleccionable.deleteOne();
  res.status(204).end();
}
