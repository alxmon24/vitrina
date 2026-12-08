import { env } from '../config/env.js';

// Cookie de preferencias: cómo quiere ver el catálogo (cuadrícula o lista) y cuántos por página.
// No es httpOnly a propósito: el JavaScript del catálogo la lee para pintar la vista sin esperar al servidor.
export const COOKIE_PREFS = 'vitrina_prefs';
const TREINTA_DIAS_MS = 30 * 24 * 60 * 60 * 1000;
const POR_DEFECTO = { vista: 'cuadricula', por_pagina: 12 };

function leerPreferencias(req) {
  try {
    return { ...POR_DEFECTO, ...JSON.parse(req.cookies[COOKIE_PREFS] || '{}') };
  } catch {
    return { ...POR_DEFECTO };
  }
}

// GET /api/preferencias
export function obtenerPreferencias(req, res) {
  res.json(leerPreferencias(req));
}

// PUT /api/preferencias → crea o actualiza la cookie
export function guardarPreferencias(req, res) {
  const preferencias = { ...leerPreferencias(req), ...req.body };
  res.cookie(COOKIE_PREFS, JSON.stringify({ vista: preferencias.vista, por_pagina: preferencias.por_pagina }), {
    httpOnly: false,
    secure: env.produccion,
    sameSite: 'lax',
    maxAge: TREINTA_DIAS_MS,
    path: '/',
  });
  res.json({ mensaje: 'Preferencias guardadas', preferencias });
}

// DELETE /api/preferencias → borra la cookie y regresa a los valores por defecto
export function borrarPreferencias(req, res) {
  res.clearCookie(COOKIE_PREFS, { path: '/', sameSite: 'lax', secure: env.produccion });
  res.json({ mensaje: 'Preferencias borradas', preferencias: POR_DEFECTO });
}
