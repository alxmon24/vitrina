import { Oferta } from '../models/oferta.model.js';
import { registrarOferta } from '../services/subastas.service.js';

// POST /api/ofertas { subasta, monto }
export async function crear(req, res) {
  const { oferta, subasta, extendida } = await registrarOferta(req.usuario, req.body.subasta, Number(req.body.monto));
  res.status(201).json({
    mensaje: 'Oferta registrada correctamente',
    oferta: { id: oferta._id.toString(), monto: oferta.monto, fecha_hora: oferta.fecha_hora },
    precio_actual: subasta.precio_actual,
    fecha_fin: subasta.fecha_fin,
    total_ofertas: subasta.total_ofertas,
    extendida,
  });
}

// Estado de una oferta desde el punto de vista de quien la hizo
function situacion(oferta, usuarioId) {
  const s = oferta.subasta;
  if (s.estado === 'cancelada') return 'cancelada';
  if (s.estado === 'finalizada') return s.ganador?.equals(usuarioId) ? 'ganada' : 'perdida';
  return s.mejor_postor?.equals(usuarioId) && s.precio_actual === oferta.monto ? 'ganando' : 'superada';
}

// GET /api/usuarios/:id/ofertas (el dueño de la cuenta o un administrador)
export async function deUsuario(req, res) {
  const ofertas = await Oferta.find({ usuario: req.params.id })
    .sort({ fecha_hora: -1 })
    .populate({ path: 'subasta', populate: { path: 'coleccionable', select: 'nombre imagen_url' } });
  res.json(ofertas.filter((o) => o.subasta?.coleccionable).map((o) => ({
    id: o._id.toString(),
    monto: o.monto,
    fecha_hora: o.fecha_hora,
    situacion: situacion(o, o.usuario),
    subasta: {
      id: o.subasta._id.toString(),
      estado: o.subasta.estado,
      precio_actual: o.subasta.precio_actual,
      fecha_fin: o.subasta.fecha_fin,
      coleccionable: {
        id: o.subasta.coleccionable._id.toString(),
        nombre: o.subasta.coleccionable.nombre,
        imagen_url: o.subasta.coleccionable.imagen_url,
      },
    },
  })));
}

// GET /api/admin/ofertas → últimas 100 ofertas de toda la plataforma
export async function listarAdmin(req, res) {
  const ofertas = await Oferta.find()
    .sort({ fecha_hora: -1 })
    .limit(100)
    .populate('usuario', 'nombre correo')
    .populate({ path: 'subasta', select: 'coleccionable estado', populate: { path: 'coleccionable', select: 'nombre' } });
  res.json(ofertas.map((o) => ({
    id: o._id.toString(),
    monto: o.monto,
    fecha_hora: o.fecha_hora,
    usuario: o.usuario ? { id: o.usuario._id.toString(), nombre: o.usuario.nombre, correo: o.usuario.correo } : null,
    subasta: o.subasta ? { id: o.subasta._id.toString(), estado: o.subasta.estado, coleccionable: o.subasta.coleccionable?.nombre } : null,
  })));
}
