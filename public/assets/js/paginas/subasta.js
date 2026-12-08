// Detalle de subasta: precio actual, tiempo restante (hora del servidor), historial y formulario de oferta
import { api, horaServidor } from '../api.js';
import { iniciarPagina, usuarioActual } from '../sesion.js';
import { $, crear, alerta, dinero, fecha, tiempoRestante, insigniaEstado, parametro, conBotonOcupado } from '../util.js';

const ACTUALIZAR_CADA = 15000;
let subasta = null;
let reloj = null;
let cargando = false;

await iniciarPagina();

function mostrarColeccionable(c) {
  document.title = `${c.nombre} | Vitrina`;
  $('#migaNombre').textContent = c.nombre;
  $('#migaCategoria').textContent = c.categoria.nombre;
  $('#migaCategoria').href = `catalogo.html?categoria=${c.categoria.id}`;
  $('#imagen').src = c.imagen_url;
  $('#imagen').alt = c.nombre;
  $('#nombre').textContent = c.nombre;
  $('#datos').textContent = `${c.categoria.nombre} · Condición: ${c.condicion} · Año: ${c.anio} · Vendedor: ${c.vendedor.nombre}`;
  $('#descripcion').textContent = c.descripcion;
  $('#detalle').classList.remove('d-none');
}

function pintarHistorial(ofertas) {
  $('#totalOfertas').textContent = ofertas.length;
  const tbody = $('#tablaHistorial');
  if (ofertas.length === 0) {
    const fila = crear('tr');
    const celda = crear('td', 'text-muted', 'Todavía no hay ofertas.');
    celda.colSpan = 3;
    fila.append(celda);
    tbody.replaceChildren(fila);
    return;
  }
  tbody.replaceChildren(...ofertas.map((o, i) => {
    const fila = crear('tr', o.es_mia ? 'table-warning' : '');
    const usuario = crear('td', '', o.usuario);
    if (o.es_mia) usuario.append(crear('span', 'badge text-bg-warning ms-2', 'Tú'));
    if (i === 0) usuario.append(crear('span', 'badge text-bg-success ms-2', 'Más alta'));
    fila.append(usuario, crear('td', 'fw-semibold', dinero(o.monto)), crear('td', '', fecha(o.fecha_hora)));
    return fila;
  }));
}

function minimoPermitido() {
  return subasta.precio_actual + subasta.incremento_minimo;
}

// Qué ve el usuario debajo del precio según su situación
function pintarEstadoOferta() {
  const usuario = usuarioActual();
  const form = $('#formOferta');
  const aviso = $('#avisoOferta');
  form.classList.add('d-none');
  alerta(aviso, '');

  if (subasta.estado === 'programada') {
    alerta(aviso, `La subasta inicia el ${fecha(subasta.fecha_inicio)}. Todavía no se puede ofertar.`, 'info');
  } else if (subasta.estado === 'cancelada') {
    alerta(aviso, 'Esta subasta fue cancelada por un administrador.', 'secondary');
  } else if (subasta.estado === 'finalizada') {
    alerta(aviso, subasta.ganador ? `Subasta finalizada. Ganó ${subasta.ganador} con ${dinero(subasta.precio_actual)}.` : 'Subasta finalizada sin ofertas.', 'secondary');
  } else if (!usuario) {
    aviso.replaceChildren();
    const div = crear('div', 'alert alert-light border mb-0');
    div.append('Para ofertar necesitas una cuenta. ');
    const a = crear('a', 'alert-link', 'Inicia sesión');
    a.href = `login.html?volver=${encodeURIComponent(location.pathname + location.search)}`;
    div.append(a, ' o ');
    const r = crear('a', 'alert-link', 'regístrate');
    r.href = 'registro.html';
    div.append(r, '.');
    aviso.append(div);
  } else if (subasta.soy_vendedor) {
    alerta(aviso, 'Este artículo es tuyo: no puedes ofertar en tu propia subasta.', 'info');
  } else if (subasta.soy_mejor_postor) {
    alerta(aviso, 'Vas ganando: eres el mejor postor. Te avisaremos aquí si alguien te supera.', 'success');
  } else {
    form.classList.remove('d-none');
    const monto = $('#monto');
    monto.min = minimoPermitido();
    monto.placeholder = `Mínimo ${minimoPermitido().toLocaleString('es-MX')}`;
  }
}

function pintarSubasta() {
  const contenedorEstado = $('#estado');
  contenedorEstado.replaceChildren(insigniaEstado(subasta.estado));
  const programada = subasta.estado === 'programada';
  $('#etiquetaPrecio').textContent = programada ? 'Precio inicial' : 'Precio actual';
  $('#precioActual').textContent = dinero(subasta.precio_actual);
  $('#etiquetaTiempo').textContent = programada ? 'Inicia' : 'Tiempo restante';
  $('#reglas').textContent = `Incremento mínimo: ${dinero(subasta.incremento_minimo)}. Si llega una oferta en los últimos 2 minutos, el cierre se recorre 2 minutos más. Cierre: ${fecha(subasta.fecha_fin)}.`;
  pintarHistorial(subasta.ofertas);
  pintarEstadoOferta();
  actualizarReloj();
}

// El tiempo se calcula con la hora del servidor (cambiar el reloj de la computadora no sirve de nada)
function actualizarReloj() {
  const caja = $('#tiempoRestante');
  if (subasta.estado === 'programada') {
    caja.textContent = fecha(subasta.fecha_inicio);
  } else if (subasta.estado === 'activa') {
    const faltan = new Date(subasta.fecha_fin).getTime() - horaServidor();
    caja.textContent = tiempoRestante(faltan);
    caja.classList.toggle('text-danger', faltan < 2 * 60 * 1000);
    if (faltan <= 0) {
      cargarSubasta(subasta.id); // el servidor decide el cierre
    }
  } else {
    caja.textContent = subasta.estado === 'cancelada' ? 'Cancelada' : 'Finalizada';
  }
}

async function cargarSubasta(id) {
  if (cargando) return;
  cargando = true;
  try {
    subasta = await api(`/api/subastas/${id}`);
    mostrarColeccionable(subasta.coleccionable);
    pintarSubasta();
  } catch (error) {
    alerta($('#mensajeDetalle'), error.status === 404 ? 'Esta subasta no existe o fue eliminada.' : error.message);
  } finally {
    cargando = false;
  }
}

// Coleccionable que todavía no tiene subasta
async function cargarColeccionable(id) {
  try {
    const c = await api(`/api/coleccionables/${id}`);
    if (c.subasta) {
      history.replaceState(null, '', `subasta.html?id=${c.subasta.id}`);
      return cargarSubasta(c.subasta.id);
    }
    mostrarColeccionable(c);
    $('#zonaSubasta').replaceChildren(crear('div', 'alert alert-light border', 'Este coleccionable todavía no tiene una subasta. El vendedor puede abrir una desde su perfil.'));
    $('#tituloHistorial').closest('section').classList.add('d-none');
  } catch (error) {
    alerta($('#mensajeDetalle'), error.status === 404 ? 'Este coleccionable no existe.' : error.message);
  }
}

$('#formOferta').addEventListener('submit', async (event) => {
  event.preventDefault();
  const input = $('#monto');
  const monto = Number(input.value);
  alerta($('#mensajeOferta'), '');
  // Validación en el navegador (el servidor vuelve a validar todo)
  let error = '';
  if (!input.value) error = 'Escribe el monto de tu oferta.';
  else if (!Number.isFinite(monto) || monto <= 0) error = 'El monto debe ser un número positivo.';
  else if (monto < minimoPermitido()) error = `La oferta debe ser de al menos ${dinero(minimoPermitido())} (precio actual + incremento mínimo).`;
  $('#errorMonto').textContent = error;
  input.classList.toggle('is-invalid', Boolean(error));
  if (error) return;

  try {
    const respuesta = await conBotonOcupado($('#botonOfertar'), () => api('/api/ofertas', { metodo: 'POST', datos: { subasta: subasta.id, monto } }));
    input.value = '';
    let texto = `${respuesta.mensaje}. Nuevo precio: ${dinero(respuesta.precio_actual)}.`;
    if (respuesta.extendida) texto += ' Como faltaban menos de 2 minutos, el cierre se recorrió 2 minutos.';
    await cargarSubasta(subasta.id);
    alerta($('#mensajeOferta'), texto, 'success');
  } catch (err) {
    if (err.status === 401) {
      window.location.href = `login.html?volver=${encodeURIComponent(location.pathname + location.search)}&motivo=sesion`;
      return;
    }
    alerta($('#mensajeOferta'), err.message);
    await cargarSubasta(subasta.id); // por si el precio cambió mientras tanto
  }
});

$('#monto').addEventListener('input', () => $('#monto').classList.remove('is-invalid'));

const id = parametro('id');
const idColeccionable = parametro('coleccionable');
if (id) {
  await cargarSubasta(id);
  reloj = setInterval(() => subasta && actualizarReloj(), 1000);
  // El precio se mantiene al día sin recargar la página
  setInterval(() => subasta && document.visibilityState === 'visible' && cargarSubasta(subasta.id), ACTUALIZAR_CADA);
} else if (idColeccionable) {
  await cargarColeccionable(idColeccionable);
} else {
  alerta($('#mensajeDetalle'), 'Falta indicar qué subasta quieres ver.');
}
void reloj;
