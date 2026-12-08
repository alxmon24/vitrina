import { body, param, query } from 'express-validator';
import { CONDICIONES } from '../models/coleccionable.model.js';
import { ESTADOS_SUBASTA } from '../models/subasta.model.js';

export const idValido = (nombre = 'id') => param(nombre).isMongoId().withMessage('Identificador inválido');

// ---------- Autenticación ----------
export const reglasRegistro = [
  body('nombre').isString().trim().isLength({ min: 3, max: 80 }).withMessage('El nombre debe tener al menos 3 caracteres'),
  body('correo').isEmail().withMessage('Escribe un correo válido').normalizeEmail({ gmail_remove_dots: false }),
  body('contrasena')
    .isString()
    .matches(/^(?=.*[A-Z])(?=.*\d).{8,72}$/)
    .withMessage('La contraseña no cumple el formato'),
];

export const reglasLogin = [
  body('correo').isEmail().withMessage('Escribe un correo válido').normalizeEmail({ gmail_remove_dots: false }),
  body('contrasena').isString().notEmpty().withMessage('Escribe tu contraseña'),
];

export const reglasPreferencias = [
  body('vista').optional().isIn(['cuadricula', 'lista']).withMessage('La vista debe ser cuadricula o lista'),
  body('por_pagina').optional().isInt({ min: 4, max: 48 }).toInt().withMessage('por_pagina debe estar entre 4 y 48'),
];

// ---------- Catálogo ----------
export const reglasListado = [
  query('q').optional().isString().trim().isLength({ max: 80 }),
  query('categoria').optional({ values: 'falsy' }).isMongoId().withMessage('Categoría inválida'),
  query('min').optional({ values: 'falsy' }).isFloat({ min: 0 }).withMessage('El precio mínimo debe ser un número positivo'),
  query('max').optional({ values: 'falsy' }).isFloat({ min: 0 }).withMessage('El precio máximo debe ser un número positivo'),
  query('max').optional({ values: 'falsy' }).custom((max, { req }) => {
    if (req.query.min && Number(req.query.min) > Number(max)) {
      throw new Error('El precio mínimo no puede ser mayor que el máximo');
    }
    return true;
  }),
  // estado acepta varios separados por coma: ?estado=activa,programada
  query('estado').optional({ values: 'falsy' }).custom((valor) => {
    if (!String(valor).split(',').every((e) => ESTADOS_SUBASTA.includes(e))) {
      throw new Error('Estado de subasta inválido');
    }
    return true;
  }),
  query('condicion').optional({ values: 'falsy' }).isIn(CONDICIONES).withMessage('Condición inválida'),
  query('pagina').optional().isInt({ min: 1 }).withMessage('pagina debe ser un entero mayor que 0'),
  query('limite').optional().isInt({ min: 1, max: 48 }).withMessage('limite debe estar entre 1 y 48'),
];

const anioActual = () => new Date().getFullYear();

function reglasColeccionable(opcional) {
  const campo = (nombre) => (opcional ? body(nombre).optional() : body(nombre));
  return [
    campo('nombre').isString().trim().isLength({ min: 3, max: 120 }).withMessage('El nombre debe tener entre 3 y 120 caracteres'),
    campo('descripcion').isString().trim().isLength({ min: 20, max: 2000 }).withMessage('La descripción debe tener al menos 20 caracteres'),
    campo('condicion').isIn(CONDICIONES).withMessage('Condición inválida'),
    campo('anio').isInt({ min: 1800 }).withMessage('El año debe ser 1800 o posterior')
      .custom((v) => Number(v) <= anioActual()).withMessage('El año no puede ser mayor al actual'),
    campo('categoria').isMongoId().withMessage('Selecciona una categoría'),
  ];
}
export const reglasCrearColeccionable = reglasColeccionable(false);
export const reglasEditarColeccionable = reglasColeccionable(true);

export const reglasCategoria = [
  body('nombre').isString().trim().isLength({ min: 3, max: 60 }).withMessage('El nombre debe tener entre 3 y 60 caracteres'),
  body('descripcion').optional().isString().trim().isLength({ max: 200 }).withMessage('Máximo 200 caracteres'),
  body('icono').optional().matches(/^bi-[a-z0-9-]+$/).withMessage('El ícono debe ser una clase de Bootstrap Icons (bi-...)'),
];

// ---------- Subastas y ofertas ----------
export const reglasCrearSubasta = [
  body('coleccionable').isMongoId().withMessage('Coleccionable inválido'),
  body('precio_inicial').isFloat({ gt: 0 }).toFloat().withMessage('El precio inicial debe ser mayor que 0'),
  body('incremento_minimo').isFloat({ gt: 0 }).toFloat().withMessage('El incremento mínimo debe ser mayor que 0'),
  body('fecha_inicio').optional({ values: 'falsy' }).isISO8601().withMessage('Fecha de inicio inválida'),
  body('fecha_fin').isISO8601().withMessage('Fecha de cierre inválida'),
];

export const reglasEditarSubasta = [
  body('estado').optional().equals('cancelada').withMessage('El único cambio de estado permitido es cancelada'),
  body('precio_inicial').optional().isFloat({ gt: 0 }).toFloat().withMessage('El precio inicial debe ser mayor que 0'),
  body('incremento_minimo').optional().isFloat({ gt: 0 }).toFloat().withMessage('El incremento mínimo debe ser mayor que 0'),
  body('fecha_fin').optional().isISO8601().withMessage('Fecha de cierre inválida'),
];

export const reglasOferta = [
  body('subasta').isMongoId().withMessage('Subasta inválida'),
  body('monto').isFloat({ gt: 0 }).toFloat().withMessage('El monto debe ser un número mayor que 0'),
];

export const reglasPerfil = [
  body('nombre').isString().trim().isLength({ min: 3, max: 80 }).withMessage('El nombre debe tener al menos 3 caracteres'),
];

export const reglasActivo = [
  body('activo').isBoolean().toBoolean().withMessage('activo debe ser true o false'),
];
