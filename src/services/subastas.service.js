import { Subasta } from '../models/subasta.model.js';
import { Oferta } from '../models/oferta.model.js';
import { errorHttp } from '../utils.js';

const DOS_MINUTOS = 2 * 60 * 1000;
let ultimaRevision = 0;

// Tarea programada (cada minuto, ver server.js):
// - las subastas programadas cuya fecha_inicio ya llegó pasan a 'activa'
// - las activas cuya fecha_fin ya pasó pasan a 'finalizada' y se guarda el ganador
export async function actualizarEstados() {
  const ahora = new Date();
  ultimaRevision = ahora.getTime();

  await Subasta.updateMany(
    { estado: 'programada', fecha_inicio: { $lte: ahora } },
    { $set: { estado: 'activa' } },
  );

  const vencidas = await Subasta.find({ estado: 'activa', fecha_fin: { $lte: ahora } });
  for (const subasta of vencidas) {
    // Las ofertas sólo pueden subir, así que el mejor postor es el autor de la oferta más alta
    await Subasta.updateOne(
      { _id: subasta._id, estado: 'activa' },
      { $set: { estado: 'finalizada', ganador: subasta.mejor_postor } },
    );
  }
  return vencidas.length;
}

// Antes de responder un listado se revisan los estados (como máximo cada 10 s)
export async function revisarSiHaceFalta() {
  if (Date.now() - ultimaRevision > 10000) {
    await actualizarEstados();
  }
}

// Subasta "vigente" de cada coleccionable: activa > programada > la más reciente
export async function subastasVigentes(idsColeccionables) {
  const subastas = await Subasta.find({ coleccionable: { $in: idsColeccionables } }).sort({ fecha_inicio: -1 });
  const prioridad = { activa: 0, programada: 1, finalizada: 2, cancelada: 3 };
  const porColeccionable = new Map();
  for (const s of subastas) {
    const clave = s.coleccionable.toString();
    const actual = porColeccionable.get(clave);
    if (!actual || prioridad[s.estado] < prioridad[actual.estado]) {
      porColeccionable.set(clave, s);
    }
  }
  return porColeccionable;
}

export function resumenSubasta(s) {
  if (!s) return null;
  return {
    id: s._id.toString(),
    estado: s.estado,
    precio_inicial: s.precio_inicial,
    precio_actual: s.precio_actual,
    incremento_minimo: s.incremento_minimo,
    fecha_inicio: s.fecha_inicio,
    fecha_fin: s.fecha_fin,
    total_ofertas: s.total_ofertas,
  };
}

// Reglas de una oferta (todas se validan aquí aunque el navegador ya las haya revisado)
export async function registrarOferta(usuario, subastaId, monto) {
  await actualizarEstados();
  const subasta = await Subasta.findById(subastaId).populate('coleccionable', 'vendedor nombre');
  if (!subasta || !subasta.coleccionable) {
    throw errorHttp(404, 'La subasta no existe');
  }

  const ahora = new Date();
  if (subasta.estado === 'programada') {
    throw errorHttp(400, 'La subasta todavía no empieza');
  }
  if (subasta.estado === 'cancelada') {
    throw errorHttp(400, 'La subasta fue cancelada');
  }
  if (subasta.estado !== 'activa' || subasta.fecha_fin <= ahora) {
    throw errorHttp(400, 'La subasta ya finalizó');
  }
  if (subasta.coleccionable.vendedor.equals(usuario._id)) {
    throw errorHttp(403, 'No puedes ofertar en tu propio artículo');
  }
  if (subasta.mejor_postor && subasta.mejor_postor.equals(usuario._id)) {
    throw errorHttp(400, 'Ya eres el mejor postor');
  }
  const minimo = subasta.precio_actual + subasta.incremento_minimo;
  if (monto < minimo) {
    throw errorHttp(400, `La oferta debe ser mayor al precio actual (mínimo $${minimo.toLocaleString('es-MX')})`);
  }

  // Extensión anti-francotirador: una oferta en los últimos 2 minutos recorre el cierre 2 minutos
  const quedan = subasta.fecha_fin.getTime() - ahora.getTime();
  const extendida = quedan < DOS_MINUTOS;
  const nuevaFechaFin = extendida ? new Date(subasta.fecha_fin.getTime() + DOS_MINUTOS) : subasta.fecha_fin;

  // Actualización atómica condicionada: sólo se aplica si nadie cambió el precio
  // entre la lectura y la escritura (dos ofertas al mismo tiempo no dejan el precio inconsistente)
  const actualizada = await Subasta.findOneAndUpdate(
    { _id: subasta._id, estado: 'activa', fecha_fin: { $gt: ahora }, precio_actual: subasta.precio_actual },
    {
      $set: { precio_actual: monto, mejor_postor: usuario._id, fecha_fin: nuevaFechaFin },
      $inc: { total_ofertas: 1 },
    },
    { returnDocument: 'after' },
  );
  if (!actualizada) {
    throw errorHttp(409, 'Alguien ofertó al mismo tiempo. Revisa el nuevo precio e intenta de nuevo');
  }

  const oferta = await Oferta.create({ subasta: subasta._id, usuario: usuario._id, monto, fecha_hora: ahora });
  return { oferta, subasta: actualizada, extendida };
}
