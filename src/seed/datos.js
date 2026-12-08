// Información precargada (seed). Contraseña de todos los usuarios de prueba: Vitrina2026
export const CONTRASENA_PRUEBA = 'Vitrina2026';

export const usuarios = [
  { clave: 'admin', nombre: 'Administración Vitrina', correo: 'admin@vitrina.mx', rol: 'administrador' },
  { clave: 'luis', nombre: 'Luis Mendoza', correo: 'luis@vitrina.mx', rol: 'registrado' },
  { clave: 'sofia', nombre: 'Sofía Ramírez', correo: 'sofia@vitrina.mx', rol: 'registrado' },
  { clave: 'diego', nombre: 'Diego Torres', correo: 'diego@vitrina.mx', rol: 'registrado' },
];

export const categorias = [
  { clave: 'cartas', nombre: 'Cartas coleccionables', descripcion: 'Cartas deportivas, de juego y de lotería', icono: 'bi-suit-spade' },
  { clave: 'figuras', nombre: 'Figuras y estatuas', descripcion: 'Figuras de porcelana, resina y vinil', icono: 'bi-person-standing' },
  { clave: 'videojuegos', nombre: 'Videojuegos retro', descripcion: 'Cartuchos y juegos de los 80 y 90', icono: 'bi-joystick' },
  { clave: 'consolas', nombre: 'Consolas', descripcion: 'Consolas de mesa y portátiles', icono: 'bi-controller' },
  { clave: 'musica', nombre: 'Vinilos y música', descripcion: 'Discos, cassettes y reproductores', icono: 'bi-vinyl' },
  { clave: 'comics', nombre: 'Cómics y manga', descripcion: 'Números sueltos, tomos y colecciones', icono: 'bi-book' },
  { clave: 'deportes', nombre: 'Memorabilia deportiva', descripcion: 'Balones, guantes, jerseys y autógrafos', icono: 'bi-trophy' },
  { clave: 'juguetes', nombre: 'Juguetes vintage', descripcion: 'Juguetes de hojalata, mascotas virtuales y más', icono: 'bi-robot' },
];

// imagen: archivo dentro de public/assets/img/col/
export const coleccionables = [
  // Cartas
  { categoria: 'cartas', vendedor: 'luis', nombre: 'Tarjeta Old Judge 1888', anio: 1888, condicion: 'Para restaurar', imagen: 'tarjeta.jpg',
    descripcion: 'Tarjeta de béisbol de cigarros Old Judge. Esquinas redondeadas por el uso y foto en sepia todavía legible.' },
  { categoria: 'cartas', vendedor: 'sofia', nombre: 'Tarjeta T206 de béisbol', anio: 1910, condicion: 'Usado', imagen: 't206.jpg',
    descripcion: 'Tarjeta litografiada de la serie T206 (1909-1911). Colores vivos, borde blanco con manchas leves de época.' },
  { categoria: 'cartas', vendedor: 'diego', nombre: 'Lotería mexicana tradicional', anio: 1960, condicion: 'Usado', imagen: 'loteria.jpg',
    descripcion: 'Lotería tradicional con tablas de cartón ilustradas. Incluye las 54 cartas, 10 tablas y frijoles para marcar.' },
  // Figuras
  { categoria: 'figuras', vendedor: 'sofia', nombre: 'Figura estilo Hummel', anio: 1965, condicion: 'Usado', imagen: 'porcelana.jpg',
    descripcion: 'Figura de un niño con paraguas y canasta, pintada a mano. Base firme; la pintura tiene desgaste leve por exhibición.' },
  { categoria: 'figuras', vendedor: 'luis', nombre: 'Jarra Toby de porcelana', anio: 1950, condicion: 'Usado', imagen: 'toby.jpg',
    descripcion: 'Jarra decorativa con forma de rostro sonriente, porcelana blanca sin esmaltar. Sin grietas ni despostilladuras.' },
  { categoria: 'figuras', vendedor: 'diego', nombre: 'Muñecas matrioska de madera', anio: 1985, condicion: 'Como nuevo', imagen: 'matrioska.jpg',
    descripcion: 'Juego de cinco muñecas de madera pintadas a mano que encajan una dentro de otra. Barniz original.' },
  // Videojuegos retro
  { categoria: 'videojuegos', vendedor: 'diego', nombre: 'Atari 2600 con cartuchos', anio: 1980, condicion: 'Usado', imagen: 'atari.jpg',
    descripcion: 'Consola Atari 2600 "Woody" con dos controles de palanca y cartuchos de juegos clásicos. Probada y funcionando.' },
  { categoria: 'videojuegos', vendedor: 'luis', nombre: 'Cartuchos de NES (lote de 5)', anio: 1988, condicion: 'Usado', imagen: 'cartuchos.jpg',
    descripcion: 'Lote de cinco cartuchos de Nintendo Entertainment System con etiquetas completas. Contactos limpios.' },
  { categoria: 'videojuegos', vendedor: 'sofia', nombre: 'Cartucho de Game Boy', anio: 1990, condicion: 'Como nuevo', imagen: 'cartucho-gb.jpg',
    descripcion: 'Cartucho original de Game Boy con etiqueta en excelente estado. Guarda partidas sin problema.' },
  // Consolas
  { categoria: 'consolas', vendedor: 'luis', nombre: 'Nintendo Entertainment System', anio: 1985, condicion: 'Usado', imagen: 'nes.jpg',
    descripcion: 'NES gris con control original y cables. El conector de 72 pines fue cambiado y lee cartuchos a la primera.' },
  { categoria: 'consolas', vendedor: 'diego', nombre: 'Nintendo 64', anio: 1996, condicion: 'Como nuevo', imagen: 'n64.jpg',
    descripcion: 'Nintendo 64 con control gris y Jumper Pak. Plástico sin amarillear, se conservó en su caja.' },
  { categoria: 'consolas', vendedor: 'sofia', nombre: 'Sega Mega Drive', anio: 1990, condicion: 'Usado', imagen: 'megadrive.jpg',
    descripcion: 'Mega Drive modelo 1 con control de tres botones. Funciona con cartuchos americanos y japoneses.' },
  { categoria: 'consolas', vendedor: 'luis', nombre: 'Game Boy original', anio: 1989, condicion: 'Usado', imagen: 'gameboy.jpg',
    descripcion: 'Game Boy DMG-01 con pantalla sin líneas muertas. Tapa de pilas original y bocina funcionando.' },
  // Música
  { categoria: 'musica', vendedor: 'sofia', nombre: 'Disco de vinilo LP 33 rpm', anio: 1975, condicion: 'Como nuevo', imagen: 'vinilo.jpg',
    descripcion: 'Disco de vinilo de 12 pulgadas en su funda original. Sin rayones que se escuchen al reproducirlo.' },
  { categoria: 'musica', vendedor: 'diego', nombre: 'Walkman Sony', anio: 1984, condicion: 'Para restaurar', imagen: 'walkman.jpg',
    descripcion: 'Reproductor de cassette portátil Sony. Necesita banda nueva; carcasa completa y sin grietas.' },
  { categoria: 'musica', vendedor: 'luis', nombre: 'Cassettes de música (lote de 10)', anio: 1987, condicion: 'Usado', imagen: 'cassettes.jpg',
    descripcion: 'Diez cassettes originales de los 80 con sus cajas e insertos. Cinta sin estirar, se probaron todos.' },
  // Cómics
  { categoria: 'comics', vendedor: 'diego', nombre: 'Lote de cómics de los 70', anio: 1975, condicion: 'Usado', imagen: 'comics.jpg',
    descripcion: 'Lote de cómics de superhéroes de los años 70, guardados en bolsa. Algunas portadas con pliegues.' },
  { categoria: 'comics', vendedor: 'sofia', nombre: 'Colección de manga (tomos 1 a 12)', anio: 2005, condicion: 'Como nuevo', imagen: 'manga.jpg',
    descripcion: 'Doce tomos consecutivos de manga en español, leídos una sola vez. Lomos sin marcas.' },
  { categoria: 'comics', vendedor: 'luis', nombre: 'Colección de revistas de cómic (26 números)', anio: 2012, condicion: 'Como nuevo', imagen: 'historieta.jpg',
    descripcion: 'Antología de cómic de autor, números 1 al 26 seguidos. Se guardaron en librero, sin dobleces en los lomos.' },
  // Deportes
  { categoria: 'deportes', vendedor: 'luis', nombre: 'Balón de futbol de cuero', anio: 1970, condicion: 'Usado', imagen: 'pelota.jpg',
    descripcion: 'Balón de cuero cosido a mano, estilo de los mundiales de los 70. Mantiene el aire y la forma.' },
  { categoria: 'deportes', vendedor: 'diego', nombre: 'Guante de béisbol vintage', anio: 1955, condicion: 'Usado', imagen: 'guante.jpg',
    descripcion: 'Guante de piel con costuras originales y piel suave. Ideal para exhibición en vitrina.' },
  { categoria: 'deportes', vendedor: 'sofia', nombre: 'Pelota de béisbol firmada', anio: 1998, condicion: 'Como nuevo', imagen: 'beisbol.jpg',
    descripcion: 'Pelota oficial de liga con firma en tinta azul. Se entrega en cubo de acrílico protector.' },
  // Juguetes
  { categoria: 'juguetes', vendedor: 'sofia', nombre: 'Robot de hojalata', anio: 1960, condicion: 'Usado', imagen: 'robot.jpg',
    descripcion: 'Robot de hojalata con mecanismo de cuerda que todavía camina. Pintura con raspones leves.' },
  { categoria: 'juguetes', vendedor: 'diego', nombre: 'Tamagotchi original', anio: 1997, condicion: 'Como nuevo', imagen: 'tamagotchi.jpg',
    descripcion: 'Mascota virtual de primera generación con cadena. Pantalla completa y botones firmes.' },
  { categoria: 'juguetes', vendedor: 'luis', nombre: 'Cubo de Rubik clásico', anio: 1982, condicion: 'Usado', imagen: 'rubik.jpg',
    descripcion: 'Cubo de Rubik de la primera época con calcomanías originales. Gira suave, sin piezas flojas.' },
];

// Subastas: índice del coleccionable en la lista de arriba.
// Las fechas se calculan al cargar los datos (horas relativas al momento del seed).
// pujas: montos en orden; se reparten entre usuarios que no son el vendedor.
export const subastas = [
  // activas (9)
  { item: 10, estado: 'activa', inicio: -48, fin: 3, precio: 1800, incremento: 100, pujas: [1900, 2050, 2200, 2400] },
  { item: 9, estado: 'activa', inicio: -72, fin: 26, precio: 1200, incremento: 50, pujas: [1250, 1350, 1450] },
  { item: 0, estado: 'activa', inicio: -24, fin: 50, precio: 3500, incremento: 250, pujas: [3750, 4000, 4500, 5000] },
  { item: 6, estado: 'activa', inicio: -30, fin: 98, precio: 900, incremento: 50, pujas: [950, 1000] },
  { item: 13, estado: 'activa', inicio: -12, fin: 146, precio: 350, incremento: 25, pujas: [375, 400, 450] },
  { item: 22, estado: 'activa', inicio: -6, fin: 218, precio: 600, incremento: 50, pujas: [650] },
  { item: 16, estado: 'activa', inicio: -20, fin: 290, precio: 450, incremento: 25, pujas: [475, 500, 550] },
  { item: 19, estado: 'activa', inicio: -10, fin: 380, precio: 700, incremento: 50, pujas: [] },
  { item: 23, estado: 'activa', inicio: -4, fin: 500, precio: 250, incremento: 20, pujas: [270, 290] },
  // programadas (3)
  { item: 11, estado: 'programada', inicio: 48, fin: 240, precio: 1500, incremento: 100, pujas: [] },
  { item: 3, estado: 'programada', inicio: 120, fin: 336, precio: 800, incremento: 50, pujas: [] },
  { item: 20, estado: 'programada', inicio: 192, fin: 480, precio: 500, incremento: 50, pujas: [] },
  // finalizadas (3) con ganador
  { item: 12, estado: 'finalizada', inicio: -240, fin: -24, precio: 600, incremento: 50, pujas: [650, 700, 800, 850, 950] },
  { item: 1, estado: 'finalizada', inicio: -300, fin: -72, precio: 2000, incremento: 200, pujas: [2200, 2500, 2800] },
  { item: 14, estado: 'finalizada', inicio: -200, fin: -144, precio: 300, incremento: 25, pujas: [325, 350, 400, 425] },
  // cancelada (1)
  { item: 17, estado: 'cancelada', inicio: -96, fin: 96, precio: 900, incremento: 50, pujas: [] },
];
