// Registro: valida en el navegador y después el servidor vuelve a validar (409 si el correo ya existe)
import { api } from '../api.js';
import { iniciarPagina } from '../sesion.js';
import { $, alerta, conBotonOcupado } from '../util.js';

if (await iniciarPagina()) {
  window.location.href = 'index.html';
}

const form = $('#formRegistro');
const contrasena = $('#regContrasena');
const confirmar = $('#regConfirmar');

function revisarConfirmacion() {
  confirmar.setCustomValidity(confirmar.value && confirmar.value === contrasena.value ? '' : 'no coincide');
}
contrasena.addEventListener('input', revisarConfirmacion);
confirmar.addEventListener('input', revisarConfirmacion);
form.correo.addEventListener('input', () => {
  form.correo.setCustomValidity('');
  $('#errorCorreo').textContent = 'Escribe un correo válido.';
});

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  revisarConfirmacion();
  form.classList.add('was-validated');
  if (!form.checkValidity()) return;
  try {
    await conBotonOcupado($('#botonRegistro'), () => api('/api/auth/registro', {
      metodo: 'POST',
      datos: { nombre: form.nombre.value.trim(), correo: form.correo.value.trim(), contrasena: contrasena.value },
    }));
    window.location.href = `login.html?registrado=${encodeURIComponent(form.correo.value.trim())}`;
  } catch (error) {
    if (error.status === 409) {
      // El correo ya existe: se marca el campo para que lo corrija
      form.correo.setCustomValidity('repetido');
      $('#errorCorreo').textContent = error.message;
      alerta($('#mensajeRegistro'), '');
    } else {
      alerta($('#mensajeRegistro'), error.message);
    }
  }
});
