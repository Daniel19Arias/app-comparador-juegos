import { Platform, useWindowDimensions } from 'react-native';
import { APPLE, WEB_APP } from '../theme/tokens';

/** Ancho máximo del contenido. La web, 1200 con sus márgenes; la vista previa del iPhone (`?ios=1`), 880; la «estantería» clásica, 1200. */
export const GRID_MAX_WIDTH = WEB_APP ? 1168 : Platform.OS === 'web' && APPLE ? 880 : 1200;
export const GRID_PADDING = 16;

/** Columnas (2 / 3 / 4), separación (múltiplos de 8) y ancho de celda según el ancho de ventana. */
export function useGrid() {
  const { width } = useWindowDimensions();
  const numColumns = width >= 1024 ? 4 : width >= 640 ? 3 : 2;
  const gap = width >= 1024 ? 24 : 16;
  const inner = Math.min(width, GRID_MAX_WIDTH) - GRID_PADDING * 2;
  const cellWidth = Math.floor((inner - gap * (numColumns - 1)) / numColumns);
  return { width, numColumns, gap, inner, cellWidth };
}
