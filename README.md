# Vitrina · Compra y subasta de coleccionables

Proyecto final de Desarrollo de Aplicaciones y Servicios Web (ESI3124N) · ITESO · Otoño 2026 · Equipo 1
Sergio Aguilar Rojo · Paulina Campillo Baldwin · Alan Castellón Sánchez

Vitrina es una plataforma web donde coleccionistas publican piezas (cartas, consolas, vinilos, cómics, juguetes…) y las subastan con reglas validadas en el servidor: historial de ofertas público, tiempo restante calculado con la hora del servidor y extensión anti-francotirador (una oferta en los últimos 2 minutos recorre el cierre 2 minutos).

## Tecnologías

- **Front-end:** HTML5 semántico, Bootstrap 5.3 + Bootstrap Icons (CDN), JavaScript en módulos (`fetch` + `async/await`), sin frameworks.
- **Back-end:** Node.js 20+, Express 5 (Router + archivos estáticos), express-validator, multer.
- **Base de datos:** MongoDB Atlas con Mongoose (5 colecciones con relaciones por `ref` + `populate`).
- **Seguridad:** bcrypt (costo 12), JWT de 2 h dentro de una cookie `httpOnly`/`Secure`/`SameSite=Lax`, lista de tokens revocados con índice TTL, middlewares de sesión y de rol.
- **Despliegue:** Render (Web Service gratuito) + MongoDB Atlas (M0).

## Cómo correrlo en local

```bash
npm install
cp .env.template .env      # y llenar MONGODB_URI y JWT_SECRET
npm run dev                # nodemon, http://localhost:3000
```

- `npm start` – inicia sin nodemon (lo usa Render).
- `npm run seed` – borra la base y vuelve a cargar los datos de prueba.
- `npm run smoke` – prueba de humo de toda la API (50 comprobaciones; deja un usuario de prueba desactivado).
- `test/requests.http` – peticiones para REST Client (VS Code).

Si la base está vacía al arrancar (y `SEED_AUTOMATICO=true`), el servidor carga solo los datos de prueba.

## Usuarios de prueba

| Rol | Correo | Contraseña |
| --- | --- | --- |
| Administrador | admin@vitrina.mx | Vitrina2026 |
| Usuario registrado | luis@vitrina.mx | Vitrina2026 |
| Usuario registrado | sofia@vitrina.mx | Vitrina2026 |
| Usuario registrado | diego@vitrina.mx | Vitrina2026 |

Datos precargados: 4 usuarios, 8 categorías, 25 coleccionables, 16 subastas (9 activas, 3 programadas, 3 finalizadas con ganador y 1 cancelada) y 34 ofertas. Las fechas se calculan a partir del momento en que se cargan.

## Estructura

```
src/
  server.js            conecta a MongoDB, carga el seed si hace falta, tarea programada y listen
  app.js               middlewares globales, estáticos, routers y manejo de errores
  config/              variables de entorno y conexión
  models/              Usuario, Categoria, Coleccionable, Subasta, Oferta, Imagen, TokenRevocado
  middlewares/         auth (sesión, rol, dueño), reglas de validación, subida de imágenes, errores
  routes/              un Router por recurso
  controllers/         lógica de cada endpoint
  services/            reglas de subasta (ofertar, cierre automático)
  seed/                datos de prueba
public/                páginas HTML, CSS, JS del navegador e imágenes
scripts/smoke.js       prueba de humo
test/requests.http     REST Client
render.yaml            blueprint de Render
```

## API

Todas las respuestas son JSON. Los errores tienen la forma `{ "error": "mensaje" }` (y `errores` con el detalle por campo en los 400 de validación).

| Método | Ruta | Acceso | Descripción |
| --- | --- | --- | --- |
| GET | /api/salud | Público | Estado del servidor y hora del servidor |
| POST | /api/auth/registro | Invitado | Crea la cuenta (bcrypt) |
| POST | /api/auth/login | Invitado | Valida credenciales y crea la cookie `vitrina_token` |
| GET | /api/auth/sesion | Público | Usuario de la sesión actual (o `null`) y su vencimiento |
| POST | /api/auth/renovar | Registrado | Nuevo token de 2 h (actualiza la cookie, revoca el anterior) |
| POST | /api/auth/logout | Registrado | Revoca el token y borra la cookie |
| GET / PUT / DELETE | /api/preferencias | Público | Lee, crea/actualiza o borra la cookie `vitrina_prefs` |
| GET | /api/categorias | Público | Categorías con número de artículos |
| GET | /api/coleccionables | Público | Catálogo: `q`, `categoria`, `condicion`, `min`, `max`, `estado`, `pagina`, `limite` |
| GET | /api/coleccionables/:id | Público | Detalle con su subasta vigente |
| POST | /api/coleccionables | Registrado | Publica un artículo (multipart, imagen JPG/PNG/WebP ≤ 2 MB) |
| PUT | /api/coleccionables/:id | Dueño o admin | Edita un artículo |
| DELETE | /api/coleccionables/:id | Dueño o admin | Da de baja un artículo (no si su subasta activa tiene ofertas) |
| GET | /api/subastas | Público | Lista por estado (`estado`, `limite`) |
| GET | /api/subastas/:id | Público | Detalle, precio actual e historial de ofertas |
| POST | /api/subastas | Dueño o admin | Abre una subasta sobre un coleccionable |
| POST | /api/ofertas | Registrado | Registra una oferta y actualiza el precio |
| GET | /api/usuarios/:id | Dueño o admin | Perfil con resumen de actividad |
| PUT | /api/usuarios/:id | Dueño o admin | Cambia el nombre |
| GET | /api/usuarios/:id/ofertas | Dueño o admin | Ofertas del usuario con su situación |
| GET | /api/usuarios/:id/coleccionables | Dueño o admin | Artículos publicados por el usuario |
| GET | /api/imagenes/:id | Público | Imagen subida por un usuario |
| GET | /api/admin/resumen | Admin | Totales del panel |
| GET | /api/admin/usuarios | Admin | Lista de usuarios |
| DELETE | /api/admin/usuarios/:id | Admin | Desactiva una cuenta (`activo = false`) |
| PATCH | /api/admin/usuarios/:id | Admin | Reactiva o desactiva (`{ "activo": true }`) |
| POST | /api/admin/categorias | Admin | Crea categoría |
| PUT | /api/admin/categorias/:id | Admin | Edita categoría |
| DELETE | /api/admin/categorias/:id | Admin | Elimina categoría sin artículos |
| PUT | /api/admin/subastas/:id | Admin | Edita (cierre, incremento) o cancela una subasta |
| GET | /api/admin/ofertas | Admin | Últimas 100 ofertas |

### Reglas de negocio validadas en el servidor

| Regla | Respuesta si falla |
| --- | --- |
| Correo único | 409 · Ese correo ya está registrado |
| Contraseña: 8+ caracteres, una mayúscula y un número | 400 · La contraseña no cumple el formato |
| Subasta activa y antes de `fecha_fin` (hora del servidor) | 400 · La subasta ya finalizó |
| Monto ≥ precio actual + incremento mínimo | 400 · La oferta debe ser mayor al precio actual |
| El vendedor no puede ofertar en su artículo | 403 · No puedes ofertar en tu propio artículo |
| El mejor postor no puede volver a ofertar | 400 · Ya eres el mejor postor |
| Sólo el dueño o un admin edita / da de baja | 403 · No tienes permisos |
| Dos ofertas al mismo tiempo | 409 · Alguien ofertó al mismo tiempo (actualización atómica condicionada) |

Una tarea programada (cada minuto) activa las subastas programadas y cierra las vencidas guardando al ganador.

## Cookies

| Cookie | Tipo | Duración | Atributos |
| --- | --- | --- | --- |
| `vitrina_token` | Sesión (JWT) | 2 h | HttpOnly, Secure (producción), SameSite=Lax |
| `vitrina_prefs` | Preferencia de vista del catálogo | 30 días | Secure (producción), SameSite=Lax |

## Despliegue en Render

1. Subir este repositorio a GitHub.
2. En MongoDB Atlas: crear un usuario de base de datos y permitir el acceso desde cualquier IP (`0.0.0.0/0`), porque Render no tiene IP fija en el plan gratuito.
3. En Render: **New → Blueprint**, elegir el repositorio (usa `render.yaml`) y pegar la `MONGODB_URI` cuando la pida. `JWT_SECRET` se genera solo.
4. Al primer arranque la base está vacía y se cargan los datos de prueba.

El plan gratuito de Render apaga el servicio tras 15 minutos sin visitas; la primera petición después tarda cerca de un minuto en responder.

## Créditos de imágenes

Las fotos de ejemplo vienen de Wikimedia Commons.
- `t206.jpg` Honus Wagner T206 (dominio público) · `cartucho-gb.jpg` Evan-Amos (dominio público) · `cassettes.jpg` Brandmeister (dominio público) · `toby.jpg` The Metropolitan Museum of Art (CC0)
- `loteria.jpg` Brizeida Pérez Ramírez (CC BY-SA 4.0) · `porcelana.jpg` Störfix (CC BY-SA 3.0) · `matrioska.jpg` Fanghong / Gnomz007 (CC BY-SA 3.0) · `cartuchos.jpg` Tony Webster (CC BY 2.0) · `manga.jpg` y `historieta.jpg` Solomon203 (CC BY-SA 4.0) · `guante.jpg` Tessa Bury (CC BY 4.0) · `beisbol.jpg` Amin Eshaiker (CC BY-SA 3.0) · `rubik.jpg` Lars Karlsson (CC BY-SA 3.0)
- El resto (atari, comics, gameboy, megadrive, n64, nes, pelota, robot, tamagotchi, tarjeta, vinilo, walkman) se tomaron de Wikimedia Commons para el prototipo de interfaces.
