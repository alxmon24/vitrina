// util.js: funciones pequeñas que usan varias páginas

export const $ = (selector, raiz = document) => raiz.querySelector(selector);
export const $$ = (selector, raiz = document) => [...raiz.querySelectorAll(selector)];

export function dinero(valor) {
  return `$${Number(valor).toLocaleString('es-MX', { maximumFractionDigits: 2 })} MXN`;
}

export function fecha(valor) {
  return new Date(valor).toLocaleString('es-MX', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}

export function fechaCorta(valor) {
  return new Date(valor).toLocaleDateString('es-MX', { day: 'numeric', month: 'short' });
}

// "2 d 4 h", "3 h 15 min", "4:59" (en el último minuto se ven los segundos)
export function tiempoRestante(milisegundos) {
  if (milisegundos <= 0) return 'Finalizada';
  const s = Math.floor(milisegundos / 1000);
  const d = Math.floor(s / 86400);
  const h = Math.floor((s % 86400) / 3600);
  const m = Math.floor((s % 3600) / 60);
  if (d > 0) return `${d} d ${h} h`;
  if (h > 0) return `${h} h ${m} min`;
  return `${m}:${String(s % 60).padStart(2, '0')} min`;
}

const COLORES_ESTADO = { activa: 'success', programada: 'info', finalizada: 'secondary', cancelada: 'danger' };
export function insigniaEstado(estado) {
  const span = document.createElement('span');
  span.className = `badge text-bg-${COLORES_ESTADO[estado] || 'light'}`;
  span.textContent = estado ? estado[0].toUpperCase() + estado.slice(1) : 'Sin subasta';
  if (!estado) span.className = 'badge text-bg-light border';
  return span;
}

// Crea un elemento con clases y texto (el texto siempre con textContent, nunca innerHTML)
export function crear(etiqueta, clases = '', texto = '') {
  const el = document.createElement(etiqueta);
  if (clases) el.className = clases;
  if (texto !== '') el.textContent = texto;
  return el;
}

// Alerta de Bootstrap dentro de un contenedor
export function alerta(contenedor, texto, tipo = 'danger') {
  contenedor.replaceChildren();
  if (!texto) return;
  const div = crear('div', `alert alert-${tipo} py-2 mb-0`, texto);
  div.setAttribute('role', tipo === 'danger' ? 'alert' : 'status');
  contenedor.append(div);
}

// Desactiva un botón mientras se espera la respuesta y lo regresa a la normalidad al final
export async function conBotonOcupado(boton, tarea) {
  const textoOriginal = boton.innerHTML;
  boton.disabled = true;
  boton.innerHTML = '<span class="spinner-border spinner-border-sm me-1" aria-hidden="true"></span>Procesando...';
  try {
    return await tarea();
  } finally {
    boton.disabled = false;
    boton.innerHTML = textoOriginal;
  }
}

export function parametro(nombre) {
  return new URLSearchParams(window.location.search).get(nombre);
}
