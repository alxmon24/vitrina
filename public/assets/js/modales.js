// modales.js: modal de confirmación reutilizable (Bootstrap) que regresa una promesa
import { $, alerta, conBotonOcupado } from './util.js';

// accion: función async que se ejecuta al confirmar. Si falla, el error se muestra dentro del modal.
export function confirmar(texto, accion) {
  const elemento = $('#modalConfirmar');
  const modal = bootstrap.Modal.getOrCreateInstance(elemento);
  $('#textoConfirmar').textContent = texto;
  alerta($('#mensajeConfirmar'), '');
  const boton = $('#botonConfirmar');
  // Se reemplaza el botón para no acumular listeners de confirmaciones anteriores
  const nuevo = boton.cloneNode(true);
  boton.replaceWith(nuevo);
  return new Promise((resolve) => {
    nuevo.addEventListener('click', async () => {
      try {
        await conBotonOcupado(nuevo, accion);
        modal.hide();
        resolve(true);
      } catch (error) {
        alerta($('#mensajeConfirmar'), error.message);
      }
    });
    elemento.addEventListener('hidden.bs.modal', () => resolve(false), { once: true });
    modal.show();
  });
}

export function aLocal(fecha) {
  const f = new Date(new Date(fecha).getTime() - new Date(fecha).getTimezoneOffset() * 60000);
  return f.toISOString().slice(0, 16);
}
