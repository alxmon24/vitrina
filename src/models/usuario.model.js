import mongoose from 'mongoose';

const usuarioSchema = new mongoose.Schema({
  nombre: { type: String, required: true, trim: true, minlength: 3, maxlength: 80 },
  correo: { type: String, required: true, unique: true, lowercase: true, trim: true, maxlength: 120 },
  contrasena_hash: { type: String, required: true, select: false },
  rol: { type: String, enum: ['registrado', 'administrador'], default: 'registrado' },
  activo: { type: Boolean, default: true },
  fecha_registro: { type: Date, default: Date.now },
}, { versionKey: false });

// Lo que se manda al navegador: nunca el hash
usuarioSchema.methods.aPublico = function () {
  return {
    id: this._id.toString(),
    nombre: this.nombre,
    correo: this.correo,
    rol: this.rol,
    activo: this.activo,
    fecha_registro: this.fecha_registro,
  };
};

export const Usuario = mongoose.model('Usuario', usuarioSchema, 'usuarios');
