/** Guía de bienvenida: contenido y reglas puras (la pantalla está en components/OnboardingPager). */

export type TourDemo = 'compare' | 'deals' | 'favorite' | 'news' | 'verdict' | 'import' | 'account' | 'local';

export type TourStep = { key: string; title: string; text: string; demo: TourDemo; colors: [string, string]; symbol: string; glyph: string };

/** Beneficios de iniciar sesión, en el orden en que se enseñan. Todo es cierto con la sincronización actual (`SYNC_KEYS`) y el borrado de cuenta. */
export const ACCOUNT_BENEFITS: string[] = [
  'Tus favoritos, avisos de precio y juegos que ya tienes, en todos tus dispositivos.',
  'Si cambias de móvil o reinstalas la app, no pierdes nada.',
  'Tus ajustes (país, orden y búsquedas recientes) viajan contigo.',
  'Es gratis y sin publicidad: solo guardamos tu correo y esos datos, y puedes borrar la cuenta cuando quieras.',
];

/** Pasos de la guía. Sin cuentas activadas el último explica que todo queda en el dispositivo en vez de ofrecer entrar. */
export function tourSteps(accountsEnabled: boolean, device: string): TourStep[] {
  const steps: TourStep[] = [
    { key: 'compare', title: 'Compara al instante', text: 'Busca un juego y mira su precio en Steam, Epic Games, GOG, Xbox, PlayStation y Nintendo a la vez. Toca una tienda para ver su precio.', demo: 'compare', colors: ['#6C63FF', '#BF5AF2'], symbol: 'magnifyingglass', glyph: '⌕' },
    { key: 'deals', title: 'Ofertas y juegos gratis', text: 'En Inicio ves las mejores ofertas, lo que regala Epic Games y lo que se canjea con Amazon Prime.', demo: 'deals', colors: ['#FF453A', '#FF9F0A'], symbol: 'tag.fill', glyph: '%' },
    { key: 'favorite', title: 'Guarda y te avisamos', text: 'Marca un favorito y pon un aviso de precio. Pruébalo aquí: toca el marcador y elige un aviso.', demo: 'favorite', colors: ['#FFD60A', '#FF9F0A'], symbol: 'bell.badge.fill', glyph: '🔔' },
    { key: 'verdict', title: '¿Merece la pena?', text: 'En la ficha de cada juego que seguimos ves su historial, su mínimo registrado y un veredicto para decidir si comprarlo ya o esperar.', demo: 'verdict', colors: ['#30D158', '#0A9B8A'], symbol: 'chart.line.downtrend.xyaxis', glyph: '↘' },
    { key: 'news', title: 'Novedades y rebajas', text: 'Próximos lanzamientos con cuenta atrás y las grandes rebajas de Steam, para no perderte nada.', demo: 'news', colors: ['#BF5AF2', '#5E5CE6'], symbol: 'sparkles', glyph: '✦' },
    { key: 'import', title: 'Trae lo que ya tienes', text: 'Importa tu lista de deseos y tu biblioteca de Steam, Epic Games o GOG. Elige una:', demo: 'import', colors: ['#64D2FF', '#6C63FF'], symbol: 'square.and.arrow.down.fill', glyph: '⇩' },
  ];
  if (accountsEnabled) {
    steps.push({ key: 'account', title: '¿Quieres iniciar sesión?', text: 'Es opcional: la app funciona igual sin cuenta. Pero estas son las ventajas de tenerla:', demo: 'account', colors: ['#6C63FF', '#30D158'], symbol: 'person.crop.circle.fill', glyph: '☺' });
  } else {
    steps.push({ key: 'local', title: 'Sin cuenta y sin publicidad', text: `Tus favoritos, avisos y ajustes se quedan en tu ${device}. No hace falta registrarse.`, demo: 'local', colors: ['#30D158', '#0A9B8A'], symbol: 'lock.shield.fill', glyph: '✓' });
  }
  return steps;
}

/** Aviso del demo de favoritos según lo que el usuario ha tocado. */
export function favoriteDemoMessage(saved: boolean, alert: string | null): string {
  if (!saved) return 'Toca el marcador para guardarlo en tus favoritos.';
  if (!alert) return 'Guardado. Ahora elige cuándo quieres que te avisemos.';
  return `Listo: te avisaremos ${alert}, al abrir la app.`;
}
