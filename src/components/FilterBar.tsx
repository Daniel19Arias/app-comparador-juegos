import { useState, type ReactNode } from 'react';
import { PressableScale } from './PressableScale';
import { Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions, type PressableStateCallbackType } from 'react-native';
import { ANDROID, useTheme, fonts, fontSize, focusRing, focusVisible, APPLE } from '../theme/tokens';
import { STORE_NAMES, STORE_COLORS } from '../theme/stores';
import { GRID_MAX_WIDTH, GRID_PADDING } from './useGrid';
import { BookmarkIcon, toggleProps } from './FavoriteButton';
import { PLATFORM_LABELS, SORT_LABELS, toggleStore, type FilterState, type PlatformFilter, type SortMode } from '../features/filters';
import type { ViewMode } from '../features/viewMode';
import type { StoreId } from '../stores/types';

type PressState = PressableStateCallbackType & { hovered?: boolean };
const PLATFORMS: PlatformFilter[] = ['all', 'pc', 'console'];
const SORTS: SortMode[] = ['relevance', 'price', 'savings'];
/** Etiquetas cortas para iOS: que el orden quepa en una sola línea. */
const SHORT_SORT: Record<SortMode, string> = { relevance: 'Relevancia', price: 'Precio', savings: 'Ahorro' };

/** Hook de foco compartido por los controles de la barra. */
function useFocus() {
  const [focused, setFocused] = useState(false);
  return { focused, handlers: { onFocus: (e: unknown) => setFocused(focusVisible(e)), onBlur: () => setFocused(false) } };
}

function Chip({
  label, selected, onPress, dot, count, icon, a11yLabel,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
  dot?: string;
  count?: number;
  icon?: (bg: string, color: string) => ReactNode;
  a11yLabel?: string;
}) {
  const { colors, radius } = useTheme();
  const { focused, handlers } = useFocus();
  const bg = selected ? colors.surfaceAlt : colors.bg;
  return (
    <PressableScale
      scaleTo={0.94}
      onPress={onPress}
      {...handlers}
      accessibilityRole="button"
      accessibilityLabel={a11yLabel ?? label}
      {...toggleProps(selected)}
      style={(st: PressState) => [
        s.chip,
        APPLE && s.compact,
        {
          borderRadius: radius.plate,
          backgroundColor: bg,
          borderColor: selected ? colors.text : st.hovered || st.pressed ? colors.textMuted : colors.border,
        },
        // iPhone: cápsula rellena sin borde; la elegida en azul del sistema.
        APPLE && { borderWidth: 0, borderRadius: 999, backgroundColor: selected ? colors.accentFill : colors.surface, opacity: st.pressed ? 0.7 : 1 },
        focusRing(colors.focus, focused),
      ]}
    >
      {icon?.(bg, selected ? colors.text : colors.textMuted)}
      {dot && <View style={[s.dot, { backgroundColor: dot }]} />}
      <Text style={[s.chipText, { color: APPLE && selected ? '#FFFFFF' : colors.text, fontFamily: fonts.body, fontWeight: APPLE ? (selected ? '600' : '500') : selected ? '700' : '400' }]}>{label}</Text>
      {count != null && count > 0 && (
        <Text style={[s.count, { color: colors.textMuted, fontFamily: fonts.body }]}>{count}</Text>
      )}
    </PressableScale>
  );
}

function Segment({ label, selected, first, onPress }: { label: string; selected: boolean; first: boolean; onPress: () => void }) {
  const { colors } = useTheme();
  const { focused, handlers } = useFocus();
  return (
    <Pressable
      onPress={onPress}
      {...handlers}
      accessibilityRole="radio"
      aria-checked={selected} accessibilityState={{ checked: selected }}
      accessibilityLabel={label}
      style={(st: PressState) => [
        s.segment,
        APPLE && s.compact,
        { borderLeftWidth: first || APPLE ? 0 : 1, borderLeftColor: colors.border },
        (selected || st.hovered || st.pressed) && { backgroundColor: colors.surfaceAlt },
        APPLE && { borderRadius: 8, backgroundColor: selected ? colors.surfaceAlt : 'transparent' },
        focusRing(colors.focus, focused),
      ]}
    >
      <Text style={[s.chipText, { color: selected ? colors.text : colors.textMuted, fontFamily: fonts.body, fontWeight: selected ? '700' : '400' }]}>
        {label}
      </Text>
    </Pressable>
  );
}

function ViewToggle({ value, onChange }: { value: ViewMode; onChange: (m: ViewMode) => void }) {
  const { colors } = useTheme();
  const items: { mode: ViewMode; label: string }[] = [{ mode: 'grid', label: 'Rejilla' }, { mode: 'list', label: 'Lista' }];
  return (
    <View accessibilityRole="toolbar" accessibilityLabel="Vista de resultados" style={[s.segmented, { borderColor: colors.border, backgroundColor: APPLE ? colors.surface : colors.bg }, APPLE && s.segmentedApple]}>
      {items.map((it, i) => (
        <ViewSegment key={it.mode} label={it.label} selected={value === it.mode} first={i === 0} onPress={() => onChange(it.mode)} />
      ))}
    </View>
  );
}

function ViewSegment({ label, selected, first, onPress }: { label: string; selected: boolean; first: boolean; onPress: () => void }) {
  const { colors } = useTheme();
  const { focused, handlers } = useFocus();
  return (
    <Pressable
      onPress={onPress}
      {...handlers}
      accessibilityRole="button"
      accessibilityLabel={`Vista en ${label.toLowerCase()}`}
      {...toggleProps(selected)}
      style={(st: PressState) => [
        s.segment,
        { borderLeftWidth: first || APPLE ? 0 : 1, borderLeftColor: colors.border },
        (selected || st.hovered || st.pressed) && { backgroundColor: colors.surfaceAlt },
        APPLE && { borderRadius: 8, backgroundColor: selected ? colors.surfaceAlt : 'transparent' },
        focusRing(colors.focus, focused),
      ]}
    >
      <Text style={[s.chipText, { color: selected ? colors.text : colors.textMuted, fontFamily: fonts.body, fontWeight: selected ? '700' : '400' }]}>{label}</Text>
    </Pressable>
  );
}

function Switch({ label, value, onChange }: { label: string; value: boolean; onChange: (v: boolean) => void }) {
  const { colors } = useTheme();
  const { focused, handlers } = useFocus();
  return (
    <Pressable
      onPress={() => onChange(!value)}
      {...handlers}
      accessibilityRole="switch"
      aria-checked={value} accessibilityState={{ checked: value }}
      accessibilityLabel={label}
      style={[s.switchRow, APPLE && s.compact, focusRing(colors.focus, focused)]}
    >
      {APPLE ? (
        <View style={[s.trackApple, { backgroundColor: value ? (ANDROID ? colors.accentFill : '#34C759') : colors.surfaceAlt }]}>
          <View style={[s.thumbApple, { left: value ? 22 : 2 }]} />
        </View>
      ) : (
        <View style={[s.track, { backgroundColor: value ? colors.text : colors.surfaceAlt, borderColor: value ? colors.text : colors.border }]}>
          <View style={[s.thumb, { backgroundColor: value ? colors.bg : colors.textMuted, left: value ? 18 : 2 }]} />
        </View>
      )}
      <Text style={[s.chipText, { color: colors.text, fontFamily: fonts.body }]}>{label}</Text>
    </Pressable>
  );
}

export interface FilterBarProps {
  filters: FilterState;
  onChange: (f: FilterState) => void;
  /** Tiendas presentes en los resultados actuales. */
  stores: StoreId[];
  /** Hay resultados que ordenar/filtrar (y no estamos en la vista de favoritos). */
  showResultFilters: boolean;
  favoritesView: boolean;
  favoritesCount: number;
  onToggleFavorites: () => void;
  viewMode: ViewMode;
  onViewModeChange: (m: ViewMode) => void;
}

/** Barra discreta bajo el buscador: favoritos, orden, tiendas y ocultar extras. */
export function FilterBar(p: FilterBarProps) {
  const { colors } = useTheme();
  const { width } = useWindowDimensions();
  const wide = width >= 1024;
  // iOS: los filtros se reparten en varias líneas (nada queda fuera de la pantalla) y sin separadores.
  const wrap = wide || APPLE;
  const { filters: f } = p;
  const Divider = () => (APPLE ? null : <View style={[s.divider, { backgroundColor: colors.border }]} />);

  const sortControl = (
          <View
            accessibilityRole="radiogroup"
            accessibilityLabel="Ordenar por"
            style={[s.segmented, { borderColor: colors.border, backgroundColor: APPLE ? colors.surface : colors.bg }, APPLE && s.segmentedApple]}
          >
            {SORTS.map((m, i) => (
              <Segment key={m} label={APPLE ? SHORT_SORT[m] : SORT_LABELS[m]} first={i === 0} selected={f.sort === m} onPress={() => p.onChange({ ...f, sort: m })} />
            ))}
          </View>
  );
  const platformControl = p.stores.length > 1 ? (
              <View accessibilityRole="radiogroup" accessibilityLabel="Plataforma" style={[s.segmented, { borderColor: colors.border, backgroundColor: APPLE ? colors.surface : colors.bg }, APPLE && s.segmentedApple]}>
                {PLATFORMS.map((m, i) => (
                  <Segment key={m} label={PLATFORM_LABELS[m]} first={i === 0} selected={f.platform === m} onPress={() => p.onChange({ ...f, platform: m })} />
                ))}
              </View>
  ) : null;
  const storeChips = p.stores.length > 1 ? p.stores.map((id) => (
                  <Chip
                    key={id}
                    label={STORE_NAMES[id]}
                    dot={STORE_COLORS[id]}
                    selected={f.stores.includes(id)}
                    onPress={() => p.onChange({ ...f, stores: toggleStore(f.stores, id) })}
                  />
                )) : null;

  const content = (
    <>
      {!APPLE && (
      <Chip
        label="Favoritos"
        selected={p.favoritesView}
        count={p.favoritesCount}
        onPress={p.onToggleFavorites}
        a11yLabel={`Favoritos, ${p.favoritesCount} guardados`}
        icon={(bg, color) => <BookmarkIcon color={color} notch={bg} filled={p.favoritesView} />}
      />
      )}
      {p.showResultFilters && (
        <>
          {!APPLE && <Divider />}
          {!APPLE && <ViewToggle value={p.viewMode} onChange={p.onViewModeChange} />}
          {!APPLE && <Divider />}
          {sortControl}
          {p.stores.length > 1 && (
            <>
              <Divider />
              {platformControl}
            </>
          )}
          {p.stores.length > 1 && (
            <>
              <Divider />
              <View accessibilityRole="toolbar" accessibilityLabel="Filtrar por tienda" style={[s.group, wrap && s.groupWrap]}>
                {storeChips}
              </View>
            </>
          )}
          <Divider />
          <Switch label="Ocultar DLC y bandas sonoras" value={f.hideExtras} onChange={(v) => p.onChange({ ...f, hideExtras: v })} />
        </>
      )}
    </>
  );

  // Apps en el móvil: dos líneas que se deslizan. Repartidos en varias líneas, los filtros ocupaban media pantalla.
  if (APPLE && !wide && p.showResultFilters) {
    return (
      <View style={[s.outer, { gap: 8 }]}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={[s.row, { paddingHorizontal: GRID_PADDING }]}>
          {sortControl}
          {platformControl}
        </ScrollView>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={[s.row, { paddingHorizontal: GRID_PADDING }]}>
          <Chip label="Sin DLC" a11yLabel="Ocultar DLC y bandas sonoras" selected={f.hideExtras} onPress={() => p.onChange({ ...f, hideExtras: !f.hideExtras })} />
          {storeChips}
        </ScrollView>
      </View>
    );
  }

  return (
    <View style={s.outer}>
      {wrap ? (
        <View style={[s.row, s.wrapRow, s.inner]}>{content}</View>
      ) : (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={[s.row, { paddingHorizontal: GRID_PADDING }]}
        >
          {content}
        </ScrollView>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  outer: { width: '100%', paddingTop: 16 },
  inner: { width: '100%', maxWidth: GRID_MAX_WIDTH, alignSelf: 'center', paddingHorizontal: GRID_PADDING },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  wrapRow: { flexWrap: 'wrap', rowGap: 4 },
  group: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  // Con 6 tiendas los chips no caben en una línea del móvil: en la barra que se reparte en líneas, también ellos.
  groupWrap: { flexWrap: 'wrap', rowGap: 8, maxWidth: '100%' },
  divider: { width: 1, height: 24, marginHorizontal: 4 },
  chip: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 14, borderWidth: 1 },
  chipText: { fontSize: fontSize.sm },
  compact: { minHeight: 44 },
  count: { fontSize: fontSize.xs, fontVariant: ['tabular-nums'] },
  dot: { width: 8, height: 8, borderRadius: 4 },
  segmentedApple: { borderWidth: 0, borderRadius: 10, padding: 2 },
  segmented: { flexDirection: 'row', borderWidth: 1, borderRadius: 6, overflow: 'hidden' },
  segment: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 14 },
  switchRow: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 4, borderRadius: 4 },
  track: { width: 36, height: 20, borderRadius: 10, borderWidth: 1, justifyContent: 'center' },
  trackApple: { width: 51, height: 31, borderRadius: 16, justifyContent: 'center' },
  thumbApple: { position: 'absolute', top: 2, width: 27, height: 27, borderRadius: 14, backgroundColor: '#FFFFFF', shadowColor: '#000', shadowOpacity: 0.25, shadowRadius: 3, shadowOffset: { width: 0, height: 2 } },
  thumb: { position: 'absolute', top: 2, width: 14, height: 14, borderRadius: 7 },
});
