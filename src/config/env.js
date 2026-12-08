// Variables de entorno en un solo lugar. Ver .env.template
export const env = {
  puerto: Number(process.env.PORT) || 3000,
  mongoUri: process.env.MONGODB_URI,
  jwtSecreto: process.env.JWT_SECRET,
  jwtDuracion: process.env.JWT_EXPIRES_IN || '2h',
  produccion: process.env.NODE_ENV === 'production',
  // Si la base está vacía al arrancar, se carga la información de prueba (seed)
  seedAutomatico: process.env.SEED_AUTOMATICO !== 'false',
};

export function revisarEnv() {
  const faltan = [];
  if (!env.mongoUri) faltan.push('MONGODB_URI');
  if (!env.jwtSecreto) faltan.push('JWT_SECRET');
  if (faltan.length > 0) {
    throw new Error(`Faltan variables de entorno: ${faltan.join(', ')}`);
  }
}
