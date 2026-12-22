export interface RedeemSection {
  title: string;
  body: string[];
  /** Pasos en orden: se pintan numerados, detrás de `body`. */
  steps?: string[];
  /** Aclaración que cierra el apartado. */
  note?: string;
}

/** Texto de «Juegos gratis y cómo canjearlos» (`/gratis`). Solo pasos generales y estables: no prometer calendarios ni catálogos. */
export const REDEEM_SECTIONS: RedeemSection[] = [
  {
    title: 'Juegos gratis de Epic Games',
    body: ['Epic Games regala juegos cada semana. Lo único con fecha límite es reclamarlos: después se quedan en tu biblioteca aunque termine la promoción.'],
    steps: [
      'Pulsa «Canjear en Epic Games»: se abre el juego en su tienda.',
      'Inicia sesión con tu cuenta de Epic. Es gratuita.',
      'Pulsa «Obtener» y confirma el pedido de 0\u00A0€.',
    ],
    note: 'Puede que Epic Games te pida antes activar la verificación en dos pasos.',
  },
  {
    title: 'Juegos con Amazon Prime',
    body: ['Hace falta Amazon Prime activo: si no lo tienes, estos juegos no son gratis para ti.'],
    steps: [
      'Entra en Luna, el servicio de juegos de Amazon, con tu cuenta de Amazon Prime.',
      'Elige el juego y sigue los pasos para canjearlo.',
      'El juego se queda en la tienda que ves junto a su nombre, como Epic Games o GOG. Amazon te pedirá vincular esa cuenta o te dará un código para canjearlo allí.',
    ],
    note: 'Cada juego se puede canjear durante un tiempo limitado. No siempre sabemos hasta cuándo: mira la fecha en Luna.',
  },
  {
    title: 'Gratis no es lo mismo que «free to play»',
    body: ['Aquí solo salen juegos que una tienda regala durante un tiempo. Los «free to play» son gratis siempre, con compras dentro, y no están en esta lista.'],
  },
  {
    title: 'Antes de pulsar «Obtener»',
    body: [
      'Comprueba que el precio final es 0\u00A0€, que estás en la tienda oficial y que es el juego que quieres: algunas ediciones o DLC con nombre parecido no son gratis.',
      'Miramos los regalos de Epic Games varias veces al día. La lista de Amazon Prime la actualizamos a mano y puede tardar unos días en cambiar. La fecha que vale es la que enseña la propia tienda.',
    ],
  },
];
