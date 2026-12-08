import express from 'express';
import cookieParser from 'cookie-parser';
import { fileURLToPath } from 'node:url';
import authRoutes from './routes/auth.routes.js';
import preferenciasRoutes from './routes/preferencias.routes.js';
import categoriasRoutes from './routes/categorias.routes.js';
import coleccionablesRoutes from './routes/coleccionables.routes.js';
import subastasRoutes from './routes/subastas.routes.js';
import ofertasRoutes from './routes/ofertas.routes.js';
import usuariosRoutes from './routes/usuarios.routes.js';
import adminRoutes from './routes/admin.routes.js';
import imagenesRoutes from './routes/imagenes.routes.js';
import { rutaNoEncontrada, manejarErrores } from './middlewares/errores.js';

const app = express();

// Render pone un proxy HTTPS adelante: sin esto Express no sabe que la petición fue segura
app.set('trust proxy', 1);
app.disable('x-powered-by');

app.use(express.json({ limit: '100kb' }));
app.use(cookieParser());

// El front-end (HTML, CSS, JS e imágenes) lo sirve el mismo servidor
app.use(express.static(fileURLToPath(new URL('../public', import.meta.url)), { extensions: ['html'] }));

app.get('/api/salud', (req, res) => res.json({ estado: 'ok', hora_servidor: new Date() }));
app.use('/api/auth', authRoutes);
app.use('/api/preferencias', preferenciasRoutes);
app.use('/api/categorias', categoriasRoutes);
app.use('/api/coleccionables', coleccionablesRoutes);
app.use('/api/subastas', subastasRoutes);
app.use('/api/ofertas', ofertasRoutes);
app.use('/api/usuarios', usuariosRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/imagenes', imagenesRoutes);

app.use('/api', rutaNoEncontrada);
// Cualquier otra ruta que no sea un archivo: página 404 del front-end
app.use((req, res) => res.status(404).sendFile(fileURLToPath(new URL('../public/404.html', import.meta.url))));
app.use(manejarErrores);

export default app;
