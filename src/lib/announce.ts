import { AccessibilityInfo, Platform } from 'react-native';

/** Frase para lectores de pantalla tras buscar. Pura, para poder probarla. */
export function resultsAnnouncement(count: number): string {
  if (count === 0) return 'Sin resultados';
  return count === 1 ? '1 juego encontrado' : `${count} juegos encontrados`;
}

/** Anuncia un cambio que no se ve (VoiceOver/TalkBack). En web no hace nada: allí las regiones `aria-live` ya lo cubren. Nunca lanza. */
export function announce(message: string): void {
  if (Platform.OS === 'web') return;
  try {
    AccessibilityInfo.announceForAccessibility(message);
  } catch {
    /* sin lector de pantalla */
  }
}
