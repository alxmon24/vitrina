import multer from 'multer';

export function rutaNoEncontrada(req, res) {
  res.status(404).json({ error: `No existe la ruta ${req.method} ${req.originalUrl}` });
}

// Manejo centralizado: todas las respuestas de error son JSON { error }
export function manejarErrores(error, req, res, next) {
  if (error.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'El cuerpo de la petición no es un JSON válido' });
  }
  if (error instanceof multer.MulterError) {
    const mensaje = error.code === 'LIMIT_FILE_SIZE' ? 'La imagen pesa más de 2 MB' : 'No se pudo leer la imagen';
    return res.status(400).json({ error: mensaje });
  }
  if (error.name === 'CastError') {
    return res.status(400).json({ error: 'Identificador inválido' });
  }
  if (error.name === 'ValidationError') {
    const primero = Object.values(error.errors)[0];
    return res.status(400).json({ error: primero?.message || 'Datos inválidos' });
  }
  if (error.code === 11000) {
    return res.status(409).json({ error: 'Ese registro ya existe' });
  }
  if (error.status && error.status < 500) {
    return res.status(error.status).json({ error: error.message });
  }
  console.error(error);
  res.status(500).json({ error: 'Error interno del servidor' });
}
