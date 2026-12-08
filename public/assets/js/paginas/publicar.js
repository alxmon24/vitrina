// Publicar: POST /api/coleccionables (multipart con la imagen) y, si se pidió, POST /api/subastas
import { api } from '../api.js';
import { iniciarPagina } from '../sesion.js';
import { $, crear, alerta, conBotonOcupado } from '../util.js';

await iniciarPagina({ requiere: 'registrado' });

const DOS_MB = 2 * 1024 * 1024;
const TIPOS = ['image/jpeg', 'image/png', 'image/webp'];
const form = $('#formPublicar');
const anioActual = new Date().getFullYear();
$('#pubAnio').max = anioActual;

// Fecha local para los input datetime-local (yyyy-mm-ddThh:mm)
function aLocal(fecha) {
  const f = new Date(fecha.getTime() - fecha.getTimezoneOffset() * 60000);
  return f.toISOString().slice(0, 16);
}
$('#pubFin').value = aLocal(new Date(Date.now() + 3 * 24 * 60 * 60 * 1000));
$('#pubFin').min = aLocal(new Date());

async function cargarCategorias() {
  const categorias = await api('/api/categorias');
  for (const cat of categorias) {
    const opcion = crear('option', '', cat.nombre);
    opcion.value = cat.id;
    $('#pubCategoria').append(opcion);
  }
}

$('#pubDescripcion').addEventListener('input', (e) => {
  $('#contadorDescripcion').textContent = e.target.value.length;
});

// Activar o desactivar los campos de la subasta
$('#pubAbrirSubasta').addEventListener('change', (e) => {
  $('#camposSubasta').disabled = !e.target.checked;
});

// Vista previa y validación de la imagen antes de mandarla
$('#pubImagen').addEventListener('change', (e) => {
  const archivo = e.target.files[0];
  const vista = $('#vistaPrevia');
  let error = '';
  if (archivo && !TIPOS.includes(archivo.type)) error = 'La imagen debe ser JPG, PNG o WebP.';
  else if (archivo && archivo.size > DOS_MB) error = 'La imagen pesa más de 2 MB.';
  e.target.setCustomValidity(error);
  $('#errorImagen').textContent = error;
  if (archivo && !error) {
    vista.src = URL.createObjectURL(archivo);
    vista.classList.remove('d-none');
  } else {
    vista.classList.add('d-none');
  }
});

function validarExtra() {
  const anio = Number($('#pubAnio').value);
  $('#pubAnio').setCustomValidity(anio && anio > anioActual ? 'futuro' : '');
  $('#errorAnio').textContent = anio > anioActual ? 'El año no puede ser mayor al actual.' : 'Año inválido (1800 en adelante).';
  if ($('#pubAbrirSubasta').checked) {
    const inicio = $('#pubInicio').value ? new Date($('#pubInicio').value) : new Date();
    const fin = new Date($('#pubFin').value);
    const malo = !$('#pubFin').value || fin <= new Date() || fin <= inicio;
    $('#pubFin').setCustomValidity(malo ? 'fecha' : '');
  }
}

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  validarExtra();
  form.classList.add('was-validated');
  alerta($('#mensajePublicar'), '');
  if (!form.checkValidity()) {
    alerta($('#mensajePublicar'), 'Revisa los campos marcados en rojo.', 'warning');
    return;
  }

  await conBotonOcupado($('#botonPublicar'), async () => {
    let coleccionable;
    try {
      const datos = new FormData();
      for (const campo of ['nombre', 'categoria', 'condicion', 'anio', 'descripcion']) {
        datos.append(campo, form[campo].value.trim());
      }
      if ($('#pubImagen').files[0]) datos.append('imagen', $('#pubImagen').files[0]);
      coleccionable = await api('/api/coleccionables', { metodo: 'POST', formulario: datos });
    } catch (error) {
      alerta($('#mensajePublicar'), error.message);
      return;
    }

    if (!$('#pubAbrirSubasta').checked) {
      window.location.href = `subasta.html?coleccionable=${coleccionable.id}`;
      return;
    }
    try {
      const subasta = await api('/api/subastas', {
        metodo: 'POST',
        datos: {
          coleccionable: coleccionable.id,
          precio_inicial: Number($('#pubPrecio').value),
          incremento_minimo: Number($('#pubIncremento').value),
          fecha_inicio: $('#pubInicio').value ? new Date($('#pubInicio').value).toISOString() : undefined,
          fecha_fin: new Date($('#pubFin').value).toISOString(),
        },
      });
      window.location.href = `subasta.html?id=${subasta.id}`;
    } catch (error) {
      // El artículo sí se guardó; la subasta se puede abrir después desde el perfil
      alerta($('#mensajePublicar'), `El artículo se publicó, pero la subasta no se pudo crear: ${error.message}. Puedes abrirla desde tu perfil.`, 'warning');
    }
  });
});

try {
  await cargarCategorias();
} catch (error) {
  alerta($('#mensajePublicar'), `No se pudieron cargar las categorías: ${error.message}`);
}
