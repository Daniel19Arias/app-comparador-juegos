import { useEffect, useMemo } from 'react';
import primeJson from '../../data/prime.json';
import { PushToggle } from '../components/PushToggle';
import { parsePrime, PRIME_REDEEM_NAMES, primeWhen } from '../features/prime';
import { REDEEM_SECTIONS } from '../features/redeem';
import { freeTitleTag } from '../features/seo';
import { useBoot } from './boot';
import { TextSections } from './Docs';
import { FreeCard, FreeSkeleton } from './FreeCard';
import { useFreeGames } from '../features/feeds';
import { Out } from './links';
import { RedeemDemo } from './RedeemDemo';
import { Cover, Message, Page, Section } from './ui';
import { useMounted } from './useMounted';

/** Juegos que se canjean con Amazon Prime. Depende del día: en el HTML guardado no sale. */
export function PrimeRows({ limit }: { limit?: number }) {
  const mounted = useMounted();
  const { games } = useMemo(() => (mounted ? parsePrime(primeJson, Date.now()) : { games: [] }), [mounted]);
  if (games.length === 0) return null;
  return (
    <ul className="rows" role="list">
      {games.slice(0, limit).map((g) => (
        <li key={g.key} className="row">
          <Cover className="thumb" title={g.title} size="sm" />
          <div className="grow"><h3 className="row-t">{g.title}</h3><p className="xs muted">{primeWhen(g)} · se canjea en {PRIME_REDEEM_NAMES[g.redeemOn]}</p></div>
        </li>
      ))}
    </ul>
  );
}

const CLAIM_URL = parsePrime(primeJson, 0).claimUrl;

/** Juegos gratis: los de ahora y cómo quedárselos. */
export function FreePage() {
  const { data, failed, retry } = useFreeGames();
  const boot = useBoot();
  const title = data ? freeTitleTag(data, Date.now()) : null;
  // «/gratis#canje» y «#prime»: la página se pinta tras cargar, así que el salto del navegador no llega.
  useEffect(() => {
    const id = window.location.hash.slice(1);
    if (id && !boot) document.getElementById(id)?.scrollIntoView();
  }, [boot]);
  return (
    <Page label="Juegos gratis" title={title ?? undefined}>
      <h1 className="h1">Juegos gratis y cómo canjearlos</h1>
      <p className="lead">Juegos de pago que una tienda regala por tiempo limitado. Una vez canjeados, se quedan en tu cuenta.</p>
      <p><a className="link" href="#canje">▶ Ver cómo se canjea</a></p>
      <div className="g-cols">
        <Section className="" title="Gratis hoy" sub="Gratis para todos, con una cuenta gratuita de la tienda.">
          {data === null && !failed && <><p className="vh" role="status">Comprobando el gratis de hoy…</p><FreeSkeleton /></>}
          {failed && <div className="card"><Message icon="wifi-off" level={3} alert title="No hemos podido comprobar el gratis de hoy" text="No sabemos si hay alguno ahora mismo."><button type="button" className="btn btn-p" onClick={retry}>Reintentar</button></Message></div>}
          {data?.length === 0 && <div className="card"><Message icon="gift" level={3} title="Ahora mismo no hay ningún juego gratis" text="Epic Games cambia sus regalos con frecuencia: vuelve a mirar más tarde." /></div>}
          {data?.map((g, i) => <FreeCard key={g.key} game={g} eager={i === 0} />)}
          {!boot && <div style={{ marginTop: 12, display: 'flex' }}><PushToggle /></div>}
        </Section>
        <div id="prime">
          <Section className="" title="Con Amazon Prime" sub="Solo para quien ya paga Prime.">
            <PrimeRows />
            <div className="acts-l"><Out className="btn btn-s" href={CLAIM_URL}>Canjear en Amazon</Out></div>
          </Section>
        </div>
      </div>
      <RedeemDemo />
      <details className="more-d w-text">
        <summary>Leer los pasos por escrito</summary>
        <TextSections sections={REDEEM_SECTIONS} />
      </details>
    </Page>
  );
}
