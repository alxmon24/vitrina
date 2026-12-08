import bcrypt from 'bcryptjs';
import { Usuario } from '../models/usuario.model.js';
import { TokenRevocado } from '../models/token-revocado.model.js';
import { firmarToken, guardarCookieSesion, borrarCookieSesion } from '../middlewares/auth.js';
import { errorHttp } from '../utils.js';
import jwt from 'jsonwebtoken';

const COSTO_BCRYPT = 12;

function respuestaSesion(usuario, token) {
  const { exp } = jwt.decode(token);
  return { usuario: usuario.aPublico(), expira: new Date(exp * 1000) };
}

// POST /api/auth/registro
export async function registrar(req, res) {
  const { nombre, correo, contrasena } = req.body;
  if (await Usuario.exists({ correo: correo.toLowerCase() })) {
    throw errorHttp(409, 'Ese correo ya está registrado');
  }
  const contrasena_hash = await bcrypt.hash(contrasena, COSTO_BCRYPT);
  const usuario = await Usuario.create({ nombre, correo, contrasena_hash });
  res.status(201).json({ mensaje: 'Cuenta creada. Ya puedes iniciar sesión', usuario: usuario.aPublico() });
}

// POST /api/auth/login → crea la cookie de sesión con el JWT
export async function iniciarSesion(req, res) {
  const { correo, contrasena } = req.body;
  const usuario = await Usuario.findOne({ correo: correo.toLowerCase() }).select('+contrasena_hash');
  const valida = usuario && (await bcrypt.compare(contrasena, usuario.contrasena_hash));
  if (!valida) {
    throw errorHttp(401, 'Correo o contraseña incorrectos');
  }
  if (!usuario.activo) {
    throw errorHttp(403, 'Tu cuenta está desactivada');
  }
  const token = firmarToken(usuario);
  guardarCookieSesion(res, token);
  res.json({ mensaje: `Bienvenido, ${usuario.nombre}`, ...respuestaSesion(usuario, token) });
}

// GET /api/auth/sesion → quién soy (la cookie es httpOnly, el navegador no puede leerla).
// Para un invitado responde 200 con usuario null (no es un error visitar la página sin sesión).
export async function sesionActual(req, res) {
  if (!req.usuario) {
    return res.json({ usuario: null, expira: null });
  }
  res.json({ usuario: req.usuario.aPublico(), expira: new Date(req.token.exp * 1000) });
}

// POST /api/auth/renovar → actualiza la cookie con un token nuevo de 2 horas
export async function renovarSesion(req, res) {
  await TokenRevocado.create({ jti: req.token.jti, expira: new Date(req.token.exp * 1000) });
  const token = firmarToken(req.usuario);
  guardarCookieSesion(res, token);
  res.json({ mensaje: 'Sesión renovada', ...respuestaSesion(req.usuario, token) });
}

// POST /api/auth/logout → revoca el token y borra la cookie
export async function cerrarSesion(req, res) {
  await TokenRevocado.updateOne(
    { jti: req.token.jti },
    { $setOnInsert: { jti: req.token.jti, expira: new Date(req.token.exp * 1000) } },
    { upsert: true },
  );
  borrarCookieSesion(res);
  res.json({ mensaje: 'Sesión cerrada' });
}
