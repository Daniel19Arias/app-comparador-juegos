import { Pressable, Text, View, StyleSheet } from 'react-native';
import { tapLight } from '../lib/haptics';
import { Icon } from './Icon';
import { APPLE, useTheme, fonts, fontSize } from '../theme/tokens';

/** «Ya lo tengo»: marca el juego como comprado; no se avisará de él. Solo en este dispositivo. */
export function OwnedButton({ title, owned, onToggle, fill }: { title: string; owned: boolean; onToggle: () => void; fill?: boolean }) {
  const { colors, radius } = useTheme();
  return (
    <Pressable
      onPress={() => { tapLight(); onToggle(); }}
      accessibilityRole="button"
      accessibilityState={{ selected: owned }}
      accessibilityLabel={owned ? `Quitar ${title} de lo que ya tengo` : `Marcar ${title} como ya lo tengo`}
      style={[s.btn, { borderColor: owned ? colors.text : colors.border, borderRadius: radius.row }, APPLE && { borderWidth: 0, borderRadius: 999, backgroundColor: owned ? colors.accentFill : colors.surface, paddingHorizontal: 20 }, fill && s.fillBtn]}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        {APPLE && <Icon symbol={owned ? 'checkmark.circle.fill' : 'checkmark.circle'} glyph="✓" size={17} color={owned ? '#FFFFFF' : colors.focus} />}
        <Text style={{ color: APPLE && owned ? '#FFFFFF' : colors.text, fontFamily: fonts.body, fontSize: fontSize.sm, fontWeight: '600' }}>
          {owned ? 'Ya lo tengo (quitar)' : 'Ya lo tengo'}
        </Text>
      </View>
    </Pressable>
  );
}

const s = StyleSheet.create({
  btn: { minHeight: 44, borderWidth: 1, paddingHorizontal: 14, justifyContent: 'center', alignSelf: 'flex-start', marginTop: 12 },
  fillBtn: { flex: 1, alignSelf: 'stretch', marginTop: 0, alignItems: 'center' },
});
