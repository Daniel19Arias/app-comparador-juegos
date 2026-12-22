import { useState } from 'react';
import { View, Text, TextInput, Pressable, StyleSheet } from 'react-native';
import { parseSteamId } from '../features/steamWishlist';
import { importSteamWishlist } from '../services/steamWishlist';
import { requestTrackingMany, MAX_TRACK_BATCH } from '../services/tracking';
import { addRequested } from '../features/tracking';
import { getAppStorage } from '../features/storage';
import type { Favorite } from '../features/favorites';
import { APPLE, useDepth, useTheme, fonts, fontSize, UNDERLINE } from '../theme/tokens';

/** Importa la lista de deseos pública de Steam a favoritos (pegando el enlace del perfil o el SteamID64). */
export function SteamImport({ onImport }: { onImport: (favs: Favorite[]) => number }) {
  const { colors, radius } = useTheme();
  const depth = useDepth();
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const [track, setTrack] = useState(false);
  const run = async () => {
    const id = parseSteamId(text);
    if (!id) { setMsg('Pega el enlace de tu perfil con /profiles/7656… o tu SteamID64 (17 cifras).'); return; }
    setBusy(true);
    setMsg('Importando…');
    const r = await importSteamWishlist(id);
    setBusy(false);
    if (!r.ok) { setMsg(r.reason === 'private' ? 'No hay lista visible: el perfil o la lista de deseos debe ser pública.' : 'No se pudo importar ahora. Inténtalo de nuevo.'); return; }
    const added = onImport(r.favorites);
    let extra = '';
    if (track && r.favorites.length) {
      setMsg(`Importados ${added} juegos nuevos. Pidiendo seguimiento…`);
      setBusy(true);
      const t = await requestTrackingMany(r.favorites);
      for (const k of t.done) await addRequested(getAppStorage(), k);
      setBusy(false);
      extra = t.full ? ` Seguimiento pedido para ${t.done.length}; ahora no aceptamos más.` : ` Seguimiento pedido para ${t.done.length}.`;
    }
    setMsg(`Importados ${added} juegos nuevos en favoritos.${extra}`);
    setText('');
  };
  const t = { color: colors.text, fontFamily: fonts.body };
  return (
    <View style={[s.box, { borderColor: colors.border, borderRadius: radius.plate }, APPLE && [{ borderWidth: 0, backgroundColor: colors.surface, padding: 16 }, depth.card]]}>
      <Text style={[s.line, t]}>Importar lista de deseos de Steam</Text>
      <View style={s.form}>
        <TextInput
          value={text}
          onChangeText={setText}
          onSubmitEditing={run}
          placeholder="steamcommunity.com/profiles/7656…"
          placeholderTextColor={colors.textMuted}
          accessibilityLabel="Enlace de perfil o SteamID64"
          autoCapitalize="none"
          style={[s.input, { color: colors.text, borderColor: colors.border, borderRadius: radius.row, fontFamily: fonts.body }]}
        />
        <Pressable onPress={run} disabled={busy} accessibilityRole="button" accessibilityLabel="Importar lista de deseos" style={[s.btn, { borderColor: colors.border, borderRadius: radius.row }]}>
          <Text style={{ color: colors.focus, textDecorationLine: UNDERLINE, fontFamily: fonts.body, fontSize: fontSize.sm, fontWeight: '600' }}>Importar</Text>
        </Pressable>
      </View>
      <Pressable onPress={() => setTrack(!track)} accessibilityRole="checkbox" aria-checked={track} accessibilityState={{ checked: track }} accessibilityLabel={`Seguir también su precio (hasta ${MAX_TRACK_BATCH} juegos)`} style={s.chk}>
        <Text style={t}>{track ? '☑' : '☐'} Seguir también su precio (hasta {MAX_TRACK_BATCH} juegos)</Text>
      </Pressable>
      {msg ? <Text accessibilityRole="alert" style={[s.hint, { color: colors.textMuted, fontFamily: fonts.body }]}>{msg}</Text> : null}
    </View>
  );
}

const s = StyleSheet.create({
  box: { borderWidth: 1, padding: 12, marginTop: 16 },
  line: { fontSize: fontSize.md, fontWeight: '600' },
  form: { flexDirection: 'row', gap: 8, marginTop: 8, alignItems: 'center' },
  input: { flex: 1, minWidth: 0, minHeight: 44, borderWidth: 1, paddingHorizontal: 10, fontSize: fontSize.md },
  btn: { minHeight: 44, borderWidth: 1, paddingHorizontal: 14, flexShrink: 0, justifyContent: 'center' },
  chk: { minHeight: 44, justifyContent: 'center', marginTop: 4 },
  hint: { fontSize: fontSize.xs, lineHeight: 18, marginTop: 8 },
});
