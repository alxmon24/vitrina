// Login: POST /api/auth/login. El servidor responde con la cookie de sesión (httpOnly).
import { api } from '../api.js';
import { iniciarPagina } from '../sesion.js';
import { $, alerta, parametro, conBotonOcupado } from '../util.js';

const usuario = await iniciarPagina();
const destino = parametro('volver') && parametro('volver').startsWith('/') ? parametro('volver') : 'index.html';
if (usuario) {
  window.location.href = destino; // ya tiene sesión
}

if (parametro('motivo') === 'sesion') {
  alerta($('#mensajeLogin'), 'Necesitas iniciar sesión para continuar.', 'warning');
}
if (parametro('registrado')) {
  alerta($('#mensajeLogin'), 'Cuenta creada. Ya puedes iniciar sesión.', 'success');
  $('#correo').value = parametro('registrado');
}

const form = $('#formLogin');
form.addEventListener('submit', async (event) => {
  event.preventDefault();
  form.classList.add('was-validated');
  if (!form.checkValidity()) return;
  try {
    await conBotonOcupado($('#botonEntrar'), () => api('/api/auth/login', {
      metodo: 'POST',
      datos: { correo: form.correo.value.trim(), contrasena: form.contrasena.value },
    }));
    window.location.href = destino;
  } catch (error) {
    form.contrasena.value = '';
    form.classList.remove('was-validated');
    alerta($('#mensajeLogin'), error.message);
  }
});
