import mongoose from 'mongoose';

const ofertaSchema = new mongoose.Schema({
  subasta: { type: mongoose.Schema.Types.ObjectId, ref: 'Subasta', required: true },
  usuario: { type: mongoose.Schema.Types.ObjectId, ref: 'Usuario', required: true },
  monto: { type: Number, required: true, min: 1 },
  fecha_hora: { type: Date, default: Date.now },
}, { versionKey: false });

ofertaSchema.index({ subasta: 1, monto: -1 });
ofertaSchema.index({ usuario: 1, fecha_hora: -1 });

export const Oferta = mongoose.model('Oferta', ofertaSchema, 'ofertas');
