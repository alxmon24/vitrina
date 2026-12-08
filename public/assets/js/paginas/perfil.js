// Perfil: datos del usuario, preferencias (cookie), y gestión de sus coleccionables
import { api } from '../api.js';
import { iniciarPagina, cerrarSesion } from '../sesion.js';
import { $, crear, alerta, dinero, fecha, insigniaEstado, conBotonOcupado } from '../util.js';
import { preferenciasLocales, guardarPreferencias, borrarPreferencias } from '../preferencias.js';
import { confirmar, aLocal } from '../modales.js';

const usuario = await iniciarPagina({ requiere: 'registrado' });
let publicados = [];
let seleccionado = null;

async function cargarPerfil() {
  const perfil = await api(`/api/usuarios/${usuario.id}`);
  $('#perNombre').value = perfil.nombre;
  $('#perCorreo').textContent = perfil.correo;
  $('#perRol').textContent = perfil.rol === 'administrador' ? 'Administrador' : 'Usuario registrado';
  $('#perFecha').textContent = fecha(perfil.fecha_registro);
  $('#resPublicados').textContent = perfil.resumen.publicados;
  $('#resOfertas').textContent = perfil.resumen.ofertas;
  $('#resGanadas').textContent = perfil.resumen.subastas_ganadas;
  const sesion = await api('/api/auth/sesion');
  $('#perVence').textContent = fecha(sesion.expira);
}

function botonAccion(texto, clase, accion, id, icono) {
  const b = crear('button', `btn btn-sm ${clase}`);
  b.type = 'button';
  b.dataset.accion = accion;
  b.dataset.id = id;
  b.innerHTML = `<i class="bi ${icono}"></i> `;
  b.append(texto);
  return b;
}

function pintarPublicados() {
  const tbody = $('#tablaPublicados');
  if (publicados.length === 0) {
    const fila = crear('tr');
    const celda = crear('td', 'text-muted', 'Todavía no publicas nada.');
    celda.colSpan = 4;
    fila.append(celda);
    tbody.replaceChildren(fila);
    return;
  }
  tbody.replaceChildren(...publicados.map((c) => {
    const fila = crear('tr');
    const articulo = crear('td');
    const enlace = crear('a', 'd-flex align-items-center gap-2 text-decoration-none');
    enlace.href = c.subasta ? `subasta.html?id=${c.subasta.id}` : `subasta.html?coleccionable=${c.id}`;
    const img = crear('img', 'miniatura rounded border');
    img.src = c.imagen_url;
    img.alt = '';
    enlace.append(img, crear('span', '', c.nombre));
    articulo.append(enlace);
    const estado = crear('td');
    estado.append(insigniaEstado(c.subasta?.estado));
    const acciones = crear('td', 'text-nowrap');
    acciones.append(botonAccion('Editar', 'btn-outline-secondary me-1', 'editar', c.id, 'bi-pencil'));
    const sinSubastaVigente = !c.subasta || ['finalizada', 'cancelada'].includes(c.subasta.estado);
    if (sinSubastaVigente) acciones.append(botonAccion('Subastar', 'btn-outline-warning me-1', 'subastar', c.id, 'bi-hammer'));
    acciones.append(botonAccion('Dar de baja', 'btn-outline-danger', 'eliminar', c.id, 'bi-trash'));
    fila.append(articulo, estado, crear('td', '', c.subasta ? dinero(c.subasta.precio_actual) : '—'), acciones);
    return fila;
  }));
}

async function cargarPublicados() {
  publicados = await api(`/api/usuarios/${usuario.id}/coleccionables`);
  pintarPublicados();
}

// ---------- Datos ----------
$('#formPerfil').addEventListener('submit', async (event) => {
  event.preventDefault();
  const form = event.target;
  form.classList.add('was-validated');
  if (!form.checkValidity()) return;
  try {
    await conBotonOcupado($('#botonPerfil'), () => api(`/api/usuarios/${usuario.id}`, { metodo: 'PUT', datos: { nombre: form.nombre.value.trim() } }));
    alerta($('#mensajePerfil'), 'Nombre actualizado.', 'success');
    await iniciarPagina();
  } catch (error) {
    alerta($('#mensajePerfil'), error.message);
  }
});

// ---------- Preferencias y sesión (cookies) ----------
$('#perVista').value = preferenciasLocales().vista;
$('#perVista').addEventListener('change', async (e) => {
  try {
    await guardarPreferencias({ vista: e.target.value });
    $('#mensajePrefs').textContent = 'Preferencia guardada en la cookie vitrina_prefs (30 días).';
  } catch (error) {
    $('#mensajePrefs').textContent = error.message;
  }
});
$('#borrarPrefs').addEventListener('click', async () => {
  await borrarPreferencias();
  $('#perVista').value = 'cuadricula';
  $('#mensajePrefs').textContent = 'Cookie de preferencias borrada.';
});
$('#renovarSesion').addEventListener('click', async () => {
  try {
    const sesion = await api('/api/auth/renovar', { metodo: 'POST' });
    $('#perVence').textContent = fecha(sesion.expira);
    $('#mensajePrefs').textContent = 'Sesión renovada: la cookie ahora vence en 2 horas.';
  } catch (error) {
    $('#mensajePrefs').textContent = error.message;
  }
});
$('#salirPerfil').addEventListener('click', cerrarSesion);

// ---------- Acciones sobre mis coleccionables (un listener para toda la tabla) ----------
$('#tablaPublicados').addEventListener('click', async (event) => {
  const boton = event.target.closest('button[data-accion]');
  if (!boton) return;
  seleccionado = publicados.find((c) => c.id === boton.dataset.id);
  if (boton.dataset.accion === 'editar') abrirEditar();
  if (boton.dataset.accion === 'subastar') abrirSubasta();
  if (boton.dataset.accion === 'eliminar') {
    const hecho = await confirmar(`¿Dar de baja "${seleccionado.nombre}"? Se borrarán también sus subastas que no estén activas.`, () => api(`/api/coleccionables/${seleccionado.id}`, { metodo: 'DELETE' }));
    if (hecho) {
      alerta($('#mensajePerfil'), `"${seleccionado.nombre}" se dio de baja.`, 'success');
      await Promise.all([cargarPublicados(), cargarPerfil()]);
    }
  }
});

function abrirEditar() {
  const form = $('#formEditar');
  form.classList.remove('was-validated');
  form.nombre.value = seleccionado.nombre;
  form.condicion.value = seleccionado.condicion;
  form.anio.value = seleccionado.anio;
  form.anio.max = new Date().getFullYear();
  form.descripcion.value = seleccionado.descripcion;
  form.imagen.value = '';
  alerta($('#mensajeEditar'), '');
  bootstrap.Modal.getOrCreateInstance('#modalEditar').show();
}

$('#formEditar').addEventListener('submit', async (event) => {
  event.preventDefault();
  const form = event.target;
  form.classList.add('was-validated');
  if (!form.checkValidity()) return;
  const datos = new FormData();
  for (const campo of ['nombre', 'condicion', 'anio', 'descripcion']) datos.append(campo, form[campo].value.trim());
  if (form.imagen.files[0]) datos.append('imagen', form.imagen.files[0]);
  try {
    await conBotonOcupado($('#botonEditar'), () => api(`/api/coleccionables/${seleccionado.id}`, { metodo: 'PUT', formulario: datos }));
    bootstrap.Modal.getInstance('#modalEditar').hide();
    alerta($('#mensajePerfil'), 'Cambios guardados.', 'success');
    await cargarPublicados();
  } catch (error) {
    alerta($('#mensajeEditar'), error.message);
  }
});

function abrirSubasta() {
  $('#subastaDe').textContent = `Artículo: ${seleccionado.nombre}`;
  $('#subFin').value = aLocal(Date.now() + 3 * 24 * 60 * 60 * 1000);
  $('#subPrecio').value = '';
  alerta($('#mensajeSubasta'), '');
  bootstrap.Modal.getOrCreateInstance('#modalSubasta').show();
}

$('#formSubasta').addEventListener('submit', async (event) => {
  event.preventDefault();
  const form = event.target;
  form.classList.add('was-validated');
  const fin = new Date($('#subFin').value);
  $('#subFin').setCustomValidity(fin > new Date() ? '' : 'pasada');
  if (!form.checkValidity()) return;
  try {
    const subasta = await conBotonOcupado($('#botonSubasta'), () => api('/api/subastas', {
      metodo: 'POST',
      datos: { coleccionable: seleccionado.id, precio_inicial: Number($('#subPrecio').value), incremento_minimo: Number($('#subIncremento').value), fecha_fin: fin.toISOString() },
    }));
    window.location.href = `subasta.html?id=${subasta.id}`;
  } catch (error) {
    alerta($('#mensajeSubasta'), error.message);
  }
});

try {
  await Promise.all([cargarPerfil(), cargarPublicados()]);
} catch (error) {
  alerta($('#mensajePerfil'), error.message);
}
