import bcrypt from 'bcryptjs';
import { fileURLToPath } from 'node:url';
import { Usuario } from '../models/usuario.model.js';
import { Categoria } from '../models/categoria.model.js';
import { Coleccionable } from '../models/coleccionable.model.js';
import { Subasta } from '../models/subasta.model.js';
import { Oferta } from '../models/oferta.model.js';
import { Imagen } from '../models/imagen.model.js';
import { TokenRevocado } from '../models/token-revocado.model.js';
import * as datos from './datos.js';

const HORA = 60 * 60 * 1000;

// Borra todo y vuelve a cargar los datos de prueba
export async function cargarDatos() {
  await Promise.all([Usuario, Categoria, Coleccionable, Subasta, Oferta, Imagen, TokenRevocado].map((m) => m.deleteMany({})));
  await Promise.all([Usuario, Categoria, Coleccionable, Subasta, Oferta].map((m) => m.syncIndexes()));

  const hash = await bcrypt.hash(datos.CONTRASENA_PRUEBA, 12);
  const usuarios = {};
  for (const u of datos.usuarios) {
    usuarios[u.clave] = await Usuario.create({ nombre: u.nombre, correo: u.correo, rol: u.rol, contrasena_hash: hash });
  }

  const categorias = {};
  for (const c of datos.categorias) {
    categorias[c.clave] = await Categoria.create({ nombre: c.nombre, descripcion: c.descripcion, icono: c.icono });
  }

  const ahora = Date.now();
  const coleccionables = [];
  for (const [i, c] of datos.coleccionables.entries()) {
    coleccionables.push(await Coleccionable.create({
      categoria: categorias[c.categoria]._id,
      vendedor: usuarios[c.vendedor]._id,
      nombre: c.nombre,
      descripcion: c.descripcion,
      condicion: c.condicion,
      anio: c.anio,
      imagen_url: `/assets/img/col/${c.imagen}`,
      fecha_alta: new Date(ahora - (i + 10) * 7 * HORA),
    }));
  }

  const registrados = ['luis', 'sofia', 'diego'].map((clave) => usuarios[clave]);
  let totalOfertas = 0;
  for (const s of datos.subastas) {
    const coleccionable = coleccionables[s.item];
    const inicio = new Date(ahora + s.inicio * HORA);
    const fin = new Date(ahora + s.fin * HORA);
    const subasta = await Subasta.create({
      coleccionable: coleccionable._id,
      precio_inicial: s.precio,
      precio_actual: s.precio,
      incremento_minimo: s.incremento,
      fecha_inicio: inicio,
      fecha_fin: fin,
      estado: s.estado,
    });

    // Los postores se turnan entre los usuarios que no son el vendedor
    const postores = registrados.filter((u) => !u._id.equals(coleccionable.vendedor));
    const duracion = Math.min(fin.getTime(), ahora) - inicio.getTime();
    let ultimo = null;
    for (const [n, monto] of s.pujas.entries()) {
      ultimo = postores[n % postores.length];
      await Oferta.create({
        subasta: subasta._id,
        usuario: ultimo._id,
        monto,
        fecha_hora: new Date(inicio.getTime() + (duracion * (n + 1)) / (s.pujas.length + 1)),
      });
      totalOfertas += 1;
    }
    if (ultimo) {
      subasta.precio_actual = s.pujas.at(-1);
      subasta.mejor_postor = ultimo._id;
      subasta.total_ofertas = s.pujas.length;
      if (s.estado === 'finalizada') subasta.ganador = ultimo._id;
      await subasta.save();
    }
  }

  return {
    usuarios: datos.usuarios.length,
    categorias: datos.categorias.length,
    coleccionables: coleccionables.length,
    subastas: datos.subastas.length,
    ofertas: totalOfertas,
  };
}

// Se usa al arrancar el servidor: sólo carga si la base no tiene usuarios
export async function cargarSiEstaVacia() {
  if ((await Usuario.countDocuments()) > 0) {
    return;
  }
  const resumen = await cargarDatos();
  console.log('Base vacía: se cargaron los datos de prueba', resumen);
}

// npm run seed → reinicia la base con los datos de prueba
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { revisarEnv } = await import('../config/env.js');
  const { conectarBD, desconectarBD } = await import('../config/db.js');
  try {
    revisarEnv();
    await conectarBD();
    console.log('Datos cargados:', await cargarDatos());
    await desconectarBD();
  } catch (error) {
    console.error(error.message);
    process.exit(1);
  }
}
