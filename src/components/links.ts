import { Linking, Platform, type GestureResponderEvent } from 'react-native';
import { useRouter } from 'expo-router';

/** ¿El navegador debe encargarse del clic? (Ctrl/Cmd/Mayús + clic: abrir en otra pestaña o ventana). */
function browserHandles(e: GestureResponderEvent | undefined): boolean {
  if (Platform.OS !== 'web') return false;
  const c = e as unknown as { metaKey?: boolean; ctrlKey?: boolean; shiftKey?: boolean; button?: number } | undefined;
  return !!c && (!!c.metaKey || !!c.ctrlKey || !!c.shiftKey || (c.button ?? 0) !== 0);
}

/**
 * Propiedades de un enlace interno para cualquier `Pressable`. En web pinta un <a href>: se puede abrir en otra pestaña, copiar la
 * dirección y seguirlo los buscadores; el clic normal navega sin recargar. En nativo solo navega. `before`: lo que haya que hacer antes.
 */
export function useAppLink(): (href: string, before?: () => void) => { accessibilityRole: 'link'; onPress: (e: GestureResponderEvent) => void } {
  const router = useRouter();
  return (href, before) => ({
    accessibilityRole: 'link',
    onPress: (e) => {
      if (browserHandles(e)) return;
      if (Platform.OS === 'web') e?.preventDefault?.();
      before?.();
      router.push(href as never);
    },
    ...(Platform.OS === 'web' ? { href } : {}),
  });
}

/**
 * Enlace a una tienda u otra web (pestaña nueva). Sale por `Linking.openURL`, que es donde se cuentan los clics de salida.
 * `sponsored`: enlace de afiliado, marcado como piden los buscadores.
 */
export function externalLink(url: string, sponsored = false, before?: () => void): { accessibilityRole: 'link'; onPress: (e?: GestureResponderEvent) => void } {
  return {
    accessibilityRole: 'link',
    onPress: (e) => {
      if (browserHandles(e)) return;
      if (Platform.OS === 'web') e?.preventDefault?.();
      before?.();
      void Linking.openURL(url);
    },
    ...(Platform.OS === 'web' ? { href: url, hrefAttrs: { target: 'blank', rel: sponsored ? 'sponsored noopener' : 'noopener' } } : {}),
  };
}

/** Dirección de la ficha de un juego. */
export const gameHref = (key: string): string => `/juego/${encodeURIComponent(key)}`;
