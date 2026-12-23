import { Page } from '../src/web';
import { track } from '../src/services/track';
import { useEffect, useState, type ReactNode } from 'react';
import { Linking, Platform, Share, ScrollView, Switch, StyleSheet, Text, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';
import Constants from 'expo-constants';
import type { SFSymbol } from 'expo-symbols';
import { CountrySelect } from '../src/components/CountrySelect';
import { Icon } from '../src/components/Icon';
import { PressableScale } from '../src/components/PressableScale';
import { PushToggle } from '../src/components/PushToggle';
import { UpdateButton } from '../src/components/UpdateButton';
import { updateInfo } from '../src/features/buildInfo';
import { usePerfHud } from '../src/features/perfHud';
import { GRID_PADDING } from '../src/components/useGrid';
import { TAB_BAR_SPACE } from '../src/components/GlassTabBar';
import { getPushState } from '../src/services/push';
import { bgSupported, disableBackground, enableBackground, isBackgroundEnabled, sendTestNotification } from '../src/services/backgroundAlerts';
import { FAV_ALERTS_KEY } from '../src/features/favAlerts';
import { getAppStorage } from '../src/features/storage';
import { CONTACT_EMAIL } from '../src/features/legal';
import { PUBLIC_BASE_URL, appShareMessage } from '../src/features/share';
import { openGuide } from '../src/features/onboarding';
import { telegramChannelUrl } from '../src/features/shareLinks';
import { ACCOUNTS_ENABLED, FEEDBACK_ENABLED } from '../src/features/accountsConfig';
import { useSession } from '../src/services/auth';
import { useAndroidBack } from '../src/lib/useAndroidBack';
import { useAlertList, useCountry, useFavorites, useOwned } from '../src/features/useStoredState';
import { setAppearance, useAppearance } from '../src/features/appearance';
import { ACCENTS, TEXT_SCALES, TOPICS, type TopicId } from '../src/features/appearanceCore';
import { adapters } from '../src/stores';
import { STORE_NAMES } from '../src/theme/stores';
import { ANDROID, APPLE, fonts, fontSize, useDepth, useTheme, WEB_APP } from '../src/theme/tokens';

function Group({ title, footer, children }: { title: string; footer?: string; children: ReactNode }) {
  const { colors, radius } = useTheme();
  const depth = useDepth();
  return (
    <View style={s.group}>
      <Text accessibilityRole="header" aria-level={2} style={[s.groupTitle, { color: colors.textMuted, fontFamily: fonts.body }]}>{title}</Text>
      <View style={[s.card, { backgroundColor: colors.surface, borderRadius: radius.plate, borderColor: colors.border, borderWidth: APPLE ? 0 : 1 }, APPLE && depth.card]}>{children}</View>
      {footer ? <Text style={[s.footer, { color: colors.textMuted, fontFamily: fonts.body }]}>{footer}</Text> : null}
    </View>
  );
}

/** Fila estilo «Ajustes» de iOS: icono en cuadrado de color, título y, a la derecha, un valor/control o una flecha. */
function Row({ symbol, glyph, color, title, onPress, first, children }: {
  symbol: SFSymbol; glyph: string; color: string; title: string; onPress?: () => void; first?: boolean; children?: ReactNode;
}) {
  const { colors } = useTheme();
  const body = (
    <>
      <View style={[s.iconBox, { backgroundColor: color }]}>
        <Icon symbol={symbol} glyph={glyph} size={16} color="#FFFFFF" />
      </View>
      <Text style={[s.rowTitle, { color: colors.text, fontFamily: fonts.body }]}>{title}</Text>
      {children}
      {onPress && <Icon symbol="chevron.right" glyph="›" size={13} color={colors.textMuted} weight="bold" />}
    </>
  );
  const style = [s.row, !first && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border }];
  return onPress ? (
    <PressableScale onPress={onPress} accessibilityRole="link" accessibilityLabel={title} scaleTo={0.98} style={style}>{body}</PressableScale>
  ) : (
    <View style={style}>{body}</View>
  );
}

/** Fila de opciones en cápsulas (una elegida, o varias con `multi`). */
function Chips({ label, options, selected, onToggle, multi = false }: { label: string; options: { id: string; label: string; swatch?: string }[]; selected: string[]; onToggle: (id: string) => void; multi?: boolean }) {
  const { colors } = useTheme();
  return (
    <View style={s.chipsBox}>
      <Text style={[s.rowTitle, { color: colors.text, fontFamily: fonts.body }]}>{label}</Text>
      <View style={s.chips} accessibilityRole={multi ? undefined : 'radiogroup'}>
        {options.map((o) => {
          const on = selected.includes(o.id);
          return (
            <PressableScale key={o.id} onPress={() => onToggle(o.id)} accessibilityRole={multi ? 'checkbox' : 'radio'} aria-checked={on} accessibilityLabel={o.label} scaleTo={0.96}
              style={[s.chip, { borderColor: on ? colors.focus : colors.border, backgroundColor: on ? colors.surfaceAlt : 'transparent' }]}>
              {o.swatch ? <View style={[s.swatch, { backgroundColor: o.swatch }]} /> : null}
              <Text style={{ color: colors.text, fontFamily: fonts.body, fontSize: fontSize.sm, fontWeight: on ? '700' : '500' }}>{o.label}</Text>
            </PressableScale>
          );
        })}
      </View>
    </View>
  );
}

/** Ajustes: país, datos, avisos, actualización y aviso legal agrupados (pestaña de la barra inferior en iPhone). */
function AppAjustes() {
  const { colors } = useTheme();
  const router = useRouter();
  const [country, setCountry] = useCountry();
  const ap = useAppearance();
  const [countryOpen, setCountryOpen] = useState(false);
  // Los avisos de gratis solo existen en la web con Push o, en nativo, como explicación; la actualización, solo en nativo.
  const [pushOk, setPushOk] = useState(Platform.OS !== 'web');
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    let alive = true;
    getPushState().then((st) => { if (alive) setPushOk(st !== 'unsupported'); });
    return () => { alive = false; };
  }, []);
  const [bg, setBg] = useState(false);
  const [bgNote, setBgNote] = useState<string | null>(null);
  useEffect(() => { if (bgSupported) void isBackgroundEnabled().then(setBg); }, []);
  const toggleBg = async (on: boolean) => {
    setBgNote(null);
    if (!on) { setBg(false); await disableBackground(); return; }
    const r = await enableBackground();
    if (r === 'granted') setBg(true);
    else setBgNote('Activa las notificaciones de Gangazo en los ajustes del móvil para recibir avisos.');
  };
  const [favAll, setFavAll] = useState(false);
  useEffect(() => {
    if (!APPLE) return;
    getAppStorage().getItem(FAV_ALERTS_KEY).then((v) => setFavAll(v === '1')).catch(() => {});
  }, []);
  const toggleFavAll = (on: boolean) => {
    setFavAll(on);
    void Promise.resolve(getAppStorage().setItem(FAV_ALERTS_KEY, on ? '1' : '0')).catch(() => {});
  };
  const testNotice = async () => {
    const ok = await sendTestNotification();
    setBgNote(ok ? 'Enviada: llegará en 8 segundos. Bloquea el móvil o sal de la app para verla.' : 'Activa las notificaciones de Gangazo en los ajustes del móvil para recibir avisos.');
  };
  const version = Constants.expoConfig?.version ?? '—';
  const upd = updateInfo();
  const [hud, setHud] = usePerfHud();
  const { favorites } = useFavorites();
  const { alerts } = useAlertList();
  useAndroidBack(() => { router.navigate({ pathname: '/', params: { fav: '0' } }); return true; });
  const { session } = useSession();
  const owned = useOwned();
  const tile = (n: number, label: string, symbol: SFSymbol, glyph: string, color: string, go: () => void) => (
    <PressableScale key={label} onPress={go} accessibilityRole="link" accessibilityLabel={`${label}: ${n}`} style={[s.stat, { backgroundColor: colors.surface }]}>
      <Icon symbol={symbol} glyph={glyph} size={18} color={color} />
      <Text style={[s.statNum, { color: colors.text, fontFamily: fonts.display }]}>{n}</Text>
      <Text style={[s.statLabel, { color: colors.textMuted, fontFamily: fonts.body }]}>{label}</Text>
    </PressableScale>
  );
  const shareApp = async () => {
    track('share_app');
    const message = appShareMessage();
    try {
      if (Platform.OS === 'web') {
        const nav = navigator as Navigator & { share?: (d: { title: string; text: string; url: string }) => Promise<void> };
        if (nav.share) await nav.share({ title: 'Gangazo', text: message, url: PUBLIC_BASE_URL });
        else await navigator.clipboard.writeText(message);
      } else {
        await Share.share({ message });
      }
    } catch {
      // cerró la hoja de compartir o no está disponible: sin aviso
    }
  };

  return (
    <ScrollView style={{ backgroundColor: colors.bg }} contentContainerStyle={[s.page, { paddingBottom: 48 + TAB_BAR_SPACE }]}>
      <Text accessibilityRole="header" style={[s.title, { color: colors.text, fontFamily: fonts.display }]}>Ajustes</Text>

      <View style={s.stats}>
        <View style={s.cell}>{tile(favorites.length, 'Favoritos', 'star.fill', '★', '#6C63FF', () => router.navigate({ pathname: '/', params: { fav: '1' } }))}</View>
        <View style={s.cell}>{tile(alerts.length, 'Avisos', 'bell.fill', '🔔', '#FF9F0A', () => router.push('/mis-listas'))}</View>
        <View style={s.cell}>{tile(owned.owned.length, 'Los tienes', 'checkmark.circle.fill', '✓', '#34C759', () => router.push('/mis-listas'))}</View>
      </View>

      {ACCOUNTS_ENABLED && (
        <Group title="Cuenta" footer="Opcional. Con una cuenta, tus favoritos, avisos y juegos que ya tienes se sincronizan entre dispositivos.">
          <Row first symbol="person.crop.circle.fill" glyph="☺" color="#6C63FF" title={session ? (session.email || 'Mi cuenta') : 'Iniciar sesión o crear cuenta'} onPress={() => router.push('/cuenta')} />
        </Group>
      )}

      {bgSupported && (
        <Group title={ANDROID ? 'Avisos en el móvil' : 'Avisos en el iPhone'} footer={bgNote ?? 'Te avisamos cuando un juego con aviso llega a tu precio y cuando hay uno gratis nuevo. El sistema decide cuándo comprobarlo: puede tardar horas y no es instantáneo.'}>
          <Row first symbol="bell.badge.fill" glyph="🔔" color="#FF3B30" title="Notificaciones de precio y gratis">
            <Switch value={bg} onValueChange={toggleBg} accessibilityLabel="Notificaciones de precio y gratis" />
          </Row>
          <Row symbol="paperplane.fill" glyph="➤" color="#6C63FF" title="Enviar una notificación de prueba" onPress={testNotice} />
        </Group>
      )}

      {APPLE && (
        <Group title="Favoritos" footer="Además de los avisos por juego: te avisamos si un favorito llega a su mínimo histórico o baja un 30 % o más, y cuando uno que esperabas sale a la venta. Requiere las notificaciones de arriba; se comprueban como mucho 8 favoritos cada vez.">
          <Row first symbol="star.circle.fill" glyph="★" color="#FF9F0A" title="Avisar de todos mis favoritos">
            <Switch value={favAll} onValueChange={toggleFavAll} accessibilityLabel="Avisar de todos mis favoritos" />
          </Row>
        </Group>
      )}

      {pushOk && Platform.OS === 'web' && (
        <Group title="Avisos de juegos gratis">
          <View style={s.padded}>
            <PushToggle />
          </View>
        </Group>
      )}

      <Group title="Tiendas">
        <Row first symbol="globe.europe.africa.fill" glyph="◍" color="#6C63FF" title="País y moneda">
          <CountrySelect value={country} onChange={setCountry} open={countryOpen} onOpenChange={setCountryOpen} />
        </Row>
      </Group>

      <Group title="Tiendas que consulto" footer="Las desmarcadas no se consultan ni salen en los resultados. Siempre queda al menos una.">
        <Chips multi label="Buscar en" selected={adapters.map((a) => a.id).filter((id) => !ap.hiddenStores.includes(id))}
          onToggle={(id) => {
            const hide = ap.hiddenStores.includes(id as never) ? ap.hiddenStores.filter((x) => x !== id) : [...ap.hiddenStores, id as never];
            if (hide.length < adapters.length) setAppearance({ hiddenStores: hide });
          }}
          options={adapters.map((a) => ({ id: a.id, label: STORE_NAMES[a.id] }))} />
      </Group>

      <Group title="Apariencia" footer={ACCOUNTS_ENABLED ? 'Se guarda en este dispositivo; con una cuenta, también se sincroniza.' : 'Se guarda en este dispositivo.'}>
        <Chips label="Tema" selected={[ap.scheme]} onToggle={(id) => setAppearance({ scheme: id as typeof ap.scheme })}
          options={[{ id: 'system', label: 'Sistema' }, { id: 'light', label: 'Claro' }, { id: 'dark', label: 'Oscuro' }]} />
        <Chips label="Color de acento" selected={[ap.accent]} onToggle={(id) => setAppearance({ accent: id as typeof ap.accent })}
          options={ACCENTS.map((a) => ({ id: a.id, label: a.label, swatch: a.id === 'default' ? undefined : a.light }))} />
        {Platform.OS === 'web' && (
          <Chips label="Tamaño de la interfaz" selected={[String(ap.textScale)]} onToggle={(id) => setAppearance({ textScale: Number(id) })}
            options={TEXT_SCALES.map((v) => ({ id: String(v), label: v === 1 ? 'Normal' : `${Math.round(v * 100)} %` }))} />
        )}
      </Group>

      <Group title="Novedades a tu gusto" footer="Filtra Novedades por el título, porque las tiendas no indican el género: acierta con sagas conocidas. Sin nada marcado se ve todo.">
        <Chips multi label="Géneros" selected={ap.topics} onToggle={(id) => setAppearance({ topics: ap.topics.includes(id as TopicId) ? ap.topics.filter((t) => t !== id) : [...ap.topics, id as TopicId] })}
          options={TOPICS.map((t) => ({ id: t.id, label: t.label }))} />
        <View style={s.chipsBox}>
          <Text style={[s.rowTitle, { color: colors.text, fontFamily: fonts.body }]}>Palabras propias</Text>
          <TextInput value={ap.words} onChangeText={(v) => setAppearance({ words: v })} placeholder="p. ej. souls, metroidvania" placeholderTextColor={colors.textMuted}
            accessibilityLabel="Palabras propias para filtrar Novedades" autoCapitalize="none" autoCorrect={false}
            style={[s.input, { color: colors.text, borderColor: colors.border, fontFamily: fonts.body }]} />
        </View>
      </Group>

      <Group title="Tus datos" footer={ACCOUNTS_ENABLED ? 'Se guarda en este dispositivo; con una cuenta, también se sincroniza.' : 'Todo se guarda solo en este dispositivo: favoritos, avisos y lo que ya tienes.'}>
        <Row first symbol="square.and.arrow.down.fill" glyph="⇩" color="#30D158" title="Importar biblioteca y lista de deseos" onPress={() => router.navigate({ pathname: '/', params: { fav: '1' } })} />
        <Row symbol="list.bullet" glyph="☰" color="#FF9F0A" title="Mis avisos y juegos que ya tengo" onPress={() => router.push('/mis-listas')} />
      </Group>

      <Group title="Aplicación">
        {Platform.OS !== 'web' && (
          <View style={s.padded}>
            <UpdateButton />
          </View>
        )}
        <Row first={Platform.OS === 'web'} symbol="questionmark.circle.fill" glyph="?" color="#6C63FF" title="Ver la guía de bienvenida" onPress={openGuide} />
        {Platform.OS === 'web' && <Row symbol="arrow.down.circle.fill" glyph="⇩" color="#30D158" title="Instalar la app (Android y iPhone)" onPress={() => router.push('/instalar')} />}
        {telegramChannelUrl() && <Row symbol="paperplane.fill" glyph="➤" color="#2AABEE" title="Canal de Telegram" onPress={() => { void Linking.openURL(telegramChannelUrl() as string); }} />}
        <Row symbol="info.circle.fill" glyph="i" color="#8E8E93" title="Versión">
          <Text style={{ color: colors.textMuted, fontFamily: fonts.body, fontSize: fontSize.sm }}>{version}</Text>
        </Row>
        {upd && (
          <Row symbol="arrow.triangle.2.circlepath" glyph="↻" color="#8E8E93" title="Actualización">
            <Text style={{ color: colors.textMuted, fontFamily: fonts.body, fontSize: fontSize.sm }}>{upd.id} · {upd.date}</Text>
          </Row>
        )}
        {Platform.OS !== 'web' && (
          <Row symbol="speedometer" glyph="⏱" color="#8E8E93" title="Medidor de rendimiento">
            <Switch value={hud} onValueChange={setHud} accessibilityLabel="Medidor de rendimiento" />
          </Row>
        )}
      </Group>

      {FEEDBACK_ENABLED && (
        <Group title="Ayúdanos a mejorar" footer="Cuéntanos un comentario, un error o una mejora. Lo revisamos para mejorar Gangazo.">
          <Row first symbol="bubble.left.fill" glyph="✎" color="#34C759" title="Enviar comentarios" onPress={() => router.push('/comentarios')} />
        </Group>
      )}

      <Group title="Corre la voz" footer="Si te sirve, compártela con quien compre juegos.">
        <Row first symbol="square.and.arrow.up.fill" glyph="↑" color="#6C63FF" title="Compartir Gangazo" onPress={shareApp} />
      </Group>

      <Group title="Legal">
        <Row first symbol="gift.fill" glyph="+" color="#30D158" title="Juegos gratis y cómo canjearlos" onPress={() => router.push('/gratis')} />
        <Row symbol="checkmark.shield.fill" glyph="✓" color="#30B0C7" title="Cómo comprobamos los precios" onPress={() => router.push('/metodo')} />
        <Row symbol="doc.text.fill" glyph="§" color="#5E5CE6" title="Aviso legal y privacidad" onPress={() => router.push('/legal')} />
        {CONTACT_EMAIL ? (
          <Row symbol="envelope.fill" glyph="✉" color="#64D2FF" title="Contacto" onPress={() => Linking.openURL(`mailto:${CONTACT_EMAIL}`)} />
        ) : null}
      </Group>
    </ScrollView>
  );
}

const s = StyleSheet.create({
  chipsBox: { padding: 14, gap: 10 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { minHeight: 36, borderWidth: 1, borderRadius: 999, paddingHorizontal: 12, flexDirection: 'row', alignItems: 'center', gap: 6 },
  swatch: { width: 12, height: 12, borderRadius: 6 },
  input: { minHeight: 40, borderWidth: 1, borderRadius: 10, paddingHorizontal: 12, fontSize: 15 },
  page: { width: '100%', maxWidth: 720, alignSelf: 'center', padding: GRID_PADDING },
  title: { fontSize: 34, lineHeight: 40, fontWeight: '800', letterSpacing: -0.9, marginTop: 8 },
  stats: { flexDirection: 'row', gap: 8, marginTop: 16 },
  cell: { flex: 1 },
  stat: { width: '100%', borderRadius: 14, paddingVertical: 12, alignItems: 'center', gap: 2 },
  statNum: { fontSize: 24, lineHeight: 28, fontWeight: '800' },
  statLabel: { fontSize: 12, fontWeight: '600' },
  group: { marginTop: 24 },
  groupTitle: { fontSize: fontSize.xs, fontWeight: '600', letterSpacing: 0.3, marginBottom: 8, marginLeft: 8, textTransform: 'uppercase' },
  card: { overflow: 'visible' },
  footer: { fontSize: fontSize.xs, lineHeight: 18, marginTop: 8, marginHorizontal: 8 },
  row: { width: '100%', flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 56, paddingHorizontal: 14, paddingVertical: 8 },
  iconBox: { width: 30, height: 30, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  rowTitle: { flex: 1, fontSize: fontSize.md, fontWeight: '500' },
  padded: { paddingHorizontal: 14, paddingVertical: 6 },
});

export default function Ajustes() {
  return WEB_APP ? <Page label="Ajustes" width="form"><AppAjustes /></Page> : <AppAjustes />;
}
