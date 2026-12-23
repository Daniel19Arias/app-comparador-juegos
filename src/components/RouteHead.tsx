import { Platform, StyleSheet, Text, View } from 'react-native';
import { usePathname } from 'expo-router';
import Head from 'expo-router/head';
import { SITE, metaForPath } from '../features/routeMeta';

const IMAGE_ALT = 'Gangazo: compara precios de videojuegos en Steam, Epic Games, GOG, Xbox, PlayStation y Nintendo';

/**
 * Etiquetas de `<head>` de cada ruta. Vive FUERA de la parte que solo se pinta en el navegador (ver `app/_layout.tsx`),
 * para que el HTML prerenderizado ya traiga título, descripción y dirección canónica de cada juego.
 */
export function RouteHead() {
  const m = metaForPath(usePathname());
  // En iOS/Android `Head` de Expo Router intenta indexar la pantalla (Spotlight) y exige un origen web: lanza el alert «Expo Head». El <head> solo sirve en web.
  if (Platform.OS !== 'web') return null;
  return (
    <Head>
      <title>{m.title}</title>
      <meta name="description" content={m.description} />
      <link rel="canonical" href={m.canonical} />
      <meta property="og:url" content={m.canonical} />
      <meta property="og:title" content={m.title} />
      <meta property="og:description" content={m.description} />
      <meta property="og:image" content={m.cover ?? `${SITE}/og.png?v=2`} />
      <meta property="og:image:width" content={m.cover ? '460' : '1200'} />
      <meta property="og:image:height" content={m.cover ? '215' : '630'} />
      <meta property="og:image:alt" content={m.cover ? `Portada de ${m.h1}` : IMAGE_ALT} />
      <meta name="twitter:image" content={m.cover ?? `${SITE}/og.png?v=2`} />
      {m.noindex ? <meta name="robots" content="noindex" /> : null}
      {m.canonical === `${SITE}/` && m.h1.startsWith('Gangazo:') ? (
        <script type="application/ld+json">
          {JSON.stringify({ '@context': 'https://schema.org', '@type': 'WebSite', name: 'Gangazo', url: `${SITE}/`, inLanguage: 'es', potentialAction: { '@type': 'SearchAction', target: `${SITE}/?q={search_term_string}`, 'query-input': 'required name=search_term_string' } })}
        </script>
      ) : null}
    </Head>
  );
}

/** Contenido mínimo del HTML prerenderizado (oculto a la vista): titular y descripción para buscadores y sin JavaScript. */
export function SeoFallback() {
  const m = metaForPath(usePathname());
  if (Platform.OS !== 'web') return null;
  return (
    <View style={s.hidden}>
      <Text accessibilityRole="header" aria-level={1}>{m.h1}</Text>
      <Text>{m.description}</Text>
    </View>
  );
}

const s = StyleSheet.create({
  hidden: { position: 'absolute', width: 1, height: 1, overflow: 'hidden' },
});
