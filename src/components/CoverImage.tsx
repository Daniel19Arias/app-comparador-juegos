import { useMemo, useState, type CSSProperties, type SyntheticEvent } from 'react';
import { coverSources, type CoverSize } from '../lib/imageSize';

/** Por debajo de esta proporción (carátulas verticales de Xbox, cuadradas de PlayStation y Nintendo), recortar a 460×215 cortaría el logotipo. */
const MIN_CROP_RATIO = 1.6;

const layer: CSSProperties = { position: 'absolute', inset: 0, width: '100%', height: '100%', display: 'block' };

/**
 * Web: portada con un <img> de verdad. Pide el tamaño justo a la CDN (`coverSources`), se carga al acercarse a la pantalla
 * y no se recorta si no es apaisada: se ve entera sobre un fondo desenfocado de la propia portada.
 * En nativo, `CoverImage.native.tsx`. Se monta con `key={uri}`: al cambiar de juego empieza de cero.
 */
export function CoverImage({ uri, size, eager = false, onLoad, onError }: { uri: string; size: CoverSize; /** Primera portada visible: sin carga diferida y con prioridad. */ eager?: boolean; onLoad: () => void; onError: () => void }) {
  const sources = useMemo(() => coverSources(uri, size), [uri, size]);
  const [index, setIndex] = useState(0);
  const [whole, setWhole] = useState(false);
  const src = sources[Math.min(index, sources.length - 1)];
  const fail = () => (index < sources.length - 1 ? setIndex(index + 1) : onError());
  const loaded = (e: SyntheticEvent<HTMLImageElement>) => {
    const { naturalWidth: w, naturalHeight: h } = e.currentTarget;
    setWhole(h > 1 && w / h < MIN_CROP_RATIO);
    onLoad();
  };
  return (
    <>
      {whole && <img src={src} alt="" aria-hidden="true" draggable={false} style={{ ...layer, objectFit: 'cover', filter: 'blur(14px) brightness(0.62)', transform: 'scale(1.25)' }} />}
      <img
        src={src}
        alt=""
        draggable={false}
        decoding="async"
        loading={eager ? 'eager' : 'lazy'}
        {...(eager ? { fetchpriority: 'high' } : {})}
        onLoad={loaded}
        onError={fail}
        style={{ ...layer, objectFit: whole ? 'contain' : 'cover' }}
      />
    </>
  );
}
