import { useEffect, useState } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { CoverImage } from './CoverImage';
import { fonts } from '../theme/tokens';
import { isGreyCover, type CoverSize } from '../lib/imageSize';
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
export function CoverArt({ uri, title, size = 'md', label = true, centered = false, eager = false }: { uri?: string | null; title: string; size?: CoverSize; label?: boolean; centered?: boolean; /** Primera portada visible de la pantalla (web): se carga con prioridad. */ eager?: boolean }) {
  const [failed, setFailed] = useState(false);
  const [found, setFound] = useState<string | null>(null);
  const [foundFailed, setFoundFailed] = useState(false);
  useEffect(() => setFailed(false), [uri]);
  // Sin imagen (o si falla): se busca la portada por título en Steam.
  const needs = !uri || failed || isGreyCover(uri);
  useEffect(() => {
    setFound(null);
    setFoundFailed(false);
    if (!needs) return;
    let alive = true;
    findCover(title).then((u) => { if (alive && u) setFound(u); });
    return () => { alive = false; };
  }, [needs, title]);
  const [loaded, setLoaded] = useState<string | null>(null);
  const src = !needs ? uri : foundFailed ? null : found;
  const onError = () => (needs ? setFoundFailed(true) : setFailed(true));
  // Los títulos largos bajan de tamaño para no cortarse.
  const n = title.length;
  // 'sm' son miniaturas de ~64 px: letra pequeña para que el nombre quepa.
  const fs = size === 'lg' ? 40 : size === 'md' ? (n > 44 ? 14 : n > 34 ? 16 : n > 20 ? 19 : 22) : 10;
  // label=false: el título ya está escrito junto a la portada; solo se pone el color.
  const typographic = !label ? <View style={[s.fill, { backgroundColor: swatchFor(title) }]} /> : (
    <View style={[s.fill, s.block, { backgroundColor: swatchFor(title), padding: size === 'sm' ? 4 : 12 }, centered && s.blockCentered]}>
      <Text numberOfLines={centered ? 3 : size === 'sm' ? 4 : 4} style={{ color: '#F2F2F0', fontFamily: fonts.display, fontSize: fs, lineHeight: Math.round(fs * 1.08), fontWeight: '800' }}>
        {title}
      </Text>
    </View>
  );
  if (!src) return typographic;
  // Mientras llega la imagen se ve la portada con el nombre, nunca un hueco gris.
  return (
    <View style={s.fill}>
      {loaded !== src && <View style={s.under} aria-hidden importantForAccessibility="no-hide-descendants">{typographic}</View>}
      <CoverImage key={src} uri={src} size={size} eager={eager} onLoad={() => setLoaded(src)} onError={onError} />
    </View>
  );
}

const s = StyleSheet.create({
  fill: { width: '100%', height: '100%' },
  under: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 },
  block: { justifyContent: 'flex-start' },
  blockCentered: { justifyContent: 'center', paddingTop: 34, paddingBottom: 58 },
});
