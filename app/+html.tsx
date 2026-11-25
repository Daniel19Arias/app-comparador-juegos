import { ScrollViewStyleReset } from 'expo-router/html';
import type { PropsWithChildren } from 'react';

/** Documento raíz solo para web: fuentes de Google (con fallback al sistema), fondo sin parpadeo y metadatos de PWA. */
export default function Root({ children }: PropsWithChildren) {
  return (
    <html lang="es">
      <head>
        <meta charSet="utf-8" />
        <meta httpEquiv="X-UA-Compatible" content="IE=edge" />
        <meta name="viewport" content="width=device-width, initial-scale=1, shrink-to-fit=no" />
        <title>Comparador de Juegos: compara precios en Steam, Epic, GOG y Xbox</title>
        <meta
          name="description"
          content="Busca un videojuego y compara su precio en Steam, Epic Games, GOG y Xbox. Ofertas del momento, juegos gratis e historial de precios."
        />
        <meta property="og:type" content="website" />
        <meta property="og:locale" content="es_ES" />
        <meta property="og:site_name" content="Comparador de Juegos" />
        <meta property="og:title" content="Comparador de Juegos" />
        <meta property="og:description" content="Compara el precio de cualquier videojuego entre tiendas y encuentra el más barato." />
        <meta name="twitter:card" content="summary" />
        <meta name="color-scheme" content="dark light" />
        <meta name="theme-color" content="#F3F4F7" media="(prefers-color-scheme: light)" />
        <meta name="theme-color" content="#0F1422" media="(prefers-color-scheme: dark)" />
        <link rel="manifest" href="/manifest.webmanifest" />
        <link rel="icon" type="image/svg+xml" href="/icon.svg" />
        <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Chakra+Petch:wght@600;700&family=Figtree:wght@400;600;700&display=swap"
        />
        <ScrollViewStyleReset />
        <style
          dangerouslySetInnerHTML={{
            __html: `body{background:#F3F4F7}@media (prefers-color-scheme:dark){body{background:#0F1422}}`,
          }}
        />
      </head>
      <body>
        {children}
        <noscript>Comparador de Juegos necesita JavaScript para buscar y comparar precios entre Steam, Epic, GOG y Xbox.</noscript>
      </body>
    </html>
  );
}
