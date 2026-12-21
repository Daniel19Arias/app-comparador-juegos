/** Texto de «Juegos gratis y cómo canjearlos» (`/gratis`). Solo pasos generales y estables: no prometer calendarios ni catálogos. */
export const REDEEM_SECTIONS: { title: string; body: string[] }[] = [
  {
    title: 'Juegos gratis de Epic Games Store',
    body: [
      'Epic regala juegos cada semana (en Navidad, uno al día). Para quedártelo: abre el juego desde Gangazo, inicia sesión en Epic con tu cuenta gratuita, pulsa «Obtener» y confirma el pedido de 0 €.',
      'Una vez reclamado es tuyo y se queda en tu biblioteca aunque la promoción termine; lo único con fecha límite es reclamarlo. Epic puede pedirte activar la verificación en dos pasos antes de dejarte reclamar.',
    ],
  },
  {
    title: 'Juegos con Amazon Prime',
    body: [
      'Los miembros de Amazon Prime pueden canjear juegos de PC que se quedan para siempre. Hace falta tener Prime activo: si no lo tienes, estos juegos no son gratis para ti.',
      'Entra en Prime Gaming con tu cuenta de Amazon, pulsa en el juego y sigue los pasos. Según el juego te pedirá vincular tu cuenta de Epic o de GOG, o te dará un código para canjearlo allí. Hazlo antes de la fecha límite.',
    ],
  },
  {
    title: 'Gratis no es lo mismo que «free to play»',
    body: [
      'Aquí solo listamos juegos que normalmente cuestan dinero y regalan por tiempo limitado. Los «free to play» (gratis siempre, con compras dentro) no entran.',
    ],
  },
  {
    title: 'Antes de pulsar «Obtener»',
    body: [
      'Comprueba que el precio final sea 0 €, que lo abres desde la tienda oficial y que el juego es el que quieres: algunas ediciones o DLC con nombre parecido no son gratis.',
      'Los juegos de la lista cambian a menudo. Gangazo los revisa cada día, pero la fecha que cuenta es la que muestra la propia tienda.',
    ],
  },
];
