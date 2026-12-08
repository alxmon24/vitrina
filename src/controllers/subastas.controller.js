import { Subasta } from '../models/subasta.model.js';
import { Coleccionable } from '../models/coleccionable.model.js';
import { Oferta } from '../models/oferta.model.js';
import { errorHttp } from '../utils.js';
import { revisarSiHaceFalta, resumenSubasta } from '../services/subastas.service.js';
import { coleccionablePublico } from './coleccionables.controller.js';

// En el historial público sólo se muestra el nombre y la inicial del apellido
export function nombreCorto(nombre = '') {
  const [primero, segundo] = nombre.trim().split(/\s+/);
  return segundo ? `${primero} ${segundo[0]}.` : primero;
}

function subastaConColeccionable(s) {
  return {
    ...resumenSubasta(s),
    coleccionable: s.coleccionable?._id ? coleccionablePublico(s.coleccionable) : s.coleccionable,
  };
}

// GET /api/subastas?estado=activa&limite=4 (destacadas del inicio y lista del panel)
export async function listar(req, res) {
  await revisarSiHaceFalta();
  const filtro = req.query.estado ? { estado: req.query.estado } : {};
  const limite = Number(req.query.limite) || 50;
  const orden = req.query.estado === 'activa' ? { fecha_fin: 1 } : { fecha_inicio: -1 };
  const subastas = await Subasta.find(filtro)
    .sort(orden)
    .limit(limite)
    .populate({ path: 'coleccionable', populate: [{ path: 'categoria', select: 'nombre' }, { path: 'vendedor', select: 'nombre' }] });
  res.json({ datos: subastas.filter((s) => s.coleccionable).map(subastaConColeccionable), hora_servidor: new Date() });
}

// GET /api/subastas/:id → detalle, precio actual e historial de ofertas (público)
export async function obtener(req, res) {
  await revisarSiHaceFalta();
  const subasta = await Subasta.findById(req.params.id)
    .populate({ path: 'coleccionable', populate: [{ path: 'categoria', select: 'nombre' }, { path: 'vendedor', select: 'nombre' }] })
    .populate('ganador', 'nombre');
  if (!subasta || !subasta.coleccionable) {
    throw errorHttp(404, 'La subasta no existe');
  }
  const ofertas = await Oferta.find({ subasta: subasta._id }).sort({ monto: -1 }).populate('usuario', 'nombre');
  res.json({
    ...subastaConColeccionable(subasta),
    ganador: subasta.ganador ? nombreCorto(subasta.ganador.nombre) : null,
    soy_mejor_postor: Boolean(req.usuario && subasta.mejor_postor?.equals(req.usuario._id)),
    soy_vendedor: Boolean(req.usuario && subasta.coleccionable.vendedor._id.equals(req.usuario._id)),
    ofertas: ofertas.map((o) => ({
      id: o._id.toString(),
      usuario: nombreCorto(o.usuario?.nombre),
      es_mia: Boolean(req.usuario && o.usuario?._id.equals(req.usuario._id)),
      monto: o.monto,
      fecha_hora: o.fecha_hora,
    })),
    hora_servidor: new Date(),
  });
}

// POST /api/subastas → el dueño (o un administrador) abre una subasta sobre su coleccionable
export async function crear(req, res) {
  const { coleccionable: idColeccionable, precio_inicial, incremento_minimo } = req.body;
  const coleccionable = await Coleccionable.findById(idColeccionable);
  if (!coleccionable) {
    throw errorHttp(404, 'El coleccionable no existe');
  }
  if (!coleccionable.vendedor.equals(req.usuario._id) && req.usuario.rol !== 'administrador') {
    throw errorHttp(403, 'No tienes permisos');
  }
  const enCurso = await Subasta.exists({ coleccionable: coleccionable._id, estado: { $in: ['activa', 'programada'] } });
  if (enCurso) {
    throw errorHttp(409, 'Ese coleccionable ya tiene una subasta en curso');
  }
  const ahora = new Date();
  const fecha_inicio = req.body.fecha_inicio ? new Date(req.body.fecha_inicio) : ahora;
  const fecha_fin = new Date(req.body.fecha_fin);
  if (fecha_fin <= ahora) {
    throw errorHttp(400, 'La fecha de cierre debe ser futura');
  }
  if (fecha_fin <= fecha_inicio) {
    throw errorHttp(400, 'La fecha de cierre debe ser posterior a la de inicio');
  }
  const subasta = await Subasta.create({
    coleccionable: coleccionable._id,
    precio_inicial,
    precio_actual: precio_inicial,
    incremento_minimo,
    fecha_inicio,
    fecha_fin,
    estado: fecha_inicio <= ahora ? 'activa' : 'programada',
  });
  res.status(201).json(resumenSubasta(subasta));
}

// PUT /api/admin/subastas/:id → editar o cancelar (sólo administrador)
export async function actualizarAdmin(req, res) {
  const subasta = await Subasta.findById(req.params.id);
  if (!subasta) {
    throw errorHttp(404, 'La subasta no existe');
  }
  if (['finalizada', 'cancelada'].includes(subasta.estado)) {
    throw errorHttp(409, `No se puede modificar una subasta ${subasta.estado}`);
  }
  const { estado, incremento_minimo, fecha_fin, precio_inicial } = req.body;
  if (estado === 'cancelada') {
    subasta.estado = 'cancelada';
  }
  if (incremento_minimo !== undefined) subasta.incremento_minimo = incremento_minimo;
  if (fecha_fin !== undefined) {
    if (new Date(fecha_fin) <= new Date()) {
      throw errorHttp(400, 'La fecha de cierre debe ser futura');
    }
    subasta.fecha_fin = new Date(fecha_fin);
  }
  if (precio_inicial !== undefined) {
    if (subasta.total_ofertas > 0) {
      throw errorHttp(409, 'No se puede cambiar el precio inicial: la subasta ya tiene ofertas');
    }
    subasta.precio_inicial = precio_inicial;
    subasta.precio_actual = precio_inicial;
  }
  await subasta.save();
  res.json(resumenSubasta(subasta));
}
