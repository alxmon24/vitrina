import app from './app.js';
import { env, revisarEnv } from './config/env.js';
import { conectarBD } from './config/db.js';
import { actualizarEstados } from './services/subastas.service.js';
import { cargarSiEstaVacia } from './seed/seed.js';

const UN_MINUTO = 60 * 1000;

try {
  revisarEnv();
  await conectarBD();
  if (env.seedAutomatico) {
    await cargarSiEstaVacia();
  }
  await actualizarEstados();
  // Tarea programada: cada minuto se activan/cierran subastas según su fecha
  setInterval(() => {
    actualizarEstados().catch((error) => console.error('Error al revisar subastas:', error.message));
  }, UN_MINUTO);

  app.listen(env.puerto, () => {
    console.log(`Vitrina escuchando en http://localhost:${env.puerto}`);
  });
} catch (error) {
  console.error(`No se pudo iniciar Vitrina: ${error.message}`);
  process.exit(1);
}
