import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { Usuario } from '../models/usuario.model.js';
import { TokenRevocado } from '../models/token-revocado.model.js';
import { errorHttp } from '../utils.js';

export const COOKIE_SESION = 'vitrina_token';
const DOS_HORAS_MS = 2 * 60 * 60 * 1000;

// Atributos de la cookie de sesión:
// httpOnly → JavaScript del navegador no puede leerla (protege contra XSS)
// secure   → sólo viaja por HTTPS (en producción, Render usa HTTPS)
// sameSite → 'lax': no se envía en peticiones POST que vengan de otros sitios (CSRF)
// maxAge   → dura lo mismo que el JWT (2 horas)
export function opcionesCookieSesion() {
  return {
    httpOnly: true,
    secure: env.produccion,
    sameSite: 'lax',
    maxAge: DOS_HORAS_MS,
    path: '/',
  };
}

export function firmarToken(usuario) {
  return jwt.sign(
    { sub: usuario._id.toString(), rol: usuario.rol, nombre: usuario.nombre },
    env.jwtSecreto,
    { expiresIn: env.jwtDuracion, jwtid: crypto.randomUUID() },
  );
}

export function guardarCookieSesion(res, token) {
  res.cookie(COOKIE_SESION, token, opcionesCookieSesion());
}

export function borrarCookieSesion(res) {
  // Se borra con los mismos atributos con los que se creó (sin maxAge)
  const opciones = opcionesCookieSesion();
  delete opciones.maxAge;
  res.clearCookie(COOKIE_SESION, opciones);
}

// Lee el token de la cookie o del encabezado Authorization: Bearer <token>
function leerToken(req) {
  if (req.cookies?.[COOKIE_SESION]) {
    return req.cookies[COOKIE_SESION];
  }
  const encabezado = req.get('authorization') || '';
  if (encabezado.startsWith('Bearer ')) {
    return encabezado.slice(7);
  }
  return null;
}

async function obtenerSesion(req) {
  const token = leerToken(req);
  if (!token) {
    return null;
  }
  let datos;
  try {
    datos = jwt.verify(token, env.jwtSecreto);
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      throw errorHttp(401, 'Tu sesión expiró, vuelve a iniciar sesión');
    }
    throw errorHttp(401, 'Sesión inválida');
  }
  if (await TokenRevocado.exists({ jti: datos.jti })) {
    throw errorHttp(401, 'La sesión ya fue cerrada');
  }
  const usuario = await Usuario.findById(datos.sub);
  if (!usuario || !usuario.activo) {
    throw errorHttp(401, 'La cuenta no existe o está desactivada');
  }
  return { usuario, token: datos };
}

// Rutas protegidas: sin sesión válida → 401
export async function verificarSesion(req, res, next) {
  try {
    const sesion = await obtenerSesion(req);
    if (!sesion) {
      throw errorHttp(401, 'Necesitas iniciar sesión');
    }
    req.usuario = sesion.usuario;
    req.token = sesion.token;
    next();
  } catch (error) {
    // Si la cookie ya no sirve, se borra para que el navegador no la siga mandando
    if (error.status === 401) {
      borrarCookieSesion(res);
    }
    next(error);
  }
}

// Rutas públicas que cambian un poco si hay sesión (no falla si no la hay)
export async function sesionOpcional(req, res, next) {
  try {
    const sesion = await obtenerSesion(req);
    req.usuario = sesion?.usuario ?? null;
    req.token = sesion?.token ?? null;
  } catch {
    // Cookie vencida, revocada o de una cuenta desactivada: se borra y sigue como invitado
    req.usuario = null;
    borrarCookieSesion(res);
  }
  next();
}

// Segundo middleware: sólo administradores (se usa después de verificarSesion)
export function soloAdmin(req, res, next) {
  if (req.usuario?.rol !== 'administrador') {
    return next(errorHttp(403, 'No tienes permisos'));
  }
  next();
}

// Para /api/usuarios/:id/... → el dueño de la cuenta o un administrador
export function duenoOAdmin(req, res, next) {
  const esDueno = req.usuario._id.toString() === req.params.id;
  if (!esDueno && req.usuario.rol !== 'administrador') {
    return next(errorHttp(403, 'No tienes permisos'));
  }
  next();
}
