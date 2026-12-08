import mongoose from 'mongoose';

export const CONDICIONES = ['Nuevo', 'Como nuevo', 'Usado', 'Para restaurar'];

const coleccionableSchema = new mongoose.Schema({
  categoria: { type: mongoose.Schema.Types.ObjectId, ref: 'Categoria', required: true },
  vendedor: { type: mongoose.Schema.Types.ObjectId, ref: 'Usuario', required: true },
  nombre: { type: String, required: true, trim: true, maxlength: 120 },
  descripcion: { type: String, required: true, trim: true, minlength: 20, maxlength: 2000 },
  condicion: { type: String, enum: CONDICIONES, required: true },
  anio: {
    type: Number,
    required: true,
    min: 1800,
    validate: { validator: (v) => v <= new Date().getFullYear(), message: 'El año no puede ser mayor al actual' },
  },
  imagen_url: { type: String, default: '/assets/img/sin-imagen.svg' },
  fecha_alta: { type: Date, default: Date.now },
}, { versionKey: false });

// Búsqueda por nombre
coleccionableSchema.index({ nombre: 'text' });

export const Coleccionable = mongoose.model('Coleccionable', coleccionableSchema, 'coleccionables');
