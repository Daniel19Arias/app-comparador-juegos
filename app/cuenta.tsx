import { Page } from '../src/web';
import { useCallback, useEffect, useState } from 'react';
import { madridDateTime } from '../src/lib/tz';
import { ActivityIndicator, Alert, Linking, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';
import { ScreenHeader } from '../src/components/ScreenHeader';
import { PressableScale } from '../src/components/PressableScale';
import { GRID_PADDING } from '../src/components/useGrid';
import { TAB_BAR_SPACE } from '../src/components/GlassTabBar';
import { ACCOUNTS_ENABLED, GOOGLE_LOGIN_ENABLED } from '../src/features/accountsConfig';
import { isValidEmail, isValidPassword } from '../src/features/session';
import { deleteAccount, googleAuthUrl, recoverPassword, signIn, signOut, signUp, useSession } from '../src/services/auth';
import { fetchDownloadStats } from '../src/services/downloadStats';
import { downloadLine, type DownloadStats } from '../src/features/downloadStats';
import { lastSync, resetSyncState, syncNow } from '../src/services/sync';
import { APPLE, focusRing, focusVisible, fonts, fontSize, radius, UNDERLINE, useTheme, WEB_APP } from '../src/theme/tokens';

type Mode = 'login' | 'register';

/** Cuenta opcional: entrar o crear cuenta (correo y contraseña, o Google) para sincronizar favoritos, avisos y «ya lo tengo». */
function AppCuenta() {
  const { colors } = useTheme();
  const router = useRouter();
  const { session, ready } = useSession();
  const [mode, setMode] = useState<Mode>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ text: string; error: boolean } | null>(null);
  const [synced, setSynced] = useState<string | null>(null);
  const [focused, setFocused] = useState(false);

  useEffect(() => { if (session) void lastSync().then(setSynced); }, [session]);

  // Solo el dueño recibe datos (lo decide el servidor); a los demás no se les pinta nada.
  const [downloads, setDownloads] = useState<DownloadStats | null>(null);
  const userToken = session?.accessToken;
  useEffect(() => {
    let alive = true;
    setDownloads(null);
    if (userToken) void fetchDownloadStats().then((d) => { if (alive) setDownloads(d); });
    return () => { alive = false; };
  }, [userToken]);

  const back = () => (router.canGoBack() ? router.back() : router.replace('/'));

  const submit = useCallback(async () => {
    if (busy) return;
    if (!isValidEmail(email)) return setMsg({ text: 'Escribe un correo válido.', error: true });
    if (!isValidPassword(password)) return setMsg({ text: 'La contraseña debe tener entre 8 y 72 caracteres.', error: true });
    setBusy(true);
    setMsg(null);
    const r = mode === 'login' ? await signIn(email, password) : await signUp(email, password);
    setBusy(false);
    if (!r.ok) return setMsg({ text: r.error, error: true });
    if (r.confirm) return setMsg({ text: 'Cuenta creada. Te hemos enviado un correo para confirmarla; después entra aquí.', error: false });
    setPassword('');
    const out = await syncNow();
    setSynced(await lastSync());
    setMsg({ text: out === 'ok' ? 'Listo: tus datos están sincronizados.' : 'Has entrado. No se pudo sincronizar ahora; se reintentará.', error: out !== 'ok' });
  }, [busy, email, password, mode]);

  const forgot = async () => {
    if (!isValidEmail(email)) return setMsg({ text: 'Escribe tu correo arriba y vuelve a pulsar.', error: true });
    setBusy(true);
    const r = await recoverPassword(email);
    setBusy(false);
    setMsg(r.ok ? { text: 'Si ese correo tiene cuenta, te hemos enviado un enlace para cambiar la contraseña.', error: false } : { text: r.error ?? 'No se pudo enviar.', error: true });
  };

  const google = () => {
    const url = googleAuthUrl();
    if (!url) return setMsg({ text: 'No disponible ahora.', error: true });
    if (Platform.OS === 'web' && typeof window !== 'undefined') window.location.href = url;
    else void Linking.openURL(url);
  };

  const syncButton = async () => {
    setBusy(true);
    const out = await syncNow();
    setBusy(false);
    setSynced(await lastSync());
    setMsg({ text: out === 'ok' ? 'Sincronizado.' : 'No se pudo sincronizar. Inténtalo de nuevo.', error: out !== 'ok' });
  };

  const logout = async () => {
    await signOut();
    await resetSyncState();
    setMsg({ text: 'Has cerrado sesión. Tus datos siguen en este dispositivo.', error: false });
  };

  const doDelete = async () => {
    setBusy(true);
    const r = await deleteAccount();
    setBusy(false);
    if (r.ok) { await resetSyncState(); setMsg({ text: 'Cuenta borrada. Se han eliminado tus datos del servidor; los de este dispositivo siguen aquí.', error: false }); }
    else setMsg({ text: r.error ?? 'No se pudo borrar.', error: true });
  };
  const confirmDelete = () => {
    const text = 'Se borrará tu cuenta y los datos sincronizados del servidor. No se puede deshacer. Lo guardado en este dispositivo no se toca.';
    if (Platform.OS === 'web' && typeof window !== 'undefined') { if (window.confirm(text)) void doDelete(); return; }
    Alert.alert('¿Borrar la cuenta?', text, [{ text: 'Cancelar', style: 'cancel' }, { text: 'Borrar', style: 'destructive', onPress: () => void doDelete() }]);
  };

  const input = [s.input, { color: colors.text, backgroundColor: colors.surface, borderColor: colors.border, borderRadius: radius.row, fontFamily: fonts.body }];
  const primary = { backgroundColor: colors.accentFill, borderRadius: APPLE ? 999 : radius.row };
  const link = { color: colors.focus, textDecorationLine: UNDERLINE, fontFamily: fonts.body, fontSize: fontSize.sm, fontWeight: '600' as const };

  if (!ACCOUNTS_ENABLED) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.bg, padding: GRID_PADDING }}>
        <Text style={{ color: colors.text, fontFamily: fonts.body, fontSize: fontSize.md }}>Las cuentas aún no están disponibles.</Text>
      </View>
    );
  }

  return (
    <ScrollView style={{ backgroundColor: colors.bg }} contentContainerStyle={[s.page, { paddingBottom: 48 + TAB_BAR_SPACE }]} keyboardShouldPersistTaps="handled">
      {APPLE ? (
        <ScreenHeader title="Cuenta" onBack={back} />
      ) : (
        <>
          <Pressable onPress={back} onFocus={(e) => setFocused(focusVisible(e))} onBlur={() => setFocused(false)} accessibilityRole="button" accessibilityLabel="Volver" style={[s.back, focusRing(colors.focus, focused)]}>
            <Text style={link}>‹ Volver</Text>
          </Pressable>
          <Text accessibilityRole="header" style={[s.title, { color: colors.text, fontFamily: fonts.display }]}>Cuenta</Text>
        </>
      )}

      {!ready ? (
        <ActivityIndicator style={{ marginTop: 24 }} color={colors.textMuted} />
      ) : session ? (
        <View>
          <Text style={[s.p, { color: colors.text, fontFamily: fonts.body }]}>Has entrado como <Text style={{ fontWeight: '700' }}>{session.email || 'tu cuenta'}</Text>.</Text>
          <Text style={[s.p, { color: colors.textMuted, fontFamily: fonts.body }]}>Tus favoritos, avisos de precio y juegos que ya tienes se sincronizan entre tus dispositivos.{synced ? ` Última sincronización: ${madridDateTime(Date.parse(synced))}.` : ''}</Text>
          {downloads && (
            <View style={[s.stats, { backgroundColor: colors.surface, borderRadius: APPLE ? 16 : radius.row }]}>
              <Text accessibilityRole="header" aria-level={2} style={[s.btnText, { color: colors.text, fontFamily: fonts.body }]}>Descargas de la app</Text>
              <Text style={[s.stat, { color: colors.text, fontFamily: fonts.body }]}>iPhone: {downloadLine(downloads.ios)}</Text>
              <Text style={[s.stat, { color: colors.text, fontFamily: fonts.body }]}>Android: {downloadLine(downloads.android)}</Text>
              <Text style={[s.stat, { color: colors.textMuted, fontFamily: fonts.body }]}>Solo lo ves tú. Son veces que se pulsa el botón de descargar en Gangazo, no personas ni descargas terminadas.</Text>
            </View>
          )}
          <PressableScale onPress={syncButton} disabled={busy} accessibilityRole="button" accessibilityLabel="Sincronizar ahora" style={[s.btn, primary, { opacity: busy ? 0.6 : 1 }]}>
            <Text style={s.btnText}>Sincronizar ahora</Text>
          </PressableScale>
          <PressableScale onPress={logout} disabled={busy} accessibilityRole="button" accessibilityLabel="Cerrar sesión" style={[s.btn, s.btnGhost, { borderColor: colors.border, borderRadius: APPLE ? 999 : radius.row }]}>
            <Text style={[s.btnText, { color: colors.text }]}>Cerrar sesión</Text>
          </PressableScale>
          <PressableScale onPress={confirmDelete} disabled={busy} accessibilityRole="button" accessibilityLabel="Borrar mi cuenta" style={s.linkBtn}>
            <Text style={{ color: colors.danger, fontFamily: fonts.body, fontSize: fontSize.sm, fontWeight: '600' }}>Borrar mi cuenta</Text>
          </PressableScale>
        </View>
      ) : (
        <View>
          <Text style={[s.p, { color: colors.textMuted, fontFamily: fonts.body }]}>Opcional: la app funciona igual sin cuenta. Con ella, tus favoritos, avisos de precio y juegos que ya tienes se guardan en la nube y los ves en todos tus dispositivos.</Text>
          <View style={[s.seg, { backgroundColor: colors.surfaceAlt, borderRadius: APPLE ? 999 : radius.row }]} accessibilityRole="radiogroup">
            {(['login', 'register'] as const).map((m) => (
              <Pressable key={m} onPress={() => { setMode(m); setMsg(null); }} accessibilityRole="radio" aria-checked={mode === m} accessibilityState={{ checked: mode === m }} accessibilityLabel={m === 'login' ? 'Entrar' : 'Crear cuenta'} style={[s.segItem, mode === m && { backgroundColor: colors.surface }, { borderRadius: APPLE ? 999 : radius.row }]}>
                <Text style={{ color: colors.text, fontFamily: fonts.body, fontSize: fontSize.sm, fontWeight: mode === m ? '700' : '500' }}>{m === 'login' ? 'Entrar' : 'Crear cuenta'}</Text>
              </Pressable>
            ))}
          </View>
          <TextInput value={email} onChangeText={setEmail} placeholder="Correo electrónico" placeholderTextColor={colors.textMuted} autoCapitalize="none" autoCorrect={false} keyboardType="email-address" textContentType="emailAddress" autoComplete="email" accessibilityLabel="Correo electrónico" style={input} />
          <TextInput value={password} onChangeText={setPassword} placeholder="Contraseña (mínimo 8 caracteres)" placeholderTextColor={colors.textMuted} secureTextEntry autoCapitalize="none" textContentType={mode === 'login' ? 'password' : 'newPassword'} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} accessibilityLabel="Contraseña" onSubmitEditing={submit} style={input} />
          <PressableScale onPress={submit} disabled={busy} accessibilityRole="button" accessibilityLabel={mode === 'login' ? 'Entrar con correo' : 'Crear la cuenta'} style={[s.btn, primary, { opacity: busy ? 0.6 : 1 }]}>
            {busy ? <ActivityIndicator color="#FFFFFF" /> : <Text style={s.btnText}>{mode === 'login' ? 'Entrar' : 'Crear cuenta'}</Text>}
          </PressableScale>
          {mode === 'login' && (
            <PressableScale onPress={forgot} disabled={busy} accessibilityRole="button" accessibilityLabel="He olvidado la contraseña" style={s.linkBtn}>
              <Text style={link}>He olvidado la contraseña</Text>
            </PressableScale>
          )}
          {GOOGLE_LOGIN_ENABLED && (
            <PressableScale onPress={google} accessibilityRole="button" accessibilityLabel="Continuar con Google" style={[s.btn, s.btnGhost, { borderColor: colors.border, borderRadius: APPLE ? 999 : radius.row }]}>
              <Text style={[s.btnText, { color: colors.text }]}>Continuar con Google</Text>
            </PressableScale>
          )}
        </View>
      )}

      {msg && (
        <Text accessibilityRole="alert" style={[s.p, { color: msg.error ? colors.danger : colors.text, fontFamily: fonts.body, fontWeight: '600' }]}>{msg.text}</Text>
      )}
    </ScrollView>
  );
}

const s = StyleSheet.create({
  page: { width: '100%', maxWidth: 480, alignSelf: 'center', padding: GRID_PADDING },
  back: { minHeight: 44, justifyContent: 'center', alignSelf: 'flex-start' },
  title: { fontSize: fontSize.xl, fontWeight: '700', marginTop: 8 },
  p: { fontSize: fontSize.sm, lineHeight: 22, marginTop: 12 },
  stats: { padding: 14, gap: 6, marginTop: 16 },
  stat: { fontSize: fontSize.sm, lineHeight: 20 },
  seg: { flexDirection: 'row', padding: 3, marginTop: 16 },
  segItem: { flex: 1, minHeight: 40, alignItems: 'center', justifyContent: 'center' },
  input: { minHeight: 48, borderWidth: 1, paddingHorizontal: 14, fontSize: fontSize.md, marginTop: 12 },
  btn: { minHeight: 48, alignItems: 'center', justifyContent: 'center', marginTop: 16, paddingHorizontal: 16 },
  btnGhost: { borderWidth: 1 },
  btnText: { color: '#FFFFFF', fontSize: fontSize.md, fontWeight: '700' },
  linkBtn: { minHeight: 44, alignItems: 'center', justifyContent: 'center', marginTop: 8 },
});

export default function Cuenta() {
  return WEB_APP ? <Page label="Cuenta" width="form"><AppCuenta /></Page> : <AppCuenta />;
}
