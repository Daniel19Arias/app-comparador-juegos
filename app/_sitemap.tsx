// Sustituye la página de depuración `/_sitemap` de expo-router (lista todas las rutas): en la web publicada sale la 404.
// El sitemap real para buscadores es /sitemap.xml (scripts/sitemap.ts).
export { default, generateMetadata } from './+not-found';
