import { useState } from 'react';
import { View, Text, TextInput, Pressable, StyleSheet } from 'react-native';
import { isSteamApiKey, parseSteamId } from '../features/steamWishlist';
import { parseTitleList } from '../features/owned';
import { normalizeTitle } from '../services/grouping';
import { importSteamLibrary } from '../services/steamWishlist';
import { APPLE, useDepth, useTheme, fonts, fontSize, UNDERLINE } from '../theme/tokens';

/** Marca como «Ya lo tengo» lo que ya posees: biblioteca de Steam (clave de uso único) o una lista pegada (Epic, GOG, otras). */
export function LibraryImport({ onAdd, count = 0 }: { onAdd: (keys: string[]) => number; count?: number }) {
  const { colors, radius } = useTheme();
  const depth = useDepth();
  const [id, setId] = useState('');
  const [key, setKey] = useState('');
  const [list, setList] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const t = { color: colors.text, fontFamily: fonts.body };
  const input = [s.input, { color: colors.text, borderColor: colors.border, borderRadius: radius.row, fontFamily: fonts.body }];

  const steam = async () => {
    const sid = parseSteamId(id);
    if (!sid || !isSteamApiKey(key)) { setMsg('Necesito tu SteamID64 (o el enlace /profiles/…) y la clave de API de 32 caracteres.'); return; }
    setBusy(true); setMsg('Importando…');
    const r = await importSteamLibrary(sid, key);
    setBusy(false);
    if (!r.ok) { setMsg(r.reason === 'private' ? 'No hay biblioteca visible: revisa que «Detalles de los juegos» sea público y la clave correcta.' : 'No se pudo importar ahora. Inténtalo de nuevo.'); return; }
    setMsg(`Marcados ${onAdd(r.titles.map(normalizeTitle).filter(Boolean))} juegos nuevos como «Ya lo tengo».`);
    setKey('');
  };
  const paste = () => {
    const keys = parseTitleList(list);
    if (!keys.length) { setMsg('Pega al menos un título (uno por línea).'); return; }
    setMsg(`Marcados ${onAdd(keys)} juegos nuevos como «Ya lo tengo».`);
    setList('');
  };
  const btn = (label: string, onPress: () => void, a11y: string) => (
    <Pressable onPress={onPress} disabled={busy} accessibilityRole="button" accessibilityLabel={a11y} style={[s.btn, { borderColor: colors.border, borderRadius: radius.row }]}>
      <Text style={{ color: colors.focus, textDecorationLine: UNDERLINE, fontFamily: fonts.body, fontSize: fontSize.sm, fontWeight: '600' }}>{label}</Text>
    </Pressable>
  );
  return (
    <View style={[s.box, { borderColor: colors.border, borderRadius: radius.plate }, APPLE && [{ borderWidth: 0, backgroundColor: colors.surface, padding: 16 }, depth.card]]}>
      <Text style={[s.line, t]}>Marcar lo que ya tengo</Text>
      <Text style={[s.hint, { color: colors.textMuted, fontFamily: fonts.body }]}>{count === 0 ? 'Aún no has marcado ningún juego.' : `Tienes ${count} juegos marcados. Salen con «Ya lo tienes» en las búsquedas y sin avisos.`}</Text>
      <Text style={[s.hint, { color: colors.textMuted, fontFamily: fonts.body }]}>Steam: tu clave se usa solo para esta importación y no se guarda (se pide gratis en steamcommunity.com/dev/apikey).</Text>
      <TextInput value={id} onChangeText={setId} placeholder="SteamID64 o enlace /profiles/…" placeholderTextColor={colors.textMuted} accessibilityLabel="SteamID64 de la biblioteca" autoCapitalize="none" style={input} />
      <TextInput value={key} onChangeText={setKey} placeholder="Clave de API de Steam" placeholderTextColor={colors.textMuted} accessibilityLabel="Clave de API de Steam" autoCapitalize="none" secureTextEntry style={input} />
      {btn('Importar biblioteca de Steam', steam, 'Importar biblioteca de Steam')}
      <Text style={[s.hint, { color: colors.textMuted, fontFamily: fonts.body }]}>Epic, GOG u otras: pega tus títulos, uno por línea.</Text>
      <TextInput value={list} onChangeText={setList} multiline placeholder={'Hades\nCeleste'} placeholderTextColor={colors.textMuted} accessibilityLabel="Lista de títulos que ya tengo" autoCapitalize="none" style={[...input, { minHeight: 88, textAlignVertical: 'top', paddingTop: 10 }]} />
      {btn('Marcar estos títulos', paste, 'Marcar estos títulos como ya los tengo')}
      {msg ? <Text accessibilityRole="alert" style={[s.hint, { color: colors.textMuted, fontFamily: fonts.body }]}>{msg}</Text> : null}
    </View>
  );
}

const s = StyleSheet.create({
  box: { borderWidth: 1, padding: 12, marginTop: 16, gap: 8 },
  line: { fontSize: fontSize.md, fontWeight: '600' },
  input: { minHeight: 44, borderWidth: 1, paddingHorizontal: 10, fontSize: fontSize.md },
  btn: { minHeight: 44, borderWidth: 1, paddingHorizontal: 14, justifyContent: 'center', alignSelf: 'flex-start' },
  hint: { fontSize: fontSize.xs, lineHeight: 18 },
});
