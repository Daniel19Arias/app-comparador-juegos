import { Page } from '../src/web';
import { useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';
import { ScreenHeader } from '../src/components/ScreenHeader';
import { PressableScale } from '../src/components/PressableScale';
import { GRID_PADDING } from '../src/components/useGrid';
import { TAB_BAR_SPACE } from '../src/components/GlassTabBar';
import { CONTACT_MAX, FEEDBACK_KINDS, FEEDBACK_MAX, cleanFeedback, type FeedbackKind } from '../src/features/feedback';
import { sendFeedback } from '../src/services/feedback';
import { tapSuccess } from '../src/lib/haptics';
import { APPLE, focusRing, focusVisible, fonts, fontSize, radius, UNDERLINE, useTheme, WEB_APP } from '../src/theme/tokens';

/** «Déjanos tu comentario, error o mejora»: llega a una tabla privada de Supabase que solo lee el dueño. */
function AppComentarios() {
  const { colors } = useTheme();
  const router = useRouter();
  const [kind, setKind] = useState<FeedbackKind>('comentario');
  const [message, setMessage] = useState('');
  const [contact, setContact] = useState('');
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [focused, setFocused] = useState(false);
  const back = () => (router.canGoBack() ? router.back() : router.replace('/'));
  const hint = FEEDBACK_KINDS.find((k) => k.kind === kind)?.hint ?? '';
  const pill = APPLE ? 999 : radius.row;

  const submit = async () => {
    if (busy) return;
    if (!cleanFeedback(message)) { setError('Escribe al menos unas palabras (mínimo 5 caracteres).'); return; }
    setBusy(true);
    setError(null);
    const err = await sendFeedback(kind, message, contact);
    setBusy(false);
    if (err) { setError(err); return; }
    tapSuccess();
    setSent(true);
    setMessage('');
  };

  return (
    <ScrollView style={{ backgroundColor: colors.bg }} contentContainerStyle={[s.page, { paddingBottom: 48 + TAB_BAR_SPACE }]} keyboardShouldPersistTaps="handled">
      {APPLE ? (
        <ScreenHeader title="Comentarios" onBack={back} />
      ) : (
        <>
          <Pressable onPress={back} onFocus={(e) => setFocused(focusVisible(e))} onBlur={() => setFocused(false)} accessibilityRole="button" accessibilityLabel="Volver" style={[s.back, focusRing(colors.focus, focused)]}>
            <Text style={{ color: colors.focus, textDecorationLine: UNDERLINE, fontFamily: fonts.body, fontSize: fontSize.sm, fontWeight: '600' }}>‹ Volver</Text>
          </Pressable>
          <Text accessibilityRole="header" style={[s.title, { color: colors.text, fontFamily: fonts.display }]}>Comentarios</Text>
        </>
      )}

      {sent ? (
        <View>
          <Text accessibilityRole="alert" style={[s.p, { color: colors.text, fontFamily: fonts.body, fontWeight: '700' }]}>¡Gracias! Lo hemos recibido.</Text>
          <Text style={[s.p, { color: colors.textMuted, fontFamily: fonts.body }]}>Leemos todos los mensajes y los tendremos en cuenta para seguir mejorando.</Text>
          <PressableScale onPress={() => setSent(false)} accessibilityRole="button" accessibilityLabel="Enviar otro comentario" style={[s.btn, s.ghost, { borderColor: colors.border, borderRadius: pill }]}>
            <Text style={[s.btnText, { color: colors.text }]}>Enviar otro</Text>
          </PressableScale>
        </View>
      ) : (
        <View>
          <Text style={[s.p, { color: colors.textMuted, fontFamily: fonts.body }]}>Cuéntanos un comentario, un error o una mejora. Lo revisamos para mejorar Gangazo.</Text>
          <View style={s.kinds} accessibilityRole="radiogroup">
            {FEEDBACK_KINDS.map((k) => {
              const on = k.kind === kind;
              return (
                <Pressable key={k.kind} onPress={() => setKind(k.kind)} accessibilityRole="radio" aria-checked={on} accessibilityState={{ checked: on }} accessibilityLabel={k.label} style={[s.kind, { backgroundColor: on ? colors.accentFill : colors.surface, borderColor: on ? colors.focus : colors.border, borderRadius: pill }]}>
                  <Text style={{ color: on ? '#FFFFFF' : colors.text, fontFamily: fonts.body, fontSize: fontSize.sm, fontWeight: '600' }}>{k.label}</Text>
                </Pressable>
              );
            })}
          </View>
          <TextInput
            value={message}
            onChangeText={(t) => setMessage(t.slice(0, FEEDBACK_MAX))}
            placeholder={hint}
            placeholderTextColor={colors.textMuted}
            multiline
            accessibilityLabel="Tu mensaje"
            style={[s.input, s.area, { color: colors.text, backgroundColor: colors.surface, borderColor: colors.border, borderRadius: radius.row, fontFamily: fonts.body }]}
          />
          <Text style={[s.count, { color: colors.textMuted, fontFamily: fonts.body }]}>{message.length}/{FEEDBACK_MAX}</Text>
          <TextInput
            value={contact}
            onChangeText={(t) => setContact(t.slice(0, CONTACT_MAX))}
            placeholder="Correo para responderte (opcional)"
            placeholderTextColor={colors.textMuted}
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="email-address"
            accessibilityLabel="Correo de contacto (opcional)"
            style={[s.input, { color: colors.text, backgroundColor: colors.surface, borderColor: colors.border, borderRadius: radius.row, fontFamily: fonts.body }]}
          />
          <Text style={[s.note, { color: colors.textMuted, fontFamily: fonts.body }]}>Enviamos el mensaje, el tipo y la versión de la app. El correo solo si lo escribes.</Text>
          <PressableScale onPress={submit} disabled={busy} accessibilityRole="button" accessibilityLabel="Enviar comentario" style={[s.btn, { backgroundColor: colors.accentFill, borderRadius: pill, opacity: busy ? 0.6 : 1 }]}>
            {busy ? <ActivityIndicator color="#FFFFFF" /> : <Text style={s.btnText}>Enviar</Text>}
          </PressableScale>
          {error && <Text accessibilityRole="alert" style={[s.p, { color: colors.danger, fontFamily: fonts.body, fontWeight: '600' }]}>{error}</Text>}
        </View>
      )}
    </ScrollView>
  );
}

const s = StyleSheet.create({
  page: { width: '100%', maxWidth: 480, alignSelf: 'center', padding: GRID_PADDING },
  back: { minHeight: 44, justifyContent: 'center', alignSelf: 'flex-start' },
  title: { fontSize: fontSize.xl, fontWeight: '700', marginTop: 8 },
  p: { fontSize: fontSize.sm, lineHeight: 22, marginTop: 12 },
  note: { fontSize: fontSize.xs, lineHeight: 18, marginTop: 8 },
  kinds: { flexDirection: 'row', gap: 8, marginTop: 16, flexWrap: 'wrap' },
  kind: { minHeight: 40, paddingHorizontal: 16, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  input: { minHeight: 48, borderWidth: 1, paddingHorizontal: 14, paddingVertical: 12, fontSize: fontSize.md, marginTop: 12 },
  area: { minHeight: 140, textAlignVertical: 'top' },
  count: { fontSize: fontSize.xs, alignSelf: 'flex-end', marginTop: 4 },
  btn: { minHeight: 48, alignItems: 'center', justifyContent: 'center', marginTop: 16, paddingHorizontal: 16 },
  ghost: { borderWidth: 1 },
  btnText: { color: '#FFFFFF', fontSize: fontSize.md, fontWeight: '700' },
});

export default function Comentarios() {
  return WEB_APP ? <Page label="Enviar comentarios" width="form"><AppComentarios /></Page> : <AppComentarios />;
}
