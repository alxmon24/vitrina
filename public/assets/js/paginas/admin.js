// Panel de administrador: todas las peticiones van a rutas que el servidor protege con
// verificarSesion + soloAdmin. Ocultar el enlace del menú sólo es comodidad visual.
import { api, horaServidor } from '../api.js';
import { iniciarPagina } from '../sesion.js';
import { $, crear, alerta, dinero, fecha, insigniaEstado, tiempoRestante, conBotonOcupado } from '../util.js';
import { confirmar, aLocal } from '../modales.js';

const yo = await iniciarPagina({ requiere: 'administrador' });
let subastas = [];
let categorias = [];
let seleccionada = null;

function boton(texto, clase, accion, id) {
  const b = crear('button', `btn btn-sm ${clase}`, texto);
  b.type = 'button';
  b.dataset.accion = accion;
  b.dataset.id = id;
  return b;
}

function filaVacia(tbody, columnas, texto) {
  const fila = crear('tr');
  const celda = crear('td', 'text-muted', texto);
  celda.colSpan = columnas;
  fila.append(celda);
  tbody.replaceChildren(fila);
}

async function cargarResumen() {
  const r = await api('/api/admin/resumen');
  $('#resColeccionables').textContent = r.coleccionables;
  $('#resActivas').textContent = r.subastas_activas;
  $('#resUsuarios').textContent = r.usuarios;
  $('#resCategorias').textContent = r.categorias;
  $('#resOfertas').textContent = r.ofertas;
}

// ---------- Subastas ----------
async function cargarSubastas() {
  const estado = $('#filtroEstadoAdmin').value;
  ({ datos: subastas } = await api(`/api/subastas${estado ? `?estado=${estado}` : ''}`));
  const tbody = $('#tablaSubastas');
  if (!subastas.length) return filaVacia(tbody, 6, 'No hay subastas con ese estado.');
  tbody.replaceChildren(...subastas.map((s) => {
    const fila = crear('tr');
    const articulo = crear('td');
    const a = crear('a', '', s.coleccionable.nombre);
    a.href = `subasta.html?id=${s.id}`;
    articulo.append(a);
    const estado = crear('td');
    estado.append(insigniaEstado(s.estado));
    const cierre = s.estado === 'activa' ? tiempoRestante(new Date(s.fecha_fin).getTime() - horaServidor()) : fecha(s.fecha_fin);
    const acciones = crear('td', 'text-nowrap');
    if (['activa', 'programada'].includes(s.estado)) {
      acciones.append(boton('Editar', 'btn-outline-secondary me-1', 'editar', s.id), boton('Cancelar', 'btn-outline-danger', 'cancelar', s.id));
    }
    fila.append(articulo, crear('td', '', dinero(s.precio_actual)), crear('td', '', s.total_ofertas), estado, crear('td', 'small', cierre), acciones);
    return fila;
  }));
}

$('#filtroEstadoAdmin').addEventListener('change', () => cargarSubastas().catch((e) => alerta($('#mensajeAdmin'), e.message)));

$('#tablaSubastas').addEventListener('click', async (event) => {
  const b = event.target.closest('button[data-accion]');
  if (!b) return;
  seleccionada = subastas.find((s) => s.id === b.dataset.id);
  if (b.dataset.accion === 'cancelar') {
    const hecho = await confirmar(`¿Cancelar la subasta de "${seleccionada.coleccionable.nombre}"? Ya no se podrá ofertar.`,
      () => api(`/api/admin/subastas/${seleccionada.id}`, { metodo: 'PUT', datos: { estado: 'cancelada' } }));
    if (hecho) {
      alerta($('#mensajeAdmin'), 'Subasta cancelada.', 'success');
      await Promise.all([cargarSubastas(), cargarResumen()]);
    }
  } else {
    $('#fechaDe').textContent = `Artículo: ${seleccionada.coleccionable.nombre}`;
    $('#nuevaFin').value = aLocal(seleccionada.fecha_fin);
    $('#nuevoIncremento').value = seleccionada.incremento_minimo;
    alerta($('#mensajeFecha'), '');
    bootstrap.Modal.getOrCreateInstance('#modalFecha').show();
  }
});

$('#formFecha').addEventListener('submit', async (event) => {
  event.preventDefault();
  const form = event.target;
  form.classList.add('was-validated');
  if (!form.checkValidity()) return;
  try {
    await conBotonOcupado($('#botonFecha'), () => api(`/api/admin/subastas/${seleccionada.id}`, {
      metodo: 'PUT',
      datos: { fecha_fin: new Date($('#nuevaFin').value).toISOString(), incremento_minimo: Number($('#nuevoIncremento').value) },
    }));
    bootstrap.Modal.getInstance('#modalFecha').hide();
    alerta($('#mensajeAdmin'), 'Subasta actualizada.', 'success');
    await cargarSubastas();
  } catch (error) {
    alerta($('#mensajeFecha'), error.message);
  }
});

// ---------- Productos ----------
async function cargarProductos() {
  const { datos } = await api('/api/coleccionables?limite=48');
  const tbody = $('#tablaProductos');
  if (!datos.length) return filaVacia(tbody, 5, 'No hay coleccionables.');
  tbody.replaceChildren(...datos.map((c) => {
    const fila = crear('tr');
    const subasta = crear('td');
    subasta.append(insigniaEstado(c.subasta?.estado));
    const acciones = crear('td', 'text-nowrap');
    acciones.append(boton('Dar de baja', 'btn-outline-danger', 'eliminar', c.id));
    acciones.querySelector('button').dataset.nombre = c.nombre;
    fila.append(crear('td', '', c.nombre), crear('td', '', c.categoria.nombre), crear('td', '', c.vendedor.nombre), subasta, acciones);
    return fila;
  }));
}

$('#tablaProductos').addEventListener('click', async (event) => {
  const b = event.target.closest('button[data-accion="eliminar"]');
  if (!b) return;
  const hecho = await confirmar(`¿Dar de baja "${b.dataset.nombre}"? Esta acción no se puede deshacer.`,
    () => api(`/api/coleccionables/${b.dataset.id}`, { metodo: 'DELETE' }));
  if (hecho) {
    alerta($('#mensajeAdmin'), `"${b.dataset.nombre}" se dio de baja.`, 'success');
    await Promise.all([cargarProductos(), cargarResumen(), cargarSubastas()]);
  }
});

// ---------- Categorías (CRUD completo) ----------
async function cargarCategorias() {
  categorias = await api('/api/categorias');
  $('#tablaCategorias').replaceChildren(...categorias.map((c) => {
    const fila = crear('tr');
    const icono = crear('td');
    icono.append(crear('i', `bi ${c.icono} fs-5 text-warning`));
    const acciones = crear('td', 'text-nowrap');
    acciones.append(boton('Editar', 'btn-outline-secondary me-1', 'editar', c.id), boton('Eliminar', 'btn-outline-danger', 'eliminar', c.id));
    fila.append(icono, crear('td', '', c.nombre), crear('td', 'small', c.descripcion), crear('td', '', c.total_coleccionables), acciones);
    return fila;
  }));
}

function limpiarFormCategoria() {
  const form = $('#formCategoria');
  form.reset();
  form.classList.remove('was-validated');
  $('#catId').value = '';
  $('#catIcono').value = 'bi-tag';
  $('#botonCategoria').textContent = 'Agregar';
  $('#cancelarCategoria').classList.add('d-none');
}
$('#cancelarCategoria').addEventListener('click', limpiarFormCategoria);

$('#formCategoria').addEventListener('submit', async (event) => {
  event.preventDefault();
  const form = event.target;
  form.classList.add('was-validated');
  if (!form.checkValidity()) return;
  const id = $('#catId').value;
  const datos = { nombre: $('#catNombre').value.trim(), descripcion: $('#catDescripcion').value.trim(), icono: $('#catIcono').value.trim() };
  try {
    await conBotonOcupado($('#botonCategoria'), () => api(id ? `/api/admin/categorias/${id}` : '/api/admin/categorias', { metodo: id ? 'PUT' : 'POST', datos }));
    alerta($('#mensajeAdmin'), id ? 'Categoría actualizada.' : 'Categoría agregada.', 'success');
    limpiarFormCategoria();
    await Promise.all([cargarCategorias(), cargarResumen()]);
  } catch (error) {
    alerta($('#mensajeAdmin'), error.message);
  }
});

$('#tablaCategorias').addEventListener('click', async (event) => {
  const b = event.target.closest('button[data-accion]');
  if (!b) return;
  const cat = categorias.find((c) => c.id === b.dataset.id);
  if (b.dataset.accion === 'editar') {
    $('#catId').value = cat.id;
    $('#catNombre').value = cat.nombre;
    $('#catDescripcion').value = cat.descripcion;
    $('#catIcono').value = cat.icono;
    $('#botonCategoria').textContent = 'Guardar';
    $('#cancelarCategoria').classList.remove('d-none');
    $('#catNombre').focus();
  } else {
    const hecho = await confirmar(`¿Eliminar la categoría "${cat.nombre}"?`, () => api(`/api/admin/categorias/${cat.id}`, { metodo: 'DELETE' }));
    if (hecho) {
      alerta($('#mensajeAdmin'), 'Categoría eliminada.', 'success');
      await Promise.all([cargarCategorias(), cargarResumen()]);
    }
  }
});

// ---------- Usuarios ----------
async function cargarUsuarios() {
  const usuarios = await api('/api/admin/usuarios');
  $('#tablaUsuarios').replaceChildren(...usuarios.map((u) => {
    const fila = crear('tr', u.activo ? '' : 'table-secondary');
    const estado = crear('td');
    estado.append(crear('span', `badge text-bg-${u.activo ? 'success' : 'secondary'}`, u.activo ? 'Activo' : 'Inactivo'));
    const acciones = crear('td');
    if (u.id !== yo.id) {
      acciones.append(u.activo ? boton('Desactivar', 'btn-outline-danger', 'desactivar', u.id) : boton('Reactivar', 'btn-outline-success', 'reactivar', u.id));
      acciones.querySelector('button').dataset.nombre = u.nombre;
    } else {
      acciones.append(crear('span', 'small text-muted', '(tú)'));
    }
    fila.append(crear('td', '', u.nombre), crear('td', '', u.correo), crear('td', '', u.rol === 'administrador' ? 'Administrador' : 'Registrado'), estado, acciones);
    return fila;
  }));
}

$('#tablaUsuarios').addEventListener('click', async (event) => {
  const b = event.target.closest('button[data-accion]');
  if (!b) return;
  const desactivar = b.dataset.accion === 'desactivar';
  const texto = desactivar ? `¿Desactivar la cuenta de ${b.dataset.nombre}? Ya no podrá iniciar sesión, pero sus datos se conservan.` : `¿Reactivar la cuenta de ${b.dataset.nombre}?`;
  const hecho = await confirmar(texto, () => (desactivar
    ? api(`/api/admin/usuarios/${b.dataset.id}`, { metodo: 'DELETE' })
    : api(`/api/admin/usuarios/${b.dataset.id}`, { metodo: 'PATCH', datos: { activo: true } })));
  if (hecho) {
    alerta($('#mensajeAdmin'), desactivar ? 'Cuenta desactivada.' : 'Cuenta reactivada.', 'success');
    await cargarUsuarios();
  }
});

// ---------- Ofertas ----------
async function cargarOfertas() {
  const ofertas = await api('/api/admin/ofertas');
  const tbody = $('#tablaOfertasAdmin');
  if (!ofertas.length) return filaVacia(tbody, 4, 'Todavía no hay ofertas.');
  tbody.replaceChildren(...ofertas.map((o) => {
    const fila = crear('tr');
    const usuario = crear('td', '', o.usuario?.nombre ?? '—');
    usuario.append(crear('div', 'small text-muted', o.usuario?.correo ?? ''));
    const articulo = crear('td');
    const a = crear('a', '', o.subasta?.coleccionable ?? '—');
    if (o.subasta) a.href = `subasta.html?id=${o.subasta.id}`;
    articulo.append(a);
    fila.append(usuario, articulo, crear('td', 'fw-semibold', dinero(o.monto)), crear('td', 'small', fecha(o.fecha_hora)));
    return fila;
  }));
}

try {
  await Promise.all([cargarResumen(), cargarSubastas(), cargarProductos(), cargarCategorias(), cargarUsuarios(), cargarOfertas()]);
} catch (error) {
  alerta($('#mensajeAdmin'), error.message);
}
