import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { SteamImport } from './SteamImport';
import { LibraryImport } from './LibraryImport';
import { Icon } from './Icon';
import { StoreLogo } from './StoreLogo';
import { favoritesFromTitles, parsePastedTitles } from '../features/importList';
import { normalizeTitle } from '../services/grouping';
import type { Favorite } from '../features/favorites';
import { tapSelection, tapSuccess } from '../lib/haptics';
import { fonts, fontSize, useDepth, useTheme } from '../theme/tokens';

type Source = 'steam' | 'epic' | 'gog';
type Target = 'wishlist' | 'library';

const SOURCES: { id: Source; label: string }[] = [
  { id: 'steam', label: 'Steam' },
  { id: 'epic', label: 'Epic' },
  { id: 'gog', label: 'GOG' },
];

/** Pasos para copiar la lista desde cada tienda (no hay API pública ni inicio de sesión: no se guardan contraseñas). */
const STEPS: Record<'epic' | 'gog', string[]> = {
  epic: [
    'Abre store.epicgames.com e inicia sesión.',
    'Entra en tu lista de deseos (o en la biblioteca, en el launcher).',
    'Selecciona los nombres, cópialos y pégalos aquí abajo.',
  ],
  gog: [
    'Abre gog.com e inicia sesión.',
    'Entra en «Lista de deseos» o en «Mis juegos».',
    'Selecciona los nombres, cópialos y pégalos aquí abajo.',
  ],
};

/**
 * Centro de importación (iPhone): una sola tarjeta con selector Steam / Epic / GOG. Steam usa su lista pública y su biblioteca;
 * Epic y GOG, una lista pegada con vista previa y destino (lista de deseos → Favoritos, biblioteca → «Ya lo tengo»).
 */
export function ImportCenter({ onImportFavorites, onAddOwned, ownedCount }: {
  onImportFavorites: (favs: Favorite[]) => number;
  onAddOwned: (keys: string[]) => number;
  ownedCount: number;
}) {
  const { colors } = useTheme();
  const depth = useDepth();
  const [source, setSource] = useState<Source>('steam');
  const [target, setTarget] = useState<Target>('wishlist');
  const [text, setText] = useState('');
  const [msg, setMsg] = useState('');
  const titles = useMemo(() => parsePastedTitles(text), [text]);

  const run = () => {
    if (!titles.length) { setMsg('Pega al menos un título (uno por línea).'); return; }
    const n = target === 'wishlist' ? onImportFavorites(favoritesFromTitles(titles)) : onAddOwned(titles.map(normalizeTitle).filter(Boolean));
    tapSuccess();
    setMsg(target === 'wishlist' ? `Añadidos ${n} juegos nuevos a favoritos.` : `Marcados ${n} juegos nuevos como «Ya lo tengo».`);
    setText('');
  };
  const t = { color: colors.text, fontFamily: fonts.body };
  const muted = { color: colors.textMuted, fontFamily: fonts.body };

  return (
    <View style={s.wrap}>
      <Text accessibilityRole="header" aria-level={2} style={[s.title, { color: colors.text, fontFamily: fonts.display }]}>Importar</Text>
      <Text style={[s.sub, muted]}>Trae tu lista de deseos o tu biblioteca para seguir precios sin escribir nada.</Text>

      <View style={s.sources}>
        {SOURCES.map((o) => {
          const on = source === o.id;
          return (
            <Pressable key={o.id} onPress={() => { tapSelection(); setSource(o.id); setMsg(''); }} accessibilityRole="button" accessibilityState={{ selected: on }} accessibilityLabel={`Importar desde ${o.label}`} style={[s.src, { backgroundColor: on ? colors.accentFill : colors.surface }]}>
              <StoreLogo store={o.id} size={24} />
              <Text style={[s.srcText, { color: on ? '#FFFFFF' : colors.text }]}>{o.label}</Text>
            </Pressable>
          );
        })}
      </View>

      {source === 'steam' ? (
        <>
          <SteamImport onImport={onImportFavorites} />
          <LibraryImport onAdd={onAddOwned} count={ownedCount} />
        </>
      ) : (
        <View style={[s.card, { backgroundColor: colors.surface }, depth.card]}>
          <Text style={[s.cardTitle, t]}>{source === 'epic' ? 'Epic Games' : 'GOG'}</Text>
          {STEPS[source].map((step, i) => (
            <View key={i} style={s.step}>
              <View style={[s.num, { backgroundColor: colors.accentFill }]}><Text style={s.numText}>{i + 1}</Text></View>
              <Text style={[s.stepText, t]}>{step}</Text>
            </View>
          ))}
          <Text style={[s.hint, muted]}>No pedimos tu contraseña ni nos conectamos a tu cuenta: solo lees lo que pegas.</Text>

          <View style={[s.seg, { backgroundColor: colors.surfaceAlt }]}>
            {([['wishlist', 'Lista de deseos'], ['library', 'Biblioteca']] as [Target, string][]).map(([id, label]) => (
              <Pressable key={id} onPress={() => { tapSelection(); setTarget(id); }} accessibilityRole="radio" aria-checked={target === id} accessibilityState={{ checked: target === id }} accessibilityLabel={label} style={[s.segItem, target === id && { backgroundColor: colors.accentFill }]}>
                <Text style={{ color: target === id ? '#FFFFFF' : colors.textMuted, fontFamily: fonts.body, fontSize: fontSize.sm, fontWeight: '700' }}>{label}</Text>
              </Pressable>
            ))}
          </View>
          <Text style={[s.hint, muted]}>{target === 'wishlist' ? 'Van a Favoritos, donde ves su mejor precio.' : 'Se marcan como «Ya lo tengo»: no salen en avisos.'}</Text>

          <TextInput value={text} onChangeText={setText} multiline placeholder={'Hades\nCeleste\nDoom Eternal'} placeholderTextColor={colors.textMuted} accessibilityLabel="Lista de títulos pegada" autoCapitalize="none" style={[s.input, { color: colors.text, backgroundColor: colors.surfaceAlt, fontFamily: fonts.body }]} />

          {titles.length > 0 && (
            <View accessibilityLabel={`${titles.length} títulos detectados`} style={s.chips}>
              {titles.slice(0, 8).map((x) => (
                <View key={x} style={[s.chip, { backgroundColor: colors.surfaceAlt }]}><Text numberOfLines={1} style={[s.chipText, t]}>{x}</Text></View>
              ))}
              {titles.length > 8 && <View style={[s.chip, { backgroundColor: colors.surfaceAlt }]}><Text style={[s.chipText, muted]}>+{titles.length - 8} más</Text></View>}
            </View>
          )}

          <Pressable onPress={run} disabled={!titles.length} accessibilityRole="button" accessibilityLabel={titles.length ? `Importar ${titles.length} juegos` : 'Importar'} style={[s.go, { backgroundColor: titles.length ? colors.accentFill : colors.surfaceAlt }]}>
            <Icon symbol="square.and.arrow.down" glyph="⇩" size={16} color={titles.length ? '#FFFFFF' : colors.textMuted} />
            <Text style={{ color: titles.length ? '#FFFFFF' : colors.textMuted, fontFamily: fonts.body, fontSize: fontSize.md, fontWeight: '700' }}>{titles.length ? `Importar ${titles.length} ${titles.length === 1 ? 'juego' : 'juegos'}` : 'Importar'}</Text>
          </Pressable>
          {msg ? <Text accessibilityRole="alert" style={[s.hint, muted]}>{msg}</Text> : null}
        </View>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  wrap: { marginTop: 28 },
  title: { fontSize: 28, lineHeight: 34, fontWeight: '800', letterSpacing: -0.6 },
  sub: { fontSize: fontSize.sm, lineHeight: 20, marginTop: 4 },
  sources: { flexDirection: 'row', gap: 8, marginTop: 14 },
  src: { flex: 1, minHeight: 48, borderRadius: 14, flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center' },
  srcText: { fontSize: fontSize.md, fontWeight: '800' },
  card: { borderRadius: 14, padding: 16, marginTop: 16, gap: 10 },
  cardTitle: { fontSize: fontSize.lg, fontWeight: '700' },
  step: { flexDirection: 'row', gap: 10, alignItems: 'flex-start' },
  num: { width: 22, height: 22, borderRadius: 11, alignItems: 'center', justifyContent: 'center', marginTop: 1 },
  numText: { color: '#FFFFFF', fontSize: 12, fontWeight: '800' },
  stepText: { flex: 1, fontSize: fontSize.sm, lineHeight: 20 },
  hint: { fontSize: fontSize.xs, lineHeight: 18 },
  seg: { flexDirection: 'row', borderRadius: 999, padding: 3, alignSelf: 'flex-start', marginTop: 4 },
  segItem: { minHeight: 34, paddingHorizontal: 14, borderRadius: 999, alignItems: 'center', justifyContent: 'center' },
  input: { minHeight: 110, borderRadius: 12, padding: 12, fontSize: fontSize.md, textAlignVertical: 'top' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  chip: { borderRadius: 999, paddingHorizontal: 10, paddingVertical: 5, maxWidth: '100%' },
  chipText: { fontSize: fontSize.xs, fontWeight: '600' },
  go: { minHeight: 48, borderRadius: 14, flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center' },
});
