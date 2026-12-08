import { Usuario } from '../models/usuario.model.js';
import { Coleccionable } from '../models/coleccionable.model.js';
import { Subasta } from '../models/subasta.model.js';
import { Oferta } from '../models/oferta.model.js';
import { Categoria } from '../models/categoria.model.js';
import { errorHttp } from '../utils.js';

// GET /api/admin/resumen → números de las tarjetas del panel
export async function resumen(req, res) {
  const [usuarios, coleccionables, categorias, activas, ofertas] = await Promise.all([
    Usuario.countDocuments(),
    Coleccionable.countDocuments(),
    Categoria.countDocuments(),
    Subasta.countDocuments({ estado: 'activa' }),
    Oferta.countDocuments(),
  ]);
  res.json({ usuarios, coleccionables, categorias, subastas_activas: activas, ofertas });
}

// GET /api/admin/usuarios
export async function listarUsuarios(req, res) {
  const usuarios = await Usuario.find().sort({ fecha_registro: 1 });
  res.json(usuarios.map((u) => u.aPublico()));
}

// DELETE /api/admin/usuarios/:id → desactiva la cuenta (activo = false), no borra datos
export async function desactivarUsuario(req, res) {
  if (req.params.id === req.usuario._id.toString()) {
    throw errorHttp(400, 'No puedes desactivar tu propia cuenta');
  }
  const usuario = await Usuario.findByIdAndUpdate(req.params.id, { $set: { activo: false } }, { returnDocument: 'after' });
  if (!usuario) {
    throw errorHttp(404, 'El usuario no existe');
  }
  res.json({ mensaje: `Cuenta de ${usuario.nombre} desactivada`, usuario: usuario.aPublico() });
}

// PATCH /api/admin/usuarios/:id { activo: true } → reactivar
export async function cambiarActivo(req, res) {
  if (req.params.id === req.usuario._id.toString()) {
    throw errorHttp(400, 'No puedes cambiar tu propia cuenta');
  }
  const usuario = await Usuario.findByIdAndUpdate(req.params.id, { $set: { activo: req.body.activo } }, { returnDocument: 'after' });
  if (!usuario) {
    throw errorHttp(404, 'El usuario no existe');
  }
  res.json({ mensaje: `Cuenta de ${usuario.nombre} ${usuario.activo ? 'reactivada' : 'desactivada'}`, usuario: usuario.aPublico() });
}
