import { useEffect } from 'react';
import { Linking, Platform } from 'react-native';
import { useRouter } from 'expo-router';
import { ACCOUNTS_ENABLED } from '../features/accountsConfig';
import { acceptSessionFromUrl } from '../services/auth';
import { startSync, syncNow } from '../services/sync';

// La URL con la que se abrió la web, leída ANTES de que el enrutador la normalice (puede perder el fragmento `#access_token=…`).
const INITIAL_WEB_URL = Platform.OS === 'web' && typeof window !== 'undefined' ? window.location.href : null;

/**
 * Arranca la sincronización de la cuenta y recoge la vuelta del acceso con Google
 * (web: fragmento `#access_token=…` en la URL; nativo: enlace profundo `comparadorjuegos://cuenta#…`).
 * No hace nada si las cuentas están apagadas.
 */
export function AccountLinks() {
  const router = useRouter();
  useEffect(() => {
    if (!ACCOUNTS_ENABLED) return;
    startSync();
    const handle = async (url: string | null) => {
      if (!url || !url.includes('access_token=')) return;
      if (await acceptSessionFromUrl(url)) {
        if (Platform.OS === 'web' && typeof window !== 'undefined') window.history.replaceState(null, '', window.location.pathname);
        await syncNow();
        router.replace('/cuenta');
      }
    };
    if (Platform.OS === 'web') {
      void handle(INITIAL_WEB_URL);
      return;
    }
    void Linking.getInitialURL().then(handle);
    const sub = Linking.addEventListener('url', (e) => void handle(e.url));
    return () => sub.remove();
  }, [router]);
  return null;
}
