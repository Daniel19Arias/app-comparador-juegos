import { earlyScript, freeGamesPath } from '../src/features/earlyData';
import { epicQuery, PHONE_MAX } from '../src/lib/imageSize';
import { FREE_GAMES_LIMIT } from '../src/services/freeGames';
import { ScrollViewStyleReset } from 'expo-router/html';
import type { PropsWithChildren } from 'react';
import { ACCENTS, APPEARANCE_KEY } from '../src/features/appearanceCore';
import { WEB_CSS } from '../src/web/css';

/**
 * Documento HTML de la web (`output: "static"`). Aquí va solo lo COMÚN a todas las páginas; el título, la descripción, la
 * dirección canónica y Open Graph de cada ruta se ponen con `<Head>` en la propia pantalla (así no se duplican).
 * Antes esto vivía en `public/index.html`, que con salida estática Expo ya no usa.
 */
const RESET = "@font-face{font-family:'Archivo';font-style:normal;font-weight:400;font-display:swap;src:url(/fonts/archivo-400.woff2) format('woff2');unicode-range:U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+2000-206F,U+2074,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD}\n      @font-face{font-family:'Archivo';font-style:normal;font-weight:400;font-display:swap;src:url(/fonts/archivo-ext-400.woff2) format('woff2');unicode-range:U+0100-02AF,U+0304,U+0308,U+0329,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C0,U+2113,U+2C60-2C7F,U+A720-A7FF}\n      @font-face{font-family:'Archivo';font-style:normal;font-weight:600;font-display:swap;src:url(/fonts/archivo-600.woff2) format('woff2');unicode-range:U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+2000-206F,U+2074,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD}\n      @font-face{font-family:'Archivo';font-style:normal;font-weight:600;font-display:swap;src:url(/fonts/archivo-ext-600.woff2) format('woff2');unicode-range:U+0100-02AF,U+0304,U+0308,U+0329,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C0,U+2113,U+2C60-2C7F,U+A720-A7FF}\n      @font-face{font-family:'Archivo';font-style:normal;font-weight:700;font-display:swap;src:url(/fonts/archivo-700.woff2) format('woff2');unicode-range:U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+2000-206F,U+2074,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD}\n      @font-face{font-family:'Archivo';font-style:normal;font-weight:700;font-display:swap;src:url(/fonts/archivo-ext-700.woff2) format('woff2');unicode-range:U+0100-02AF,U+0304,U+0308,U+0329,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C0,U+2113,U+2C60-2C7F,U+A720-A7FF}\n      @font-face{font-family:'Archivo';font-style:normal;font-weight:800;font-display:swap;src:url(/fonts/archivo-800.woff2) format('woff2');unicode-range:U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+2000-206F,U+2074,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD}\n      @font-face{font-family:'Archivo';font-style:normal;font-weight:800;font-display:swap;src:url(/fonts/archivo-ext-800.woff2) format('woff2');unicode-range:U+0100-02AF,U+0304,U+0308,U+0329,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C0,U+2113,U+2C60-2C7F,U+A720-A7FF}\n      html,body{height:100%}\n      body{overflow:hidden;background:var(--bg)}\n      #root{display:flex;height:100%;flex:1;padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)}";

/**
 * Antes del primer pintado: tema y acento elegidos en Ajustes (si no, un parpadeo con los colores del sistema) y, si la dirección pide unos
 * resultados o los favoritos, se oculta la portada guardada, que no es lo que se ha pedido.
 */
const BOOT = `(function(){var r=document.documentElement;try{var a=JSON.parse(localStorage.getItem('${APPEARANCE_KEY}')||'{}');if(a.scheme==='light'||a.scheme==='dark')r.setAttribute('data-theme',a.scheme);var c=${JSON.stringify(Object.fromEntries(ACCENTS.filter((x) => x.light).map((x) => [x.id, [x.light, x.dark]])))}[a.accent];if(c){var d=a.scheme==='dark'||(a.scheme!=='light'&&matchMedia('(prefers-color-scheme: dark)').matches);r.style.setProperty('--accent-link',c[d?1:0]);r.style.setProperty('--accent-fill',c[0])}}catch(e){}if(location.pathname==='/'&&/[?&](q=.|fav=1)/.test(location.search))r.setAttribute('data-boot','')})()`;

const SW = "if('serviceWorker' in navigator&&location.protocol==='https:'){addEventListener('load',function(){navigator.serviceWorker.register('/sw.js').catch(function(){})})}";

/** El juego gratis y su portada se piden sin esperar a la aplicación (solo en la web nueva y con Supabase configurado). */
const SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL?.trim().replace(/\/+$/, '');
const SUPABASE_KEY = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY?.trim();
const EARLY = SUPABASE_URL && SUPABASE_KEY ? earlyScript(SUPABASE_URL, SUPABASE_KEY, freeGamesPath(FREE_GAMES_LIMIT), { phone: epicQuery('md'), wide: epicQuery('lg'), phoneMax: PHONE_MAX }) : null;

export default function Root({ children }: PropsWithChildren) {
  return (
    <html lang="es">
      <head>
        <meta charSet="utf-8" />
        <meta httpEquiv="X-UA-Compatible" content="IE=edge" />
        <meta name="viewport" content="width=device-width, initial-scale=1, shrink-to-fit=no" />
        <meta property="og:type" content="website" />
        <meta property="og:image" content="https://app-comparador-juegos.vercel.app/og.png?v=2" />
        <meta property="og:image:width" content="1200" />
        <meta property="og:image:height" content="630" />
        <meta property="og:image:alt" content="Gangazo: compara precios de videojuegos en Steam, Epic Games, GOG, Xbox, PlayStation y Nintendo" />
        <meta property="og:locale" content="es_ES" />
        <meta property="og:site_name" content="Gangazo" />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:image" content="https://app-comparador-juegos.vercel.app/og.png?v=2" />
        <meta name="color-scheme" content="dark light" />
        <meta name="theme-color" content="#FFFFFF" media="(prefers-color-scheme: light)" />
        <meta name="theme-color" content="#1C1C1E" media="(prefers-color-scheme: dark)" />
        <meta name="mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-title" content="Gangazo" />
        <meta name="apple-mobile-web-app-status-bar-style" content="default" />
        <link rel="manifest" href="/manifest.webmanifest" />
        <link rel="icon" href="/favicon.ico" sizes="32x32" />
        <link rel="icon" type="image/svg+xml" href="/icon.svg" />
        <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
        <link rel="preconnect" href="https://zykjsiyxdcupnduerwqm.supabase.co" crossOrigin="anonymous" />
        <link rel="preconnect" href="https://cdn.cloudflare.steamstatic.com" crossOrigin="anonymous" />
        <link rel="dns-prefetch" href="https://images.gog-statics.com" />
        <link rel="dns-prefetch" href="https://store-images.s-microsoft.com" />
        <link rel="dns-prefetch" href="https://cdn1.epicgames.com" />
        <link rel="preload" href="/fonts/archivo-400.woff2" as="font" type="font/woff2" crossOrigin="anonymous" />
        <link rel="preload" href="/fonts/archivo-800.woff2" as="font" type="font/woff2" crossOrigin="anonymous" />
        {EARLY && <script dangerouslySetInnerHTML={{ __html: EARLY }} />}
        <ScrollViewStyleReset />
        <style id="expo-reset" dangerouslySetInnerHTML={{ __html: RESET + WEB_CSS }} />
        <script dangerouslySetInnerHTML={{ __html: BOOT }} />
        <script defer src="/_vercel/insights/script.js" />
      </head>
      <body>
        {children}
        <script dangerouslySetInnerHTML={{ __html: SW }} />
        <noscript>Gangazo necesita JavaScript para consultar los precios de Steam, Epic Games, GOG, Xbox, PlayStation y Nintendo.</noscript>
      </body>
    </html>
  );
}
