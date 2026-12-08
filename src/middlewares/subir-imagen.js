import crypto from 'node:crypto';
import multer from 'multer';
import { Imagen } from '../models/imagen.model.js';
import { errorHttp } from '../utils.js';

const DOS_MB = 2 * 1024 * 1024;

// El archivo se queda en memoria para revisar sus primeros bytes antes de guardarlo
export const recibirImagen = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: DOS_MB, files: 1 },
}).single('imagen');

// Tipo real según la "firma" del archivo, no según la extensión del nombre
function tipoReal(buffer) {
  if (buffer.length < 12) return null;
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) return 'image/jpeg';
  if (buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'image/png';
  if (buffer.toString('ascii', 0, 4) === 'RIFF' && buffer.toString('ascii', 8, 12) === 'WEBP') return 'image/webp';
  return null;
}

const EXTENSIONES = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };

// Si viene una imagen válida la guarda y deja la ruta en req.imagenUrl
export async function guardarImagen(req, res, next) {
  try {
    if (!req.file) {
      return next();
    }
    const tipo = tipoReal(req.file.buffer);
    if (!tipo) {
      throw errorHttp(400, 'La imagen debe ser JPG, PNG o WebP');
    }
    const nombre = `${crypto.randomBytes(12).toString('hex')}.${EXTENSIONES[tipo]}`;
    const imagen = await Imagen.create({
      nombre,
      tipo,
      datos: req.file.buffer,
      tamano: req.file.size,
      subida_por: req.usuario?._id,
    });
    req.imagenUrl = `/api/imagenes/${imagen._id}`;
    next();
  } catch (error) {
    next(error);
  }
}
