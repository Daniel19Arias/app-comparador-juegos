import { Platform } from 'react-native';
import { LaunchIntroVideo } from './LaunchIntroVideo';

/**
 * Animación del logotipo al arrancar la app de iPhone (vídeo). En la web no hay: tapaba contenido ya listo en cada carga (entre 0,9
 * y 1,9 s medidos): `LaunchIntro.tsx`. Android tampoco la lleva.
 */
export function LaunchIntro() {
  return Platform.OS === 'ios' ? <LaunchIntroVideo /> : null;
}
