import { Image, Platform, StyleSheet } from 'react-native';
import { FastImage } from './FastImage';
import type { CoverSize } from '../lib/imageSize';

/** iPhone y Android: la imagen tal cual (en web, `CoverImage.tsx` pide el tamaño justo y no recorta las verticales). */
export function CoverImage({ uri, onLoad, onError }: { uri: string; size: CoverSize; eager?: boolean; onLoad: () => void; onError: () => void }) {
  if (Platform.OS === 'ios') {
    // expo-image: caché en memoria y disco, y aparece con un fundido.
    return <FastImage source={{ uri }} style={s.fill} contentFit="cover" transition={250} cachePolicy="memory-disk" onLoad={onLoad} onError={onError} />;
  }
  return <Image alt="" source={{ uri }} style={s.fill} resizeMode="cover" resizeMethod="resize" fadeDuration={0} onLoad={onLoad} onError={onError} accessibilityIgnoresInvertColors />;
}

const s = StyleSheet.create({ fill: { width: '100%', height: '100%' } });
