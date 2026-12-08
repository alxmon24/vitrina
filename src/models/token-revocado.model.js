import mongoose from 'mongoose';

// Lista de tokens revocados al cerrar sesión. El índice TTL borra cada registro
// cuando el token ya habría vencido de todos modos.
const tokenRevocadoSchema = new mongoose.Schema({
  jti: { type: String, required: true, unique: true },
  expira: { type: Date, required: true },
}, { versionKey: false });

tokenRevocadoSchema.index({ expira: 1 }, { expireAfterSeconds: 0 });

export const TokenRevocado = mongoose.model('TokenRevocado', tokenRevocadoSchema, 'tokens_revocados');
