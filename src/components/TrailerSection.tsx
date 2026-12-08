import { createElement, useEffect, useRef, useState } from 'react';
import { View, Text, Pressable, Image, Linking, Platform, StyleSheet } from 'react-native';
import { fetchTrailer } from '../services/trailer';
import type { Trailer } from '../features/trailer';
import { useTheme, fonts, fontSize } from '../theme/tokens';

const HLS_JS = 'https://cdn.jsdelivr.net/npm/hls.js@1.5.17/dist/hls.min.js';

type HlsCtor = { new (): { loadSource(s: string): void; attachMedia(v: HTMLVideoElement): void; on(e: string, cb: (...a: unknown[]) => void): void; destroy(): void }; isSupported(): boolean; Events: { ERROR: string } };

let hlsLoading: Promise<HlsCtor | null> | null = null;
/** hls.js solo se descarga al pulsar play (Safari/iOS reproducen HLS sin él). */
function loadHls(): Promise<HlsCtor | null> {
  const w = window as unknown as { Hls?: HlsCtor };
  if (w.Hls) return Promise.resolve(w.Hls);
  hlsLoading ??= new Promise((resolve) => {
    const el = document.createElement('script');
    el.src = HLS_JS;
    el.async = true;
    el.onload = () => resolve(w.Hls ?? null);
    el.onerror = () => { hlsLoading = null; resolve(null); };
    document.head.appendChild(el);
  });
  return hlsLoading;
}

/** Reproductor web: HLS nativo si el navegador puede; si no, hls.js. Devuelve la función de limpieza. */
function attach(video: HTMLVideoElement, t: Trailer, onFail: () => void): () => void {
  if (t.kind !== 'hls' || video.canPlayType('application/vnd.apple.mpegurl')) {
    video.src = t.src;
    video.addEventListener('error', onFail, { once: true });
    void video.play().catch(() => {});
    return () => {};
  }
  let dead = false;
  let hls: InstanceType<HlsCtor> | null = null;
  void loadHls().then((Hls) => {
    if (dead) return;
    if (!Hls || !Hls.isSupported()) return onFail();
    hls = new Hls();
    hls.on(Hls.Events.ERROR, (_e, data) => { if ((data as { fatal?: boolean } | undefined)?.fatal) onFail(); });
    hls.loadSource(t.src);
    hls.attachMedia(video);
    void video.play().catch(() => {});
  });
  return () => { dead = true; hls?.destroy(); };
}

function WebPlayer({ trailer, title, steamUrl }: { trailer: Trailer; title: string; steamUrl: string }) {
  const { colors, radius } = useTheme();
  const [playing, setPlaying] = useState(false);
  const [failed, setFailed] = useState(false);
  const ref = useRef<HTMLVideoElement | null>(null);
  useEffect(() => {
    if (!playing || failed || !ref.current) return;
    return attach(ref.current, trailer, () => setFailed(true));
  }, [playing, failed, trailer]);
  const link = { color: colors.focus, textDecorationLine: 'underline' as const, fontFamily: fonts.body, fontSize: fontSize.sm, fontWeight: '600' as const };
  if (failed) {
    return (
      <Pressable onPress={() => Linking.openURL(steamUrl)} accessibilityRole="link" accessibilityLabel={`Ver el tráiler de ${title} en Steam`} style={s.link}>
        <Text style={link}>No se pudo reproducir aquí. Ver el tráiler en Steam</Text>
      </Pressable>
    );
  }
  if (!playing) {
    return (
      <Pressable onPress={() => setPlaying(true)} accessibilityRole="button" accessibilityLabel={`Reproducir el tráiler de ${title}`} style={[s.box, { borderRadius: radius.cover, backgroundColor: '#000' }]}>
        {trailer.poster ? <Image source={{ uri: trailer.poster }} resizeMode="cover" style={s.fill} /> : null}
        <View style={s.center}><Text style={s.play}>Reproducir tráiler</Text></View>
      </Pressable>
    );
  }
  return createElement('video', {
    ref,
    controls: true,
    playsInline: true,
    poster: trailer.poster ?? undefined,
    'aria-label': `Tráiler de ${title}`,
    style: { width: '100%', maxHeight: 480, aspectRatio: '16 / 9', background: '#000', borderRadius: radius.cover, display: 'block' },
  });
}

/** Tráiler del juego (de Steam). Web: reproductor bajo demanda; nativo: enlace que abre el vídeo. Sin tráiler no se muestra nada. */
export function TrailerSection({ steamAppId, title }: { steamAppId: string | null; title: string }) {
  const { colors, radius } = useTheme();
  const [trailer, setTrailer] = useState<Trailer | null>(null);
  useEffect(() => {
    setTrailer(null);
    if (!steamAppId) return;
    const ctrl = new AbortController();
    fetchTrailer(steamAppId, ctrl.signal).then((t) => { if (!ctrl.signal.aborted) setTrailer(t); });
    return () => ctrl.abort();
  }, [steamAppId]);
  if (!trailer || !steamAppId) return null;
  const steamUrl = `https://store.steampowered.com/app/${steamAppId}`;
  return (
    <View>
      <Text accessibilityRole="header" style={[s.h2, { color: colors.text, fontFamily: fonts.display }]}>Tráiler</Text>
      {Platform.OS === 'web' ? (
        <WebPlayer trailer={trailer} title={title} steamUrl={steamUrl} />
      ) : (
        <Pressable onPress={() => Linking.openURL(trailer.src)} accessibilityRole="link" accessibilityLabel={`Ver el tráiler de ${title}`}>
          {trailer.poster ? <Image source={{ uri: trailer.poster }} style={{ width: '100%', aspectRatio: 16 / 9, borderRadius: radius.cover }} /> : null}
          <Text style={{ color: colors.focus, textDecorationLine: 'underline', fontFamily: fonts.body, fontSize: fontSize.sm, fontWeight: '600', marginTop: 8 }}>Ver el tráiler</Text>
        </Pressable>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  h2: { fontSize: fontSize.lg, fontWeight: '800', marginTop: 28, marginBottom: 8 },
  box: { width: '100%', aspectRatio: 16 / 9, maxHeight: 480, overflow: 'hidden', justifyContent: 'center', alignItems: 'center' },
  fill: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, opacity: 0.85 },
  center: { alignItems: 'center' },
  play: { color: '#fff', fontFamily: fonts.body, fontSize: fontSize.md, fontWeight: '700', textDecorationLine: 'underline' },
  link: { minHeight: 44, justifyContent: 'center', alignSelf: 'flex-start' },
});
