import { freeReminder } from '../features/calendar';
import { CalendarButton } from './CalendarButton';
import { PHONE_MAX } from '../lib/imageSize';
import type { FreeGame } from '../features/freeGames';
import { endsAtText } from '../features/freshness';
import { formatMoney } from '../features/money';
import { freeShareParts, type SharePart } from '../features/shareLinks';
import { shareMessage, telegramShareUrl, whatsappUrl } from '../features/shareLinks';
import { track } from '../services/track';
import { STORE_NAMES } from '../theme/stores';
import { Logo } from './icons';
import { Out } from './links';
import { Cover, Was } from './ui';

/** Compartir por WhatsApp y Telegram: abren la app con el texto escrito; el chat lo elige la persona. */
export function ShareButtons({ part, what, small = false }: { part: SharePart; what: string; small?: boolean }) {
  const cls = small ? 'btn btn-s btn-m btn-i above' : 'btn btn-s btn-l btn-i';
  return (
    <>
      <Out className={cls} href={whatsappUrl(shareMessage(part))} aria-label={`Compartir ${what} por WhatsApp`} onClick={() => track('share_game')}><Logo name="whatsapp" /></Out>
      <Out className={cls} href={telegramShareUrl(part.url, part.text)} aria-label={`Compartir ${what} por Telegram`} onClick={() => track('share_game')}><Logo name="telegram" /></Out>
    </>
  );
}

/**
 * Un juego que una tienda regala ahora. Precio habitual y fecha de fin, solo si la tienda los da. `compact`: en una fila (el segundo y
 * siguientes, si hay varios a la vez).
 */
export function FreeCard({ game, compact = false, eager = false }: { game: FreeGame; compact?: boolean; eager?: boolean }) {
  const now = Date.now();
  const store = STORE_NAMES[game.store];
  const ends = endsAtText(game.endsAt, now);
  const before = game.regularPrice != null && game.currency ? formatMoney(game.regularPrice, game.currency) : null;
  const part = freeShareParts(game.title, game.store, game.endsAt, now, undefined, game);
  const info = (
    <div>
      <h3 className={compact ? 'row-t' : 'h2'}>{game.title}</h3>
      <p className="sm muted">{store} · <span className="b">Gratis</span>{before && <> · <Was>{before}</Was></>}</p>
      {ends && <p className="sm b">{ends}</p>}
      {!compact && <p className="xs muted">Necesitas una cuenta gratuita de {store}.</p>}
    </div>
  );
  const reminder = freeReminder(game, store, now);
  const redeem = (large: boolean) => <Out className={large ? 'btn btn-p btn-l' : 'btn btn-p btn-m'} href={game.url} aria-label={`Canjear ${game.title} gratis en ${store}`}>Canjear en {store}</Out>;
  if (compact) {
    return (
      <article className="card free free-r">
        <Cover className="thumb" uri={game.imageUrl} title={game.title} size="sm" />
        <div className="grow">{info}</div>
        {redeem(false)}
      </article>
    );
  }
  return (
    <article className="card free">
      <div className="free-i">
        {/* La tarjeta solo se pinta en el navegador: la anchura se puede mirar aquí (igual que la precarga de la cabecera). */}
        <Cover uri={game.imageUrl} title={game.title} size={typeof window !== 'undefined' && window.innerWidth <= PHONE_MAX ? 'md' : 'lg'} eager={eager} />
        {info}
        <div className="free-a">{redeem(true)}<span className="xs muted">Compartir</span><ShareButtons part={part} what={game.title} /></div>
        {reminder && <div className="free-c"><CalendarButton event={reminder} text="Recordármelo antes de que acabe" label={`Añadir al calendario un aviso antes de que acabe el regalo de ${game.title}`} /></div>}
      </div>
    </article>
  );
}

/** Hueco de la tarjeta mientras se comprueba qué hay gratis. */
export function FreeSkeleton() {
  return (
    <div className="card free" aria-hidden="true">
      <div className="free-i">
        <div className="cover sk" />
        <div>
          <div className="sk" style={{ width: '70%', height: 24, margin: '3px 0' }} />
          <div className="sk sk-t" style={{ width: '45%' }} />
          <div className="sk sk-t" style={{ width: '55%' }} />
        </div>
        <div className="sk" style={{ height: 52, borderRadius: 999 }} />
      </div>
    </div>
  );
}
