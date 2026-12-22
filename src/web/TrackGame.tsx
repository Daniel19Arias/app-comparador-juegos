import { useEffect, useState } from 'react';
import { getAppStorage } from '../features/storage';
import { addRequested, loadRequested } from '../features/tracking';
import { requestTracking } from '../services/tracking';

type State = 'idle' | 'sending' | 'done' | 'full' | 'rate' | 'error';
const TEXT: Partial<Record<State, string>> = {
  done: 'Pedido. Empezaremos a guardar su historial en la próxima revisión de precios.',
  full: 'Ahora mismo no aceptamos más juegos nuevos. Inténtalo más adelante.',
  rate: 'Has pedido demasiados juegos hoy. Inténtalo mañana.',
  error: 'No se ha podido enviar. Inténtalo de nuevo.',
};

/** Juego sin historial: se puede pedir que empecemos a guardarlo. */
export function TrackGame({ gameKey, title }: { gameKey: string; title: string }) {
  const [state, setState] = useState<State>('idle');
  useEffect(() => {
    let alive = true;
    setState('idle');
    void loadRequested(getAppStorage()).then((list) => { if (alive && list.includes(gameKey)) setState('done'); });
    return () => { alive = false; };
  }, [gameKey]);
  const send = async () => {
    setState('sending');
    const r = await requestTracking(title);
    if (r === 'ok') void addRequested(getAppStorage(), gameKey);
    setState(r === 'ok' ? 'done' : r === 'full' || r === 'rate' ? r : 'error');
  };
  return (
    <div style={{ marginTop: 12 }}>
      <p className="sm muted">Aún no tenemos historial de este juego. Guardamos un punto cada vez que cambia el precio, solo de los juegos que seguimos.</p>
      {state !== 'done' && <div className="acts-l"><button type="button" className="btn btn-s btn-m" disabled={state === 'sending'} aria-label={`Seguir el precio de ${title}`} onClick={send}>{state === 'sending' ? 'Enviando…' : 'Seguir el precio'}</button></div>}
      <p className="sm b" role="status" style={{ marginTop: 8 }}>{TEXT[state] ?? ''}</p>
    </div>
  );
}
