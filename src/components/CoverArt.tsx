import { useEffect, useState } from 'react';
import { View, Text, Image, Platform, StyleSheet } from 'react-native';
import { FastImage } from './FastImage';
import { fonts } from '../theme/tokens';
import { findCover } from '../services/coverLookup';

// Colores mate y oscuros: un juego sin portada recibe siempre el mismo, y el título hace de portada.
const SWATCHES = ['#34463A', '#4A3434', '#343A4B', '#4B4132', '#3F334B', '#2F4549'];

export function swatchFor(title: string): string {
  let h = 0;
  for (let i = 0; i < title.length; i++) h = (h * 31 + title.charCodeAt(i)) >>> 0;
  return SWATCHES[h % SWATCHES.length];
}

/**
 * Portada del juego; si falta o falla la imagen, una portada tipográfica con su título.
 * `centered`: el título va en el centro con margen arriba y abajo, para no chocar con las etiquetas que se pintan encima
 * (descuento arriba, precio abajo).
 */
export function CoverArt({ uri, title, size = 'md', label = true, centered = false }: { uri?: string | null; title: string; size?: 'sm' | 'md' | 'lg'; label?: boolean; centered?: boolean }) {
  const [failed, setFailed] = useState(false);
  const [found, setFound] = useState<string | null>(null);
  const [foundFailed, setFoundFailed] = useState(false);
  useEffect(() => setFailed(false), [uri]);
  // Sin imagen (o si falla): se busca la portada por título en Steam.
  const needs = !uri || failed;
  useEffect(() => {
    setFound(null);
    setFoundFailed(false);
    if (!needs) return;
    let alive = true;
    findCover(title).then((u) => { if (alive && u) setFound(u); });
    return () => { alive = false; };
  }, [needs, title]);
  const src = !needs ? uri : foundFailed ? null : found;
  const onError = () => (needs ? setFoundFailed(true) : setFailed(true));
  if (src) {
    const uri = src;
    if (Platform.OS === 'ios') {
      // expo-image: caché en memoria y disco, y aparece con un fundido.
      return <FastImage source={{ uri }} style={s.fill} contentFit="cover" transition={250} cachePolicy="memory-disk" onError={onError} />;
    }
    return <Image alt="" source={{ uri }} style={s.fill} resizeMode="cover" resizeMethod="resize" fadeDuration={0} onError={onError} accessibilityIgnoresInvertColors />;
  }
  // label=false: el título ya está escrito junto a la portada; solo se pone el color.
  if (!label) return <View style={[s.fill, { backgroundColor: swatchFor(title) }]} />;
  // Los títulos largos bajan de tamaño para no cortarse.
  const n = title.length;
  // 'sm' son miniaturas de ~64 px: letra pequeña para que el nombre quepa.
  const fs = size === 'lg' ? 40 : size === 'md' ? (n > 34 ? 16 : n > 20 ? 19 : 22) : 10;
  return (
    <View style={[s.fill, s.block, { backgroundColor: swatchFor(title), padding: size === 'sm' ? 4 : 12 }, centered && s.blockCentered]}>
      <Text numberOfLines={centered ? 3 : size === 'sm' ? 4 : 4} style={{ color: '#F2F2F0', fontFamily: fonts.display, fontSize: fs, lineHeight: Math.round(fs * 1.08), fontWeight: '800' }}>
        {title}
      </Text>
    </View>
  );
}

const s = StyleSheet.create({
  fill: { width: '100%', height: '100%' },
  block: { justifyContent: 'flex-start' },
  blockCentered: { justifyContent: 'center', paddingTop: 34, paddingBottom: 58 },
});
