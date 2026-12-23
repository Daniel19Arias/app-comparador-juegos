import * as BackgroundFetch from 'expo-background-fetch';
import * as Notifications from 'expo-notifications';
import * as TaskManager from 'expo-task-manager';
import { Linking, Platform } from 'react-native';
import { loadAlerts } from '../features/alerts';
import { BG_ENABLED_KEY, NOTIFIED_KEY, parseSeen, planNotices } from '../features/bgNotify';
import { FAV_ALERTS_KEY } from '../features/favAlerts';
import { loadFavorites } from '../features/favorites';
import { loadCountry } from '../features/country';
import { formatMoney } from '../features/money';
import { isOwnedIn, loadOwned } from '../features/owned';
import { getAppStorage } from '../features/storage';
import { checkAlerts } from './alerts';
import { checkFavorites, checkLaunches } from './favAlerts';
import { fetchFreeGames } from './freeGames';

export type BgResult = 'granted' | 'denied' | 'unsupported';

const TASK = 'gangazo-bg-check';
// iOS decide cuándo ejecutarla: este es solo el mínimo que se pide (6 h).
const MIN_INTERVAL_S = 6 * 60 * 60;

export const bgSupported = true;

// Las notificaciones que llegan con la app abierta también se muestran.
Notifications.setNotificationHandler({
  handleNotification: async () => ({ shouldShowAlert: true, shouldPlaySound: false, shouldSetBadge: false }),
});

// Al tocar una notificación se abre su enlace (la tienda).
Notifications.addNotificationResponseReceivedListener((res) => {
  const url = res.notification.request.content.data?.url;
  if (typeof url === 'string' && /^https?:\/\//.test(url)) void Linking.openURL(url);
});

const CHANNEL = 'avisos';
/** Android 13 o posterior no enseña el permiso de notificaciones hasta que la app tiene un canal; iPhone no los usa. */
async function ensureChannel(): Promise<void> {
  if (Platform.OS !== 'android') return;
  await Notifications.setNotificationChannelAsync(CHANNEL, { name: 'Precios y juegos gratis', importance: Notifications.AndroidImportance.DEFAULT });
}

/** Comprueba avisos de precio y juegos gratis y notifica lo nuevo. Se ejecuta en segundo plano (y al activar). */
async function runCheck(): Promise<boolean> {
  const storage = getAppStorage();
  if ((await storage.getItem(BG_ENABLED_KEY)) !== '1') return false;
  const [country, alerts, owned, seenRaw] = await Promise.all([
    loadCountry(storage), loadAlerts(storage), loadOwned(storage), storage.getItem(NOTIFIED_KEY),
  ]);
  const favOn = (await storage.getItem(FAV_ALERTS_KEY)) === '1';
  const favs = favOn ? await loadFavorites(storage) : [];
  const [hits, free, favHits, launches] = await Promise.all([
    checkAlerts(alerts.filter((a) => !isOwnedIn(owned, a.key)), country),
    fetchFreeGames(),
    favOn ? checkFavorites(favs, owned, country) : Promise.resolve([]),
    favOn ? checkLaunches(favs, owned) : Promise.resolve([]),
  ]);
  const { notices, seen } = planNotices({ hits, free, seen: parseSeen(seenRaw), favHits, launches }, formatMoney);
  if (notices.length > 0) await ensureChannel();
  for (const n of notices) {
    await Notifications.scheduleNotificationAsync({ content: { title: n.title, body: n.body, data: { url: n.url } }, trigger: Platform.OS === 'android' ? { channelId: CHANNEL } : null });
  }
  await storage.setItem(NOTIFIED_KEY, JSON.stringify(seen));
  return notices.length > 0;
}

// Debe definirse al cargar el módulo (nivel superior), no dentro de un componente.
TaskManager.defineTask(TASK, async () => {
  try {
    return (await runCheck()) ? BackgroundFetch.BackgroundFetchResult.NewData : BackgroundFetch.BackgroundFetchResult.NoData;
  } catch {
    return BackgroundFetch.BackgroundFetchResult.Failed;
  }
});

async function register(): Promise<void> {
  if (await TaskManager.isTaskRegisteredAsync(TASK)) return;
  await BackgroundFetch.registerTaskAsync(TASK, { minimumInterval: MIN_INTERVAL_S, stopOnTerminate: false, startOnBoot: true });
}

export const isBackgroundEnabled = async (): Promise<boolean> => (await getAppStorage().getItem(BG_ENABLED_KEY)) === '1';

/** Pide permiso de notificaciones, registra la tarea y marca como vistos los gratis de ahora (solo avisa de lo que llegue después). */
export async function enableBackground(): Promise<BgResult> {
  await ensureChannel();
  const cur = await Notifications.getPermissionsAsync();
  const perm = cur.granted ? cur : await Notifications.requestPermissionsAsync();
  if (!perm.granted) return 'denied';
  const storage = getAppStorage();
  const seen = parseSeen(await storage.getItem(NOTIFIED_KEY));
  const free = await fetchFreeGames();
  await storage.setItem(NOTIFIED_KEY, JSON.stringify([...new Set([...seen, ...free.map((g) => `f|${g.key}`)])]));
  await storage.setItem(BG_ENABLED_KEY, '1');
  try { await register(); } catch { /* sin segundo plano en este dispositivo: sigue valiendo al abrir la app */ }
  return 'granted';
}

export async function disableBackground(): Promise<void> {
  await getAppStorage().setItem(BG_ENABLED_KEY, '0');
  try { if (await TaskManager.isTaskRegisteredAsync(TASK)) await BackgroundFetch.unregisterTaskAsync(TASK); } catch { /* ya estaba parada */ }
}

export async function registerIfEnabled(): Promise<void> {
  if (!(await isBackgroundEnabled())) return;
  try {
    await register();
    // Al abrir la app también se comprueba (iOS no garantiza la ejecución en segundo plano).
    await runCheck();
  } catch { /* nunca rompe el arranque */ }
}

/** Notificación local de prueba a los 8 s (da tiempo a bloquear el móvil o salir de la app). Pide permiso si falta. */
export async function sendTestNotification(): Promise<boolean> {
  await ensureChannel();
  const cur = await Notifications.getPermissionsAsync();
  const perm = cur.granted ? cur : await Notifications.requestPermissionsAsync();
  if (!perm.granted) return false;
  await Notifications.scheduleNotificationAsync({
    content: { title: 'Prueba de Gangazo', body: 'Así te avisaremos cuando un juego llegue a tu precio o haya uno gratis.' },
    trigger: { type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL, seconds: 8, ...(Platform.OS === 'android' ? { channelId: CHANNEL } : {}) },
  });
  return true;
}
