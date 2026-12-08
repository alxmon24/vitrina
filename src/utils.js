// Error con código HTTP: lo lanzan los controladores y lo responde manejarErrores
export function errorHttp(status, mensaje) {
  const error = new Error(mensaje);
  error.status = status;
  return error;
}
