// tarjetas.js: tarjeta de un coleccionable (se usa en el inicio y en el catálogo)
import { crear, dinero, insigniaEstado, tiempoRestante, fechaCorta } from './util.js';
import { horaServidor } from './api.js';

// Texto del tiempo según el estado de la subasta
export function textoTiempo(subasta) {
  if (!subasta) return 'Sin subasta por ahora';
  if (subasta.estado === 'programada') return `Inicia el ${fechaCorta(subasta.fecha_inicio)}`;
  if (subasta.estado === 'activa') return tiempoRestante(new Date(subasta.fecha_fin).getTime() - horaServidor());
  if (subasta.estado === 'cancelada') return 'Cancelada';
  return 'Finalizada';
}

export function enlaceDetalle(coleccionable) {
  return coleccionable.subasta ? `subasta.html?id=${coleccionable.subasta.id}` : `subasta.html?coleccionable=${coleccionable.id}`;
}

export function tarjetaColeccionable(c, vista = 'cuadricula') {
  const col = crear('div', 'col');
  const tarjeta = crear('article', `card h-100 tarjeta-item ${vista === 'lista' ? 'flex-sm-row' : ''}`);

  const img = crear('img', vista === 'lista' ? 'imagen-lista' : 'card-img-top');
  img.src = c.imagen_url;
  img.alt = c.nombre;
  img.loading = 'lazy';
  img.addEventListener('error', () => { img.src = 'assets/img/sin-imagen.svg'; }, { once: true });

  const cuerpo = crear('div', 'card-body d-flex flex-column');
  const estado = insigniaEstado(c.subasta?.estado);
  estado.classList.add('align-self-start', 'mb-2');
  const titulo = crear('h3', 'h6 card-title', c.nombre);
  const datos = crear('p', 'small text-muted mb-2', `${c.categoria?.nombre ?? ''} · ${c.condicion} · ${c.anio}`);
  const precio = crear('p', 'mb-1');
  if (c.subasta) {
    const etiqueta = c.subasta.estado === 'programada' ? 'Precio inicial' : 'Precio actual';
    precio.append(crear('span', 'small text-muted d-block', etiqueta), crear('strong', 'precio', dinero(c.subasta.precio_actual)));
  }
  const tiempo = crear('p', 'small mb-0 mt-auto');
  tiempo.innerHTML = '<i class="bi bi-clock"></i> ';
  const span = crear('span', 'cuenta', textoTiempo(c.subasta));
  if (c.subasta?.estado === 'activa') span.dataset.fin = c.subasta.fecha_fin;
  tiempo.append(span);
  cuerpo.append(estado, titulo, datos, precio, tiempo);

  const pie = crear('div', 'card-footer bg-white border-0 pt-0');
  const enlace = crear('a', 'btn btn-outline-vitrina btn-sm w-100 stretched-link', 'Ver detalle');
  enlace.href = enlaceDetalle(c);
  enlace.setAttribute('aria-label', `Ver detalle de ${c.nombre}`);
  pie.append(enlace);

  if (vista === 'lista') {
    const derecha = crear('div', 'd-flex flex-column flex-fill');
    derecha.append(cuerpo, pie);
    tarjeta.append(img, derecha);
  } else {
    tarjeta.append(img, cuerpo, pie);
  }
  col.append(tarjeta);
  return col;
}

// Un solo intervalo actualiza todas las cuentas regresivas de la página
export function iniciarCuentasRegresivas() {
  setInterval(() => {
    document.querySelectorAll('.cuenta[data-fin]').forEach((span) => {
      span.textContent = tiempoRestante(new Date(span.dataset.fin).getTime() - horaServidor());
    });
  }, 1000);
}
