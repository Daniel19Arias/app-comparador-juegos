import { useEffect, useState } from 'react';
import { Modal, Platform, Pressable, StyleSheet, Text, View, type PressableStateCallbackType } from 'react-native';
import { useTheme, fonts, fontSize, focusRing, focusVisible, APPLE } from '../theme/tokens';
import { Glass } from './Glass';
import { COUNTRIES, countryByCode } from '../features/country';

type PressState = PressableStateCallbackType & { hovered?: boolean };

function Chevron({ color, open }: { color: string; open: boolean }) {
  return (
    <View
      style={[s.chev, { borderColor: color, transform: [{ rotate: open ? '225deg' : '45deg' }, { translateY: open ? -1 : -2 }] }]}
      accessibilityElementsHidden
      importantForAccessibility="no"
    />
  );
}

/** Caja del menú: vidrio en el estilo Apple, caja sólida en el resto. */
function MenuBox({ style, children }: { style: object; children: React.ReactNode }) {
  if (APPLE) {
    return (
      <Glass solid style={[style, { borderWidth: StyleSheet.hairlineWidth }]} intensity={100}>
        <View accessibilityRole="radiogroup" accessibilityLabel="País de las tiendas">{children}</View>
      </Glass>
    );
  }
  return <View accessibilityRole="radiogroup" accessibilityLabel="País de las tiendas" style={style}>{children}</View>;
}

function Option({ code, selected, onPress }: { code: string; selected: boolean; onPress: () => void }) {
  const { colors, radius } = useTheme();
  const [focused, setFocused] = useState(false);
  const c = countryByCode(code);
  return (
    <Pressable
      onPress={onPress}
      onFocus={(e) => setFocused(focusVisible(e))}
      onBlur={() => setFocused(false)}
      accessibilityRole="radio"
      aria-checked={selected} accessibilityState={{ checked: selected }}
      accessibilityLabel={`${c.name}, moneda ${c.currency}`}
      style={(st: PressState) => [
        s.option,
        { borderRadius: radius.row },
        (selected || st.hovered || st.pressed) && { backgroundColor: colors.surfaceAlt },
        focusRing(colors.focus, focused),
      ]}
    >
      <Text style={[s.optCode, { color: colors.text, fontFamily: fonts.display }]}>{c.code}</Text>
      <Text style={[s.optName, { color: colors.text, fontFamily: fonts.body, fontWeight: selected ? '700' : '400' }]} numberOfLines={1}>
        {c.name}
      </Text>
      <Text style={[s.optCur, { color: colors.textMuted, fontFamily: fonts.body }]}>{c.currency}</Text>
    </Pressable>
  );
}

/** Selector compacto de país (cabecera). El menú se cierra con Escape o al tocar fuera (lo gestiona el padre). */
export function CountrySelect({
  value, onChange, open, onOpenChange,
}: {
  value: string;
  onChange: (code: string) => void;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { colors, radius } = useTheme();
  const [focused, setFocused] = useState(false);
  const current = countryByCode(value);

  useEffect(() => {
    if (!open || Platform.OS !== 'web') return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onOpenChange(false);
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, onOpenChange]);

  return (
    <View style={s.wrap}>
      <Pressable
        onPress={() => onOpenChange(!open)}
        onFocus={(e) => setFocused(focusVisible(e))}
        onBlur={() => setFocused(false)}
        accessibilityRole="button"
        accessibilityLabel={`País: ${current.name}, moneda ${current.currency}. Cambiar`}
        aria-expanded={open} accessibilityState={{ expanded: open }}
        {...(Platform.OS === 'web' ? { 'aria-haspopup': 'true' } : {})}
        style={(st: PressState) => [
          s.button,
          {
            backgroundColor: colors.surface,
            borderColor: open || st.hovered ? colors.textMuted : colors.border,
            borderRadius: radius.plate,
          },
          APPLE && { borderWidth: 0 },
          focusRing(colors.focus, focused),
        ]}
      >
        <Text style={[s.code, { color: colors.text, fontFamily: fonts.display }]}>{current.code}</Text>
        <Text style={[s.cur, { color: colors.textMuted, fontFamily: fonts.body }]}>{current.currency}</Text>
        <Chevron color={colors.textMuted} open={open} />
      </Pressable>
      {open && Platform.OS === 'ios' && (
        // Hoja nativa de iOS (se cierra deslizando hacia abajo).
        <Modal visible animationType="slide" presentationStyle="pageSheet" onRequestClose={() => onOpenChange(false)}>
          <View style={[s.sheet, { backgroundColor: colors.bg }]}>
            <View style={s.sheetHead}>
              <Text style={[s.sheetTitle, { color: colors.text, fontFamily: fonts.display }]}>País de las tiendas</Text>
              <Pressable onPress={() => onOpenChange(false)} accessibilityRole="button" accessibilityLabel="Cerrar" hitSlop={12}>
                <Text style={{ color: colors.focus, fontFamily: fonts.body, fontSize: fontSize.md, fontWeight: '600' }}>Hecho</Text>
              </Pressable>
            </View>
            <View accessibilityRole="radiogroup" accessibilityLabel="País de las tiendas">
              {COUNTRIES.map((c) => (
                <Option key={c.code} code={c.code} selected={c.code === value} onPress={() => { onChange(c.code); onOpenChange(false); }} />
              ))}
            </View>
          </View>
        </Modal>
      )}
      {open && Platform.OS !== 'ios' && (
        <MenuBox style={[s.menu, { backgroundColor: APPLE ? 'transparent' : colors.surface, borderColor: colors.border, borderRadius: radius.plate }]}>
          {COUNTRIES.map((c) => (
            <Option
              key={c.code}
              code={c.code}
              selected={c.code === value}
              onPress={() => {
                onChange(c.code);
                onOpenChange(false);
              }}
            />
          ))}
        </MenuBox>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  wrap: { position: 'relative', zIndex: 20 },
  sheet: { flex: 1, padding: 20 },
  sheetHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 },
  sheetTitle: { fontSize: 22, fontWeight: '800' },
  button: { minHeight: 52, minWidth: 44, flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 12, borderWidth: 1 },
  code: { fontSize: fontSize.md, fontWeight: '700' },
  cur: { fontSize: fontSize.xs },
  chev: { width: 8, height: 8, borderRightWidth: 2, borderBottomWidth: 2, marginLeft: 2 },
  menu: { position: 'absolute', top: 58, right: 0, width: 248, padding: 4, borderWidth: 1 },
  option: { minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 12 },
  optCode: { width: 28, fontSize: fontSize.md, fontWeight: '700' },
  optName: { flex: 1, fontSize: fontSize.sm },
  optCur: { fontSize: fontSize.xs, fontVariant: ['tabular-nums'] },
});
