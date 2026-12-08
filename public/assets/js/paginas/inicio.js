// Pantalla de inicio: categorías y subastas por terminar
import { api } from '../api.js';
import { iniciarPagina } from '../sesion.js';
import { $, crear, alerta } from '../util.js';
import { tarjetaColeccionable, iniciarCuentasRegresivas } from '../tarjetas.js';

const usuario = await iniciarPagina();
if (usuario) {
  // Con sesión ya no tiene sentido "Crear cuenta"
  const acciones = $('#accionesHero');
  acciones.replaceChildren();
  const publicar = crear('a', 'btn btn-light', 'Publicar un coleccionable');
  publicar.href = 'publicar.html';
  const catalogo = crear('a', 'btn btn-outline-light', 'Ver catálogo');
  catalogo.href = 'catalogo.html';
  acciones.append(publicar, catalogo);
}

async function cargarCategorias() {
  const contenedor = $('#listaCategorias');
  try {
    const categorias = await api('/api/categorias');
    contenedor.replaceChildren(...categorias.map((cat) => {
      const col = crear('div', 'col');
      const a = crear('a', 'categoria text-decoration-none h-100');
      a.href = `catalogo.html?categoria=${cat.id}`;
      const icono = crear('i', `bi ${cat.icono}`);
      icono.setAttribute('aria-hidden', 'true');
      a.append(icono, crear('span', 'fw-semibold', cat.nombre), crear('span', 'small text-muted', `${cat.total_coleccionables} artículos`));
      col.append(a);
      return col;
    }));
  } catch (error) {
    alerta(contenedor, `No se pudieron cargar las categorías: ${error.message}`);
  }
}

async function cargarDestacadas() {
  const contenedor = $('#listaDestacadas');
  try {
    const { datos } = await api('/api/subastas?estado=activa&limite=4');
    if (datos.length === 0) {
      contenedor.replaceChildren(crear('p', 'text-muted', 'No hay subastas activas en este momento.'));
      return;
    }
    // La tarjeta espera un coleccionable con su subasta adentro
    contenedor.replaceChildren(...datos.map((s) => {
      const { coleccionable, ...subasta } = s;
      return tarjetaColeccionable({ ...coleccionable, subasta });
    }));
  } catch (error) {
    alerta(contenedor, `No se pudieron cargar las subastas: ${error.message}`);
  }
}

await Promise.all([cargarCategorias(), cargarDestacadas()]);
iniciarCuentasRegresivas();
