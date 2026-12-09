import { useEffect, useState } from 'react';
import { View, Text, Image, Platform, StyleSheet } from 'react-native';
import { Image as FastImage } from 'expo-image';
import { fonts } from '../theme/tokens';

// Colores mate y oscuros: un juego sin portada recibe siempre el mismo, y el título hace de portada.
const SWATCHES = ['#34463A', '#4A3434', '#343A4B', '#4B4132', '#3F334B', '#2F4549'];

export function swatchFor(title: string): string {
  let h = 0;
  for (let i = 0; i < title.length; i++) h = (h * 31 + title.charCodeAt(i)) >>> 0;
  return SWATCHES[h % SWATCHES.length];
}

/** Portada del juego; si falta o falla la imagen, una portada tipográfica con su título. */
export function CoverArt({ uri, title, size = 'md', label = true }: { uri?: string | null; title: string; size?: 'sm' | 'md' | 'lg'; label?: boolean }) {
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [uri]);
  if (uri && !failed) {
    if (Platform.OS === 'ios') {
      // expo-image: caché en memoria y disco, y aparece con un fundido.
      return <FastImage source={{ uri }} style={s.fill} contentFit="cover" transition={250} cachePolicy="memory-disk" onError={() => setFailed(true)} />;
    }
    return <Image source={{ uri }} style={s.fill} resizeMode="cover" onError={() => setFailed(true)} accessibilityIgnoresInvertColors />;
  }
  // label=false: el título ya está escrito junto a la portada; solo se pone el color.
  if (!label) return <View style={[s.fill, { backgroundColor: swatchFor(title) }]} />;
  // Los títulos largos bajan de tamaño para no cortarse.
  const n = title.length;
  const fs = size === 'lg' ? 40 : size === 'md' ? (n > 34 ? 16 : n > 20 ? 19 : 22) : 15;
  return (
    <View style={[s.fill, s.block, { backgroundColor: swatchFor(title), padding: size === 'sm' ? 6 : 12 }]}>
      <Text numberOfLines={size === 'sm' ? 3 : 4} style={{ color: '#F2F2F0', fontFamily: fonts.display, fontSize: fs, lineHeight: Math.round(fs * 1.08), fontWeight: '800' }}>
        {title}
      </Text>
    </View>
  );
}

const s = StyleSheet.create({
  fill: { width: '100%', height: '100%' },
  block: { justifyContent: 'flex-start' },
});
