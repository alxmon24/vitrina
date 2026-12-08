// Mis ofertas: GET /api/usuarios/:id/ofertas (sólo el dueño o un administrador)
import { api } from '../api.js';
import { iniciarPagina } from '../sesion.js';
import { $, $$, crear, alerta, dinero, fecha, insigniaEstado } from '../util.js';

const usuario = await iniciarPagina({ requiere: 'registrado' });
const SITUACIONES = {
  ganando: ['success', 'Vas ganando'],
  superada: ['warning', 'Te superaron'],
  ganada: ['primary', 'Ganaste'],
  perdida: ['secondary', 'No ganaste'],
  cancelada: ['danger', 'Cancelada'],
};
let ofertas = [];

function pintar(filtro = '') {
  const lista = filtro ? ofertas.filter((o) => o.situacion === filtro) : ofertas;
  const tbody = $('#tablaOfertas');
  if (lista.length === 0) {
    const fila = crear('tr');
    const celda = crear('td', 'text-muted', ofertas.length ? 'No hay ofertas con esa situación.' : 'Todavía no has ofertado. ');
    if (!ofertas.length) {
      const a = crear('a', '', 'Explora el catálogo');
      a.href = 'catalogo.html?estado=activa';
      celda.append(a);
    }
    celda.colSpan = 6;
    fila.append(celda);
    tbody.replaceChildren(fila);
    return;
  }
  tbody.replaceChildren(...lista.map((o) => {
    const fila = crear('tr');
    const producto = crear('td');
    const enlace = crear('a', 'd-flex align-items-center gap-2 text-decoration-none');
    enlace.href = `subasta.html?id=${o.subasta.id}`;
    const img = crear('img', 'miniatura rounded border');
    img.src = o.subasta.coleccionable.imagen_url;
    img.alt = '';
    enlace.append(img, crear('span', '', o.subasta.coleccionable.nombre));
    producto.append(enlace);
    const [color, texto] = SITUACIONES[o.situacion];
    const situacion = crear('td');
    situacion.append(crear('span', `badge text-bg-${color}`, texto));
    const estado = crear('td');
    estado.append(insigniaEstado(o.subasta.estado));
    fila.append(producto, crear('td', 'fw-semibold', dinero(o.monto)), crear('td', '', dinero(o.subasta.precio_actual)), estado, situacion, crear('td', 'small', fecha(o.fecha_hora)));
    return fila;
  }));
}

$('#filtroSituacion').addEventListener('click', (event) => {
  const boton = event.target.closest('button[data-situacion]');
  if (!boton) return;
  $$('#filtroSituacion .nav-link').forEach((b) => b.classList.toggle('active', b === boton));
  pintar(boton.dataset.situacion);
});

try {
  ofertas = await api(`/api/usuarios/${usuario.id}/ofertas`);
  const ganando = ofertas.filter((o) => o.situacion === 'ganando').length;
  $('#resumenOfertas').textContent = `${ofertas.length} ofertas realizadas · vas ganando en ${ganando} ${ganando === 1 ? 'subasta' : 'subastas'}`;
  pintar();
} catch (error) {
  $('#resumenOfertas').textContent = '';
  alerta($('#mensajeOfertas'), error.message);
}
