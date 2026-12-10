import { Children, isValidElement, type PropsWithChildren, type ReactNode } from 'react';
import { useServerDocumentContext } from 'expo-router/html';

/**
 * Cabecera HTML común de la web (solo se usa con `web.output: "static"`; en nativo no existe).
 * Título, descripción, canonical y og:title/og:url de cada página salen del `generateMetadata` de su ruta
 * (`pageMetadata`, src/features/seo.ts) y llegan en `headNodes`. Aquí va lo que es igual en todas.
 * `bodyNodes` trae el script del bundle: no quitarlo. De `headNodes` se quita la hoja de react-native-web (~26 KB por
 * página): el cuerpo no se prerenderiza (ver app/_layout.tsx) y react-native-web crea la suya en el navegador.
 */

const withoutRnwStyles = (nodes: ReactNode) =>
  Children.toArray(nodes).filter((n) => !(isValidElement<{ id?: string }>(n) && n.type === 'style' && n.props.id === 'react-native-stylesheet'));

// Fuentes autoalojadas (Archivo latin + latin-ext, 400/600/700/800): sin peticiones a Google Fonts (RGPD).
const LATIN = 'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+2000-206F,U+2074,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD';
const LATIN_EXT = 'U+0100-02AF,U+0304,U+0308,U+0329,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C0,U+2113,U+2C60-2C7F,U+A720-A7FF';
const face = (w: number, ext: boolean) =>
  `@font-face{font-family:'Archivo';font-style:normal;font-weight:${w};font-display:swap;src:url(/fonts/archivo-${ext ? 'ext-' : ''}${w}.woff2) format('woff2');unicode-range:${ext ? LATIN_EXT : LATIN}}`;
const CSS =
  [400, 600, 700, 800].map((w) => face(w, false) + face(w, true)).join('') +
  'html,body{height:100%}body{overflow:hidden;background:#F2F2F0}' +
  '#root{display:flex;height:100%;flex:1;padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)}' +
  '@media (prefers-color-scheme:dark){body{background:#111111}}';

const SW = "if('serviceWorker' in navigator&&location.protocol==='https:'){addEventListener('load',function(){navigator.serviceWorker.register('/sw.js').catch(function(){})})}";

export default function Root({ children }: PropsWithChildren) {
  const { htmlAttributes, bodyAttributes, headNodes, bodyNodes } = useServerDocumentContext();
  return (
    <html lang="es" {...htmlAttributes}>
      <head>
        <meta charSet="utf-8" />
        <meta httpEquiv="X-UA-Compatible" content="IE=edge" />
        <meta name="viewport" content="width=device-width, initial-scale=1, shrink-to-fit=no" />
        <meta property="og:type" content="website" />
        <meta property="og:image" content="https://app-comparador-juegos.vercel.app/og.png" />
        <meta property="og:image:width" content="1200" />
        <meta property="og:image:height" content="630" />
        <meta property="og:image:alt" content="Comparador de Juegos: compara precios en Steam, Epic, GOG, Xbox y PlayStation" />
        <meta property="og:locale" content="es_ES" />
        <meta property="og:site_name" content="Comparador de Juegos" />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:image" content="https://app-comparador-juegos.vercel.app/og.png" />
        <meta name="color-scheme" content="dark light" />
        <meta name="theme-color" content="#F2F2F0" media="(prefers-color-scheme: light)" />
        <meta name="theme-color" content="#111111" media="(prefers-color-scheme: dark)" />
        <meta name="mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-title" content="Comparador" />
        <meta name="apple-mobile-web-app-status-bar-style" content="default" />
        <link rel="manifest" href="/manifest.webmanifest" />
        <link rel="icon" type="image/svg+xml" href="/icon.svg" />
        <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
        <link rel="preconnect" href="https://zykjsiyxdcupnduerwqm.supabase.co" crossOrigin="anonymous" />
        <link rel="preconnect" href="https://cdn.cloudflare.steamstatic.com" crossOrigin="anonymous" />
        <link rel="dns-prefetch" href="https://images.gog-statics.com" />
        <link rel="dns-prefetch" href="https://store-images.s-microsoft.com" />
        <link rel="dns-prefetch" href="https://cdn1.epicgames.com" />
        <link rel="preload" href="/fonts/archivo-400.woff2" as="font" type="font/woff2" crossOrigin="anonymous" />
        <link rel="preload" href="/fonts/archivo-800.woff2" as="font" type="font/woff2" crossOrigin="anonymous" />
        <style id="expo-reset" dangerouslySetInnerHTML={{ __html: CSS }} />
        {withoutRnwStyles(headNodes)}
      </head>
      <body {...bodyAttributes}>
        {children}
        {bodyNodes}
        <script dangerouslySetInnerHTML={{ __html: SW }} />
        <noscript>Comparador de Juegos necesita JavaScript para buscar y comparar precios entre Steam, Epic, GOG, Xbox y PlayStation.</noscript>
      </body>
    </html>
  );
}
