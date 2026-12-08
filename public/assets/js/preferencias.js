// preferencias.js: cookie vitrina_prefs (vista del catálogo). La crea y la borra el servidor,
// pero como no es httpOnly el navegador también puede leerla con document.cookie.
import { api } from './api.js';

export function leerCookie(nombre) {
  const par = document.cookie.split('; ').find((c) => c.startsWith(`${nombre}=`));
  return par ? decodeURIComponent(par.split('=').slice(1).join('=')) : null;
}

export function preferenciasLocales() {
  try {
    return { vista: 'cuadricula', ...JSON.parse(leerCookie('vitrina_prefs') || '{}') };
  } catch {
    return { vista: 'cuadricula' };
  }
}

export async function guardarPreferencias(cambios) {
  return api('/api/preferencias', { metodo: 'PUT', datos: cambios });
}

export async function borrarPreferencias() {
  return api('/api/preferencias', { metodo: 'DELETE' });
}
