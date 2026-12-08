import mongoose from 'mongoose';

export const ESTADOS_SUBASTA = ['programada', 'activa', 'finalizada', 'cancelada'];

const subastaSchema = new mongoose.Schema({
  coleccionable: { type: mongoose.Schema.Types.ObjectId, ref: 'Coleccionable', required: true },
  precio_inicial: { type: Number, required: true, min: 1 },
  // Sólo lo cambia el servidor cuando registra una oferta
  precio_actual: { type: Number, required: true },
  incremento_minimo: { type: Number, required: true, min: 1 },
  fecha_inicio: { type: Date, required: true },
  fecha_fin: {
    type: Date,
    required: true,
    validate: {
      validator(valor) { return !this.fecha_inicio || valor > this.fecha_inicio; },
      message: 'fecha_fin debe ser posterior a fecha_inicio',
    },
  },
  estado: { type: String, enum: ESTADOS_SUBASTA, default: 'programada' },
  mejor_postor: { type: mongoose.Schema.Types.ObjectId, ref: 'Usuario', default: null },
  total_ofertas: { type: Number, default: 0 },
  ganador: { type: mongoose.Schema.Types.ObjectId, ref: 'Usuario', default: null },
}, { versionKey: false });

subastaSchema.index({ estado: 1, fecha_fin: 1 });
subastaSchema.index({ coleccionable: 1 });

export const Subasta = mongoose.model('Subasta', subastaSchema, 'subastas');
