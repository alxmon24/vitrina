import mongoose from 'mongoose';
import { env } from './env.js';

export async function conectarBD() {
  try {
    await mongoose.connect(env.mongoUri, { serverSelectionTimeoutMS: 10000 });
    console.log(`MongoDB conectado (base: ${mongoose.connection.name})`);
  } catch (error) {
    // No se imprime la URI porque contiene la contraseña
    throw new Error(`No se pudo conectar a MongoDB (${error.name})`, { cause: error });
  }
}

export async function desconectarBD() {
  await mongoose.disconnect();
}
