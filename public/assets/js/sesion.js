// sesion.js: estado de la sesión en el navbar, protección de páginas y aviso de vencimiento.
// El rol que se usa aquí sólo decide qué botones mostrar; el servidor vuelve a revisar cada petición.
import { api } from './api.js';
import { $, crear } from './util.js';

let sesion = null;          // { usuario, expira }
let avisoProgramado = null;

export function usuarioActual() {
  return sesion?.usuario ?? null;
}

async function consultarSesion() {
  try {
    sesion = await api('/api/auth/sesion');
  } catch {
    sesion = null; // sin conexión: se trata como invitado
  }
  return sesion;
}

function pintarNavbar() {
  const zona = $('#zonaSesion');
  if (!zona) return;
  zona.replaceChildren();
  const usuario = usuarioActual();

  if (!usuario) {
    const entrar = crear('a', 'btn btn-outline-light btn-sm', 'Iniciar sesión');
    entrar.href = `login.html?volver=${encodeURIComponent(location.pathname + location.search)}`;
    const registro = crear('a', 'btn btn-warning btn-sm', 'Registrarse');
    registro.href = 'registro.html';
    zona.append(entrar, registro);
    return;
  }

  const menu = crear('div', 'dropdown');
  const boton = crear('button', 'btn btn-sm btn-light dropdown-toggle');
  boton.type = 'button';
  boton.dataset.bsToggle = 'dropdown';
  boton.setAttribute('aria-expanded', 'false');
  boton.innerHTML = '<i class="bi bi-person-circle"></i> ';
  boton.append(usuario.nombre.split(' ')[0]);

  const lista = crear('ul', 'dropdown-menu dropdown-menu-end');
  const opciones = [['perfil.html', 'bi-person', 'Mi perfil'], ['mis-ofertas.html', 'bi-cash-coin', 'Mis ofertas'], ['publicar.html', 'bi-plus-circle', 'Publicar']];
  if (usuario.rol === 'administrador') {
    opciones.push(['admin.html', 'bi-shield-lock', 'Panel de administrador']);
  }
  for (const [href, icono, texto] of opciones) {
    const a = crear('a', 'dropdown-item');
    a.href = href;
    a.innerHTML = `<i class="bi ${icono} me-2"></i>`;
    a.append(texto);
    const li = crear('li');
    li.append(a);
    lista.append(li);
  }
  const separador = crear('li');
  separador.append(crear('hr', 'dropdown-divider'));
  const salir = crear('button', 'dropdown-item text-danger', 'Cerrar sesión');
  salir.type = 'button';
  salir.addEventListener('click', cerrarSesion);
  const liSalir = crear('li');
  liSalir.append(salir);
  lista.append(separador, liSalir);

  menu.append(boton, lista);
  zona.append(menu);
}

export async function cerrarSesion() {
  try {
    await api('/api/auth/logout', { metodo: 'POST' });
  } catch {
    // aunque falle, se sale localmente
  }
  sesion = null;
  window.location.href = 'index.html';
}

// Aviso 5 minutos antes de que venza la sesión, con opción de renovarla (actualiza la cookie)
function programarAviso() {
  clearTimeout(avisoProgramado);
  if (!sesion?.usuario) return;
  const faltan = new Date(sesion.expira).getTime() - Date.now() - 5 * 60 * 1000;
  avisoProgramado = setTimeout(mostrarAvisoVencimiento, Math.max(faltan, 0));
}

function mostrarAvisoVencimiento() {
  if ($('#avisoSesion')) return;
  const aviso = crear('div', 'alert alert-warning shadow position-fixed bottom-0 end-0 m-3 d-flex align-items-center gap-2');
  aviso.id = 'avisoSesion';
  aviso.style.zIndex = 1080;
  aviso.append(crear('span', '', 'Tu sesión vence pronto.'));
  const renovar = crear('button', 'btn btn-sm btn-vitrina', 'Seguir conectado');
  renovar.type = 'button';
  renovar.addEventListener('click', async () => {
    try {
      sesion = await api('/api/auth/renovar', { metodo: 'POST' });
      aviso.remove();
      programarAviso();
    } catch {
      window.location.href = 'login.html';
    }
  });
  aviso.append(renovar);
  document.body.append(aviso);
}

// Llamar al inicio de cada página.
// requiere: 'registrado' (cualquier sesión) o 'administrador'
export async function iniciarPagina({ requiere } = {}) {
  await consultarSesion();
  pintarNavbar();
  programarAviso();
  const usuario = usuarioActual();
  if (requiere && !usuario) {
    window.location.href = `login.html?volver=${encodeURIComponent(location.pathname + location.search)}&motivo=sesion`;
    return new Promise(() => {}); // la página no continúa
  }
  if (requiere === 'administrador' && usuario.rol !== 'administrador') {
    window.location.href = 'index.html';
    return new Promise(() => {});
  }
  return usuario;
}
