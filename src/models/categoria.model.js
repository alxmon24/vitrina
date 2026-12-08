import mongoose from 'mongoose';

const categoriaSchema = new mongoose.Schema({
  nombre: { type: String, required: true, unique: true, trim: true, maxlength: 60 },
  descripcion: { type: String, trim: true, maxlength: 200, default: '' },
  // Ícono de Bootstrap Icons que se muestra en el inicio (ej. "bi-controller")
  icono: { type: String, trim: true, default: 'bi-tag' },
}, { versionKey: false });

export const Categoria = mongoose.model('Categoria', categoriaSchema, 'categorias');
