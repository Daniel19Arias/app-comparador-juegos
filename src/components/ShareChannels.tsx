import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { track } from '../services/track';
import { shareMessage, telegramShareUrl, whatsappUrl, type SharePart } from '../features/shareLinks';
import { useTheme, fonts, fontSize, APPLE } from '../theme/tokens';

/** «WhatsApp» y «Telegram»: abren la app (o su web) con el texto ya escrito; el usuario elige el chat. No hay cuentas ni canales propios. */
export function ShareChannels({ part, label }: { part: SharePart; label: string }) {
  const { colors, radius } = useTheme();
  const btn = [s.btn, { borderColor: colors.border, backgroundColor: APPLE ? colors.surface : 'transparent', borderRadius: APPLE ? 999 : radius.row }];
  const text = { color: colors.focus, fontFamily: fonts.body, fontSize: fontSize.sm, fontWeight: '600' as const };
  return (
    <View style={s.row}>
      <Pressable
        onPress={() => { track('share_game'); void Linking.openURL(whatsappUrl(shareMessage(part))); }}
        accessibilityRole="link"
        accessibilityLabel={`Compartir ${label} por WhatsApp`}
        style={btn}
      >
        <Text style={text}>WhatsApp</Text>
      </Pressable>
      <Pressable
        onPress={() => { track('share_game'); void Linking.openURL(telegramShareUrl(part.url, part.text)); }}
        accessibilityRole="link"
        accessibilityLabel={`Compartir ${label} por Telegram`}
        style={btn}
      >
        <Text style={text}>Telegram</Text>
      </Pressable>
    </View>
  );
}

const s = StyleSheet.create({
  row: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  btn: { minHeight: 44, borderWidth: 1, paddingHorizontal: 16, justifyContent: 'center' },
});
