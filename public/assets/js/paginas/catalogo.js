// Catálogo: búsqueda, filtros, paginación y vista (cuadrícula/lista guardada en cookie)
import { api } from '../api.js';
import { iniciarPagina } from '../sesion.js';
import { $, $$, crear, alerta } from '../util.js';
import { tarjetaColeccionable, iniciarCuentasRegresivas } from '../tarjetas.js';
import { preferenciasLocales, guardarPreferencias } from '../preferencias.js';

const POR_PAGINA = 12;
const form = $('#formFiltros');
const resultados = $('#resultados');
let vista = preferenciasLocales().vista;
let ultimaRespuesta = null;

await iniciarPagina();

// Llena el select de categorías desde la API
async function cargarCategorias() {
  const categorias = await api('/api/categorias');
  const select = $('#filtroCategoria');
  for (const cat of categorias) {
    const opcion = crear('option', '', cat.nombre);
    opcion.value = cat.id;
    select.append(opcion);
  }
}

// La URL guarda los filtros: así se puede recargar o compartir la búsqueda
function filtrosDesdeUrl() {
  const p = new URLSearchParams(location.search);
  form.q.value = p.get('q') || '';
  form.categoria.value = p.get('categoria') || '';
  form.min.value = p.get('min') || '';
  form.max.value = p.get('max') || '';
  form.condicion.value = p.get('condicion') || '';
  const estados = (p.get('estado') || '').split(',');
  $$('input[name="estado"]', form).forEach((check) => { check.checked = estados.includes(check.value); });
  return Number(p.get('pagina')) || 1;
}

function filtrosValidos() {
  const min = form.min.value;
  const max = form.max.value;
  const malo = min !== '' && max !== '' && Number(min) > Number(max);
  $('#errorPrecio').classList.toggle('d-none', !malo);
  form.max.classList.toggle('is-invalid', malo);
  return !malo;
}

function construirParametros(pagina) {
  const p = new URLSearchParams();
  if (form.q.value.trim()) p.set('q', form.q.value.trim());
  if (form.categoria.value) p.set('categoria', form.categoria.value);
  if (form.min.value !== '') p.set('min', form.min.value);
  if (form.max.value !== '') p.set('max', form.max.value);
  if (form.condicion.value) p.set('condicion', form.condicion.value);
  const estados = $$('input[name="estado"]:checked', form).map((c) => c.value);
  if (estados.length) p.set('estado', estados.join(','));
  if (pagina > 1) p.set('pagina', pagina);
  return p;
}

function pintarResultados() {
  const { datos, paginacion } = ultimaRespuesta;
  $('#totalResultados').textContent = `${paginacion.total} ${paginacion.total === 1 ? 'artículo encontrado' : 'artículos encontrados'}`;
  resultados.className = vista === 'lista' ? 'row row-cols-1 g-3' : 'row row-cols-1 row-cols-sm-2 row-cols-xl-3 g-3';
  if (datos.length === 0) {
    resultados.replaceChildren(crear('p', 'text-muted', 'No hay coleccionables con esos filtros. Prueba quitando alguno.'));
  } else {
    resultados.replaceChildren(...datos.map((c) => tarjetaColeccionable(c, vista)));
  }
  pintarPaginacion(paginacion);
}

function pintarPaginacion({ pagina, total_paginas: totalPaginas }) {
  const ul = $('#paginacion');
  ul.replaceChildren();
  if (totalPaginas <= 1) return;
  const item = (texto, numero, { activo = false, deshabilitado = false, etiqueta } = {}) => {
    const li = crear('li', `page-item${activo ? ' active' : ''}${deshabilitado ? ' disabled' : ''}`);
    const boton = crear('button', 'page-link', texto);
    boton.type = 'button';
    boton.dataset.pagina = numero;
    if (etiqueta) boton.setAttribute('aria-label', etiqueta);
    if (activo) li.setAttribute('aria-current', 'page');
    boton.disabled = deshabilitado;
    li.append(boton);
    return li;
  };
  ul.append(item('«', pagina - 1, { deshabilitado: pagina === 1, etiqueta: 'Página anterior' }));
  for (let n = 1; n <= totalPaginas; n += 1) ul.append(item(String(n), n, { activo: n === pagina }));
  ul.append(item('»', pagina + 1, { deshabilitado: pagina === totalPaginas, etiqueta: 'Página siguiente' }));
}

async function buscar(pagina = 1) {
  if (!filtrosValidos()) return;
  const parametros = construirParametros(pagina);
  history.replaceState(null, '', `catalogo.html${parametros.size ? `?${parametros}` : ''}`);
  parametros.set('pagina', pagina);
  parametros.set('limite', POR_PAGINA);
  $('#totalResultados').textContent = 'Buscando...';
  alerta($('#mensajeCatalogo'), '');
  try {
    ultimaRespuesta = await api(`/api/coleccionables?${parametros}`);
    pintarResultados();
  } catch (error) {
    $('#totalResultados').textContent = '';
    resultados.replaceChildren();
    alerta($('#mensajeCatalogo'), error.message);
  }
}

// ---------- Eventos ----------
form.addEventListener('submit', (event) => {
  event.preventDefault();
  buscar(1);
});
form.addEventListener('reset', () => {
  setTimeout(() => buscar(1)); // después de que el navegador limpie los campos
});
form.min.addEventListener('input', filtrosValidos);
form.max.addEventListener('input', filtrosValidos);

$('#paginacion').addEventListener('click', (event) => {
  const boton = event.target.closest('button[data-pagina]');
  if (boton && !boton.disabled) {
    buscar(Number(boton.dataset.pagina));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
});

$$('input[name="vista"]').forEach((radio) => {
  radio.checked = radio.value === vista;
  radio.addEventListener('change', async () => {
    vista = radio.value;
    if (ultimaRespuesta) pintarResultados();
    try {
      await guardarPreferencias({ vista }); // actualiza la cookie vitrina_prefs
    } catch {
      // si no se pudo guardar, la vista cambia sólo en esta visita
    }
  });
});

try {
  await cargarCategorias();
} catch (error) {
  alerta($('#mensajeCatalogo'), `No se pudieron cargar las categorías: ${error.message}`);
}
await buscar(filtrosDesdeUrl());
iniciarCuentasRegresivas();
