import mongoose from 'mongoose';

// Las imágenes subidas se guardan en MongoDB porque el disco de Render es efímero:
// un archivo escrito en el servidor se pierde en cada reinicio o nuevo despliegue.
const imagenSchema = new mongoose.Schema({
  nombre: { type: String, required: true },          // nombre aleatorio, ej. 6f1c...e2.webp
  tipo: { type: String, enum: ['image/jpeg', 'image/png', 'image/webp'], required: true },
  datos: { type: Buffer, required: true },
  tamano: { type: Number, required: true },
  subida_por: { type: mongoose.Schema.Types.ObjectId, ref: 'Usuario' },
  fecha: { type: Date, default: Date.now },
}, { versionKey: false });

export const Imagen = mongoose.model('Imagen', imagenSchema, 'imagenes');
