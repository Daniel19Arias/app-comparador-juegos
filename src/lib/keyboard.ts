import { Platform } from 'react-native';

/**
 * Listas: arrastrar con el dedo cierra el teclado (apps). En la web no: React Native Web quita el foco con CUALQUIER desplazamiento,
 * también los que no hace la persona, y «Buscar mi juego» a veces dejaba el buscador sin activar.
 */
export const DISMISS_ON_DRAG = Platform.OS === 'web' ? 'none' : 'on-drag';
