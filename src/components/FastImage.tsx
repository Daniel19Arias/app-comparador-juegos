import type { ImageProps } from 'expo-image';

/** Web: CoverArt usa el `Image` de react-native; este stub evita meter `expo-image` (~37 KB) en el bundle web. */
export function FastImage(_props: ImageProps) {
  return null;
}
