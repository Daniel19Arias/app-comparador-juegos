/** Demostración animada de cómo canjear un juego gratis. Pantallas ilustradas (no son capturas de las tiendas). */
export interface DemoStep {
  /** Dónde ocurre el paso («Gangazo», «Epic Games»…). */
  where: string;
  title: string;
  /** Campos o datos de la pantalla. */
  lines: string[];
  /** Botón que hay que pulsar; sin él, es la pantalla final. */
  cta?: string;
  caption: string;
}

export interface Demo {
  id: 'epic' | 'prime';
  label: string;
  steps: DemoStep[];
}

export const DEMOS: Demo[] = [
  {
    id: 'epic',
    label: 'Epic Games',
    steps: [
      { where: 'Gangazo', title: 'Gratis hoy', lines: ['Para PC · 0 €'], cta: 'Canjear en Epic Games', caption: 'En Gangazo, pulsa «Canjear en Epic Games»: se abre el juego en su tienda.' },
      { where: 'Epic Games', title: 'Inicia sesión', lines: ['Correo', 'Contraseña'], cta: 'Iniciar sesión', caption: 'Entra con tu cuenta de Epic. Crearla es gratis.' },
      { where: 'Epic Games', title: 'El juego', lines: ['Precio: 0 €'], cta: 'Obtener', caption: 'En la página del juego, pulsa «Obtener».' },
      { where: 'Epic Games', title: 'Tu pedido', lines: ['Total: 0 €'], cta: 'Confirmar pedido', caption: 'Comprueba que el total es 0 € y confirma.' },
      { where: 'Epic Games', title: 'En tu biblioteca', lines: ['Ya es tuyo'], caption: 'Listo: se queda en tu cuenta aunque termine la promoción.' },
    ],
  },
  {
    id: 'prime',
    label: 'Amazon Prime',
    steps: [
      { where: 'Gangazo', title: 'Con Amazon Prime', lines: ['Se canjea en GOG, Epic…'], cta: 'Canjear en Amazon', caption: 'En Gangazo, pulsa «Canjear en Amazon». Necesitas Prime activo.' },
      { where: 'Amazon Luna', title: 'Inicia sesión', lines: ['Correo de Amazon', 'Contraseña'], cta: 'Iniciar sesión', caption: 'Entra con la cuenta que tiene Prime.' },
      { where: 'Amazon Luna', title: 'Incluido con Prime', lines: ['El juego que quieres'], cta: 'Canjear', caption: 'Busca el juego y pulsa el botón para canjearlo.' },
      { where: 'Amazon Luna', title: 'Tu código', lines: ['XXXX-XXXX-XXXX'], cta: 'Copiar código', caption: 'Si Amazon te da un código, cópialo. Otras veces te pide vincular la cuenta de la tienda.' },
      { where: 'La tienda del juego', title: 'Canjear código', lines: ['XXXX-XXXX-XXXX'], cta: 'Canjear', caption: 'Pega el código en la tienda que pone junto al juego (GOG, Epic…).' },
      { where: 'La tienda del juego', title: 'En tu biblioteca', lines: ['Ya es tuyo'], caption: 'Listo: se queda en tu cuenta de esa tienda.' },
    ],
  },
];

export const DEMO_NOTE = 'Pantallas ilustradas: las de cada tienda pueden verse distintas.';
export const DEMO_STEP_MS = 3500;
