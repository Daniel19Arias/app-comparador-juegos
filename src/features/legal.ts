/** Correo de contacto que se muestra en el aviso legal. null = no se muestra la línea. */
export const CONTACT_EMAIL: string | null = 'danielsetita29@gmail.com';

import { ACCOUNTS_ENABLED, FEEDBACK_ENABLED } from './accountsConfig';

export interface LegalSection { title: string; body: string[] }

/** Las cuatro frases de arriba: tienen que ser ciertas respecto a los apartados de debajo. */
const SUMMARY: LegalSection = {
  title: 'En resumen',
  body: [
    'No mostramos publicidad ni usamos cookies de seguimiento.',
    ACCOUNTS_ENABLED
      ? 'Tus favoritos y avisos se guardan en tu dispositivo; si creas una cuenta, que es opcional, también en nuestro servidor, y puedes borrarla cuando quieras.'
      : 'No hay cuentas: tus favoritos y avisos se guardan solo en tu dispositivo.',
    'Medimos el uso de forma anónima: cuántas visitas hay y cuántas veces se usa cada función, sin saber quién eres.',
    'Solo hay un enlace de afiliado, el de Instant Gaming: si compras allí, puede darnos una comisión sin coste para ti.',
  ],
};

const RAW_SECTIONS: LegalSection[] = [
  {
    title: 'Qué es este sitio',
    body: [
      'Gangazo es un comparador independiente de precios de videojuegos. No está afiliado a Steam, Epic Games, GOG, Xbox, PlayStation, Nintendo ni a ninguna otra tienda oficial: sus nombres y marcas pertenecen a sus propietarios. Los precios que comparamos son de tiendas oficiales de las plataformas. El único enlace a una tienda de reventa de claves es el acceso directo a Instant Gaming de la ficha de cada juego, sin precios.',
      'Los precios son orientativos y pueden haber cambiado desde que se consultaron. La compra se hace siempre en la tienda, y es el precio que allí aparezca el que vale. No garantizamos que la información esté completa ni al día.',
    ],
  },
  {
    title: 'Enlaces de afiliado',
    body: [
      'El enlace «Buscar en Instant Gaming» es un enlace de afiliado: si compras allí, Instant Gaming puede darnos una comisión sin coste adicional para ti. Eso no cambia los precios que mostramos ni su orden. Instant Gaming es una tienda de reventa de claves: revisa sus condiciones antes de comprar.',
    ],
  },
  {
    title: 'Qué datos se guardan',
    body: [
      'No hay cuentas, ni publicidad, ni cookies de seguimiento. La web cuenta las visitas de forma anónima y agregada (Vercel Web Analytics: sin cookies ni identificadores personales); la app del móvil envía una sola señal al día con un identificador aleatorio, el sistema y la versión, solo para saber cuántas personas la usan; la web y la app cuentan, sin ningún identificador, cuántas veces se usa cada función (abrir una pantalla, buscar, guardar un favorito o un aviso, compartir, abrir una tienda o descargar la app): son contadores, nunca qué buscas ni qué juegos miras, y la web respeta la opción «No rastrear» del navegador; si la app falla, envía el mensaje del error (recortado, sin identificador ni datos personales), el sistema y la versión para poder arreglarlo.',
      'Tus favoritos, avisos de precio, país, orden de la lista, juegos que ya tienes y búsquedas recientes se guardan solo en tu dispositivo (almacenamiento local del navegador o de la app). No salen de él. Puedes borrarlos limpiando los datos del sitio en tu navegador.',
      'Si importas tu biblioteca de Steam, la clave de API que escribes se usa una sola vez para esa petición y no se guarda.',
      'Si pulsas «Seguir el precio» en un juego, o marcas «Seguir también su precio» al importar tu lista de deseos, el título de cada juego se guarda en nuestra base de datos (sin ningún dato tuyo) para empezar a registrar su historial de precios.',
      'Si activas los avisos de juegos gratis, tu navegador nos da una dirección de envío anónima (sin nombre ni correo) que guardamos solo para mandarte esos avisos. Puedes quitarla en cualquier momento desde Ajustes.',
    ],
  },
  {
    title: 'Servicios de terceros',
    body: [
      'Al buscar un juego, tu búsqueda pasa por un servidor intermedio (Supabase) que la reenvía a Steam, Epic Games, GOG, Xbox, PlayStation y Nintendo para obtener los precios. En la app del móvil, si ese servidor no recibe respuesta de una tienda, tu teléfono se la pide directamente a ella. Esas tiendas, y los servicios de alojamiento (Vercel y Supabase), pueden registrar de forma técnica datos de la conexión, como la dirección IP y la fecha, por seguridad y funcionamiento. Se rigen por sus propias políticas de privacidad.',
      'Las portadas de los juegos se cargan desde las redes de imágenes de cada tienda.',
    ],
  },
  {
    title: 'Contenido y propiedad',
    body: [
      'Los nombres, imágenes y portadas de los juegos son propiedad de sus respectivos autores y tiendas, y se muestran solo para identificar cada juego. Si eres titular de algún derecho y quieres que retiremos algo, escríbenos.',
    ],
  },
];

/** Texto de privacidad cuando las cuentas están activas: sustituye «No hay cuentas…» y añade la sección de la cuenta. */
function withAccounts(sections: LegalSection[]): LegalSection[] {
  return sections.flatMap((sec) => {
    if (sec.title !== 'Qué datos se guardan') return [sec];
    const body = sec.body.map((p) => (p.startsWith('No hay cuentas') ? 'No hay publicidad ni cookies de seguimiento. La web cuenta las visitas de forma anónima y agregada (Vercel Web Analytics: sin cookies ni identificadores personales); la app del móvil envía una sola señal al día con un identificador aleatorio, el sistema y la versión, solo para saber cuántas personas la usan; la web y la app cuentan, sin ningún identificador, cuántas veces se usa cada función (abrir una pantalla, buscar, guardar un favorito o un aviso, compartir, abrir una tienda o descargar la app): son contadores, nunca qué buscas ni qué juegos miras, y la web respeta la opción «No rastrear» del navegador; si la app falla, envía el mensaje del error (recortado, sin identificador ni datos personales), el sistema y la versión para poder arreglarlo. Las cuentas son opcionales: la app funciona igual sin ellas.' : p.startsWith('Tus favoritos, avisos') ? 'Sin cuenta, tus favoritos, avisos de precio, país, orden de la lista, juegos que ya tienes y búsquedas recientes se guardan solo en tu dispositivo (almacenamiento local del navegador o de la app). Puedes borrarlos limpiando los datos del sitio en tu navegador.' : p));
    return [
      { ...sec, body },
      {
        title: 'Cuenta (opcional)',
        body: [
          'Si creas una cuenta (con correo y contraseña o con Google) guardamos tu correo y tu identificador de usuario para que puedas entrar. Las contraseñas se almacenan cifradas (no podemos verlas). Si entras con Google, recibimos de Google tu correo y nada más.',
          'Con la cuenta iniciada se sincronizan tus favoritos, avisos de precio, juegos que ya tienes, búsquedas recientes y ajustes (país, orden de las listas y apariencia): se guardan en nuestra base de datos (Supabase) asociados a tu cuenta, solo para mostrártelos en tus dispositivos. No los usamos para otra cosa ni los compartimos.',
          'Puedes cerrar sesión cuando quieras (tus datos siguen en el dispositivo) y borrar tu cuenta desde Cuenta > «Borrar mi cuenta»: se eliminan tu correo y todos los datos sincronizados del servidor.',
        ],
      },
    ];
  });
}

/** Con los comentarios activos, la sección de datos explica qué se guarda al enviar uno. */
function withFeedback(sections: LegalSection[]): LegalSection[] {
  return sections.map((sec) => (sec.title === 'Qué datos se guardan'
    ? { ...sec, body: [...sec.body, 'Si nos envías un comentario, error o mejora desde la app, guardamos el texto, su tipo, la versión de la app y tu sistema (Android, iPhone o web), y el correo solo si lo escribes para que podamos responderte. Lo usamos únicamente para mejorar la app.'] }
    : sec));
}

const BASE_SECTIONS: LegalSection[] = FEEDBACK_ENABLED ? withFeedback(RAW_SECTIONS) : RAW_SECTIONS;

export const LEGAL_SECTIONS: LegalSection[] = [SUMMARY, ...(ACCOUNTS_ENABLED ? withAccounts(BASE_SECTIONS) : BASE_SECTIONS)];
