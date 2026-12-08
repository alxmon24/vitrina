// Prueba de humo de la API completa: npm run smoke (con el servidor encendido)
// Crea un usuario temporal, prueba reglas de negocio y limpia lo que creó.
const BASE = process.env.SMOKE_URL || `http://localhost:${process.env.PORT || 3000}`;
let fallos = 0;

function revisar(nombre, condicion, extra = '') {
  console.log(`${condicion ? 'OK  ' : 'FALLA'} ${nombre}${extra ? ` (${extra})` : ''}`);
  if (!condicion) fallos += 1;
}

// Cliente con su propio "frasco" de cookies, como un navegador
function cliente() {
  const cookies = new Map();
  return {
    cookies,
    async pedir(metodo, ruta, cuerpo, esForm = false) {
      const headers = {};
      if (cookies.size) headers.cookie = [...cookies].map(([k, v]) => `${k}=${v}`).join('; ');
      let body;
      if (cuerpo !== undefined) {
        if (esForm) body = cuerpo;
        else { headers['content-type'] = 'application/json'; body = JSON.stringify(cuerpo); }
      }
      const res = await fetch(BASE + ruta, { method: metodo, headers, body });
      for (const c of res.headers.getSetCookie()) {
        const [par] = c.split(';');
        const [k, ...v] = par.split('=');
        const valor = v.join('=');
        if (valor === '' || /Expires=Thu, 01 Jan 1970/i.test(c)) cookies.delete(k); else cookies.set(k, valor);
      }
      const texto = await res.text();
      let datos = null;
      try { datos = JSON.parse(texto); } catch { datos = texto; }
      return { status: res.status, datos, setCookie: res.headers.getSetCookie() };
    },
  };
}

const invitado = cliente();
const nuevo = cliente();
const admin = cliente();
const luis = cliente();
const correo = `prueba${Date.now()}@vitrina.mx`;

let r = await invitado.pedir('GET', '/api/salud');
revisar('GET /api/salud 200', r.status === 200);

// ---------- Registro y login ----------
r = await nuevo.pedir('POST', '/api/auth/registro', { nombre: 'Usuario Prueba', correo, contrasena: 'debil' });
revisar('registro con contraseña débil → 400', r.status === 400, r.datos.error);
r = await nuevo.pedir('POST', '/api/auth/registro', { nombre: 'Usuario Prueba', correo, contrasena: 'Prueba2026' });
revisar('registro → 201 sin hash en la respuesta', r.status === 201 && !JSON.stringify(r.datos).includes('hash'));
const idNuevo = r.datos.usuario?.id;
r = await nuevo.pedir('POST', '/api/auth/registro', { nombre: 'Usuario Prueba', correo, contrasena: 'Prueba2026' });
revisar('correo repetido → 409', r.status === 409, r.datos.error);
r = await nuevo.pedir('POST', '/api/auth/login', { correo, contrasena: 'Equivocada1' });
revisar('login con contraseña incorrecta → 401', r.status === 401);
r = await nuevo.pedir('POST', '/api/auth/login', { correo, contrasena: 'Prueba2026' });
const cookie = r.setCookie.find((c) => c.startsWith('vitrina_token='));
revisar('login → 200 y cookie vitrina_token', r.status === 200 && Boolean(cookie));
revisar('cookie con HttpOnly, SameSite=Lax y Max-Age=7200', /HttpOnly/i.test(cookie) && /SameSite=Lax/i.test(cookie) && /Max-Age=7200/.test(cookie));
const tokenViejo = nuevo.cookies.get('vitrina_token');
r = await nuevo.pedir('GET', '/api/auth/sesion');
revisar('GET /api/auth/sesion con cookie → 200', r.status === 200 && r.datos.usuario.correo === correo);
r = await invitado.pedir('GET', '/api/auth/sesion');
revisar('GET /api/auth/sesion sin cookie → invitado (usuario null)', r.status === 200 && r.datos.usuario === null);
r = await nuevo.pedir('POST', '/api/auth/renovar');
revisar('renovar → cookie nueva', r.status === 200 && nuevo.cookies.get('vitrina_token') !== tokenViejo);
r = await fetch(`${BASE}/api/usuarios/${idNuevo}`, { headers: { authorization: `Bearer ${tokenViejo}` } });
revisar('token anterior a la renovación queda revocado → 401', r.status === 401);

// ---------- Preferencias (cookie no httpOnly) ----------
r = await nuevo.pedir('PUT', '/api/preferencias', { vista: 'lista' });
revisar('PUT /api/preferencias crea cookie vitrina_prefs (30 días)', r.status === 200 && r.setCookie.some((c) => c.startsWith('vitrina_prefs=') && /Max-Age=2592000/.test(c)));
r = await nuevo.pedir('GET', '/api/preferencias');
revisar('GET /api/preferencias lee la cookie', r.datos.vista === 'lista');
r = await nuevo.pedir('PUT', '/api/preferencias', { vista: 'mosaico' });
revisar('vista inválida → 400', r.status === 400);
r = await nuevo.pedir('DELETE', '/api/preferencias');
revisar('DELETE /api/preferencias borra la cookie', r.status === 200 && !nuevo.cookies.has('vitrina_prefs'));

// ---------- Catálogo ----------
r = await invitado.pedir('GET', '/api/categorias');
revisar('GET /api/categorias → 8', r.status === 200 && r.datos.length >= 8);
const categoria = r.datos[0].id;
r = await invitado.pedir('GET', '/api/coleccionables?limite=4&pagina=2');
revisar('catálogo paginado', r.status === 200 && r.datos.datos.length === 4 && r.datos.paginacion.pagina === 2);
r = await invitado.pedir('GET', '/api/coleccionables?q=nintendo');
revisar('búsqueda por nombre (nintendo)', r.status === 200 && r.datos.datos.length >= 2 && r.datos.datos.every((c) => /nintendo/i.test(c.nombre)));
r = await invitado.pedir('GET', '/api/coleccionables?estado=activa&min=500&max=2000');
revisar('filtro estado + precio', r.status === 200 && r.datos.datos.every((c) => c.subasta.estado === 'activa' && c.subasta.precio_actual >= 500 && c.subasta.precio_actual <= 2000));
r = await invitado.pedir('GET', '/api/coleccionables?min=900&max=100');
revisar('min > max → 400', r.status === 400, r.datos.error);
r = await invitado.pedir('GET', '/api/coleccionables/abc');
revisar('id inválido → 400', r.status === 400);
r = await invitado.pedir('GET', '/api/coleccionables/0123456789abcdef01234567');
revisar('id inexistente → 404', r.status === 404);

// ---------- Ofertas ----------
r = await invitado.pedir('GET', '/api/subastas?estado=activa');
const activas = r.datos.datos;
const finalizadas = (await invitado.pedir('GET', '/api/subastas?estado=finalizada')).datos.datos;
const sub = activas.find((s) => s.total_ofertas > 0);
r = await invitado.pedir('POST', '/api/ofertas', { subasta: sub.id, monto: 999999 });
revisar('ofertar sin sesión → 401', r.status === 401);
r = await nuevo.pedir('POST', '/api/ofertas', { subasta: finalizadas[0].id, monto: 999999 });
revisar('ofertar en subasta finalizada → 400', r.status === 400 && r.datos.error === 'La subasta ya finalizó');
r = await nuevo.pedir('POST', '/api/ofertas', { subasta: sub.id, monto: sub.precio_actual + 1 });
revisar('monto menor al mínimo → 400', r.status === 400, r.datos.error);
const monto = sub.precio_actual + sub.incremento_minimo;
r = await nuevo.pedir('POST', '/api/ofertas', { subasta: sub.id, monto });
revisar('oferta válida → 201 y precio actualizado', r.status === 201 && r.datos.precio_actual === monto);
r = await nuevo.pedir('POST', '/api/ofertas', { subasta: sub.id, monto: monto + sub.incremento_minimo });
revisar('volver a ofertar siendo el mejor postor → 400', r.status === 400 && r.datos.error === 'Ya eres el mejor postor');
r = await invitado.pedir('GET', `/api/subastas/${sub.id}`);
revisar('historial público incluye la oferta nueva', r.datos.ofertas[0].monto === monto && r.datos.ofertas[0].usuario === 'Usuario P.');

// ---------- Mis ofertas: dueño o admin ----------
r = await nuevo.pedir('GET', `/api/usuarios/${idNuevo}/ofertas`);
revisar('mis ofertas → 200 con situación "ganando"', r.status === 200 && r.datos[0]?.situacion === 'ganando');
r = await luis.pedir('POST', '/api/auth/login', { correo: 'luis@vitrina.mx', contrasena: 'Vitrina2026' });
const idLuis = r.datos.usuario.id;
r = await luis.pedir('GET', `/api/usuarios/${idNuevo}/ofertas`);
revisar('ver ofertas de otro usuario → 403', r.status === 403);

// ---------- Publicar con imagen ----------
const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');
const form = new FormData();
form.append('nombre', 'Coleccionable de prueba');
form.append('descripcion', 'Descripción de prueba con más de veinte caracteres.');
form.append('condicion', 'Usado');
form.append('anio', '1999');
form.append('categoria', categoria);
form.append('imagen', new Blob([png], { type: 'image/png' }), 'foto.png');
r = await nuevo.pedir('POST', '/api/coleccionables', form, true);
revisar('publicar coleccionable con imagen → 201', r.status === 201 && r.datos.imagen_url.startsWith('/api/imagenes/'));
const idCol = r.datos.id;
const img = await fetch(BASE + r.datos.imagen_url);
revisar('la imagen se sirve con su tipo real', img.status === 200 && img.headers.get('content-type') === 'image/png');
const falso = new FormData();
for (const [k, v] of form.entries()) if (k !== 'imagen') falso.append(k, v);
falso.append('imagen', new Blob([Buffer.from('esto no es una imagen, sólo texto')], { type: 'image/png' }), 'virus.png');
r = await nuevo.pedir('POST', '/api/coleccionables', falso, true);
revisar('archivo con extensión .png pero que no es imagen → 400', r.status === 400, r.datos.error);
r = await luis.pedir('PUT', `/api/coleccionables/${idCol}`, { nombre: 'Intento de editar ajeno' });
revisar('editar coleccionable ajeno → 403', r.status === 403);

const fin = new Date(Date.now() + 90 * 1000).toISOString();
r = await nuevo.pedir('POST', '/api/subastas', { coleccionable: idCol, precio_inicial: 100, incremento_minimo: 10, fecha_fin: fin });
revisar('crear subasta sobre su coleccionable → 201 activa', r.status === 201 && r.datos.estado === 'activa');
const idSub = r.datos.id;
r = await nuevo.pedir('POST', '/api/ofertas', { subasta: idSub, monto: 500 });
revisar('ofertar en su propio artículo → 403', r.status === 403);
r = await luis.pedir('POST', '/api/ofertas', { subasta: idSub, monto: 110 });
revisar('oferta en los últimos 2 minutos extiende el cierre', r.status === 201 && r.datos.extendida === true && new Date(r.datos.fecha_fin) > new Date(fin));

// ---------- Administrador ----------
r = await luis.pedir('GET', '/api/admin/usuarios');
revisar('usuario registrado en /api/admin → 403', r.status === 403);
r = await admin.pedir('POST', '/api/auth/login', { correo: 'admin@vitrina.mx', contrasena: 'Vitrina2026' });
revisar('login administrador', r.status === 200 && r.datos.usuario.rol === 'administrador');
r = await admin.pedir('GET', '/api/admin/resumen');
revisar('GET /api/admin/resumen', r.status === 200 && r.datos.usuarios >= 5);
r = await admin.pedir('PUT', `/api/admin/subastas/${idSub}`, { estado: 'cancelada' });
revisar('admin cancela subasta → 200', r.status === 200 && r.datos.estado === 'cancelada');
r = await luis.pedir('POST', '/api/ofertas', { subasta: idSub, monto: 200 });
revisar('ofertar en subasta cancelada → 400', r.status === 400);
r = await admin.pedir('POST', '/api/admin/categorias', { nombre: 'Categoría temporal', icono: 'bi-star' });
revisar('admin crea categoría → 201', r.status === 201);
r = await admin.pedir('DELETE', `/api/admin/categorias/${r.datos.id}`);
revisar('admin elimina categoría vacía → 204', r.status === 204);
r = await admin.pedir('DELETE', `/api/admin/usuarios/${idNuevo}`);
revisar('admin desactiva cuenta → 200', r.status === 200 && r.datos.usuario.activo === false);
r = await nuevo.pedir('GET', `/api/usuarios/${idNuevo}/ofertas`);
revisar('cuenta desactivada ya no tiene sesión → 401', r.status === 401);
r = await nuevo.pedir('POST', '/api/auth/login', { correo, contrasena: 'Prueba2026' });
revisar('cuenta desactivada no puede iniciar sesión → 403', r.status === 403);

// ---------- Limpieza ----------
r = await admin.pedir('DELETE', `/api/coleccionables/${idCol}`);
revisar('admin da de baja el coleccionable de prueba → 204', r.status === 204);

// ---------- Logout ----------
const tokenLuis = luis.cookies.get('vitrina_token');
r = await luis.pedir('POST', '/api/auth/logout');
revisar('logout → borra la cookie', r.status === 200 && !luis.cookies.has('vitrina_token'));
r = await fetch(`${BASE}/api/usuarios/${idLuis}`, { headers: { authorization: `Bearer ${tokenLuis}` } });
revisar('token de la sesión cerrada queda revocado → 401', r.status === 401);

console.log(fallos === 0 ? '\nPrueba de humo completa: todo OK' : `\n${fallos} comprobaciones fallaron`);
process.exit(fallos === 0 ? 0 : 1);
