import { validationResult } from 'express-validator';

// Responde 400 con la lista de errores si alguna regla de express-validator falló
export function validar(req, res, next) {
  const resultado = validationResult(req);
  if (resultado.isEmpty()) {
    return next();
  }
  const errores = resultado.array().map((e) => ({ campo: e.path, mensaje: e.msg }));
  res.status(400).json({ error: errores[0].mensaje, errores });
}
