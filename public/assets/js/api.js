// api.js: todas las peticiones a la API pasan por aquí (fetch + async/await).
// La cookie de sesión (httpOnly) la manda el navegador solo; aquí no se toca el token.

export class ApiError extends Error {
  constructor(status, mensaje, errores = []) {
    super(mensaje);
    this.status = status;
    this.errores = errores;
  }
}

// Diferencia entre el reloj del servidor y el del navegador (para el tiempo restante)
let desfase = 0;
export function horaServidor() {
  return Date.now() + desfase;
}

export async function api(ruta, { metodo = 'GET', datos, formulario } = {}) {
  const opciones = { method: metodo, credentials: 'same-origin', headers: {} };
  if (formulario) {
    opciones.body = formulario; // FormData: el navegador pone el Content-Type con el boundary
  } else if (datos !== undefined) {
    opciones.headers['Content-Type'] = 'application/json';
    opciones.body = JSON.stringify(datos);
  }

  let respuesta;
  try {
    respuesta = await fetch(ruta, opciones);
  } catch {
    throw new ApiError(0, 'No se pudo conectar con el servidor. Revisa tu conexión e intenta de nuevo.');
  }

  if (respuesta.status === 204) {
    return null;
  }
  let cuerpo = null;
  try {
    cuerpo = await respuesta.json();
  } catch {
    cuerpo = null;
  }
  if (cuerpo?.hora_servidor) {
    desfase = new Date(cuerpo.hora_servidor).getTime() - Date.now();
  }
  // fetch no lanza error con 400/401/403/404/409: hay que revisar response.ok
  if (!respuesta.ok) {
    throw new ApiError(respuesta.status, cuerpo?.error || `Error ${respuesta.status}`, cuerpo?.errores || []);
  }
  return cuerpo;
}
