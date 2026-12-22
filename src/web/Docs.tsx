import { FEEDBACK_ENABLED } from '../features/accountsConfig';
import * as install from '../features/install';
import { CONTACT_EMAIL, LEGAL_SECTIONS } from '../features/legal';
import { METHOD_SECTIONS } from '../features/method';
import { allGames } from '../features/staticGames';
import { A, gameHref, Out } from './links';
import { Page, Section } from './ui';

/** Apartado de una página de texto: párrafos y, si los hay, pasos numerados. */
export interface TextSection { title: string; body?: string[]; steps?: string[]; note?: string }

export function TextSections({ sections }: { sections: TextSection[] }) {
  return (
    <>
      {sections.map((x) => (
        <section key={x.title} className="doc">
          <h2 className="h2">{x.title}</h2>
          {x.body?.map((p) => <p key={p} className="p">{p}</p>)}
          {x.steps && <ol className="steps">{x.steps.map((p) => <li key={p}><span>{p}</span></li>)}</ol>}
          {x.note && <p className="p muted">{x.note}</p>}
        </section>
      ))}
    </>
  );
}

export function MethodPage() {
  return (
    <Page label="Cómo comprobamos los precios" width="text">
      <h1 className="h1">Cómo comprobamos los precios</h1>
      <TextSections sections={METHOD_SECTIONS} />
      <p className="p">¿Ves un precio mal? {FEEDBACK_ENABLED ? <A className="link" href="/comentarios">Avísanos</A> : CONTACT_EMAIL && <a className="link" href={`mailto:${CONTACT_EMAIL}`}>Avísanos</a>}</p>
    </Page>
  );
}

export function LegalPage() {
  return (
    <Page label="Aviso legal y privacidad" width="text">
      <h1 className="h1">Aviso legal y privacidad</h1>
      <TextSections sections={LEGAL_SECTIONS} />
      {CONTACT_EMAIL && <p className="p">Contacto: <a className="link" href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a></p>}
    </Page>
  );
}

export function InstallPage() {
  return (
    <Page label="Instalar la app" width="text">
      <h1 className="h1">Instalar Gangazo</h1>
      <p className="lead">{install.INSTALL_FOOT}</p>
      {install.INSTALL_SECTIONS.map((x) => (
        <section key={x.title} className="doc">
          <h2 className="h2">{x.title}</h2>
          <p className="p">{x.intro}</p>
          <ol className="steps">{x.steps.map((p) => <li key={p}><span>{p}</span></li>)}</ol>
          {x.note && <p className="p muted">{x.note}</p>}
        </section>
      ))}
      <section className="doc">
        <h2 className="h2">Archivo para Android (APK)</h2>
        <p className="p">{install.APK_NOTE}</p>
        <div className="acts-l"><Out className="btn btn-s" href={install.APK_URL}>Descargar el APK (Android)</Out></div>
      </section>
      <section className="doc faq">
        <details>
          <summary><h2 className="h3">Archivo para iPhone (avanzado, con ordenador)</h2></summary>
          <p>{install.IPA_INTRO}</p>
          <ol className="steps" style={{ paddingBottom: 14 }}>{install.IPA_STEPS.map((p) => <li key={p}><span>{p}</span></li>)}</ol>
          {install.IPA_NOTES.map((p) => <p key={p}>{p}</p>)}
          <div className="acts-l" style={{ marginTop: 0 }}><Out className="btn btn-s" href={install.IPA_URL}>Descargar el archivo para iPhone (.ipa)</Out></div>
        </details>
      </section>
    </Page>
  );
}

export function NotFoundPage() {
  return (
    <Page label="No encontramos esta página" width="text" title="Página no encontrada | Gangazo">
      <h1 className="h1">No encontramos esta página</h1>
      <p className="lead">Puede que la dirección esté mal escrita o que la página ya no exista.</p>
      <div className="acts-l" style={{ marginTop: 24 }}><A className="btn btn-p" href="/">Ir al inicio</A><A className="btn btn-s" href="/ofertas">Ver mejores ofertas</A></div>
    </Page>
  );
}

const collator = new Intl.Collator('es', { sensitivity: 'base', numeric: true });
const LETTERS = (() => {
  const by = new Map<string, { key: string; title: string }[]>();
  for (const g of [...allGames()].sort((a, b) => collator.compare(a.title, b.title))) {
    const first = g.key.charAt(0);
    const letter = /[a-z]/.test(first) ? first.toUpperCase() : '0-9';
    by.set(letter, [...(by.get(letter) ?? []), g]);
  }
  return [...by];
})();

/** Índice de todos los juegos con ficha: para encontrarlos de un vistazo y para que los buscadores lleguen a ellos. */
export function GamesPage() {
  return (
    <Page label="Todos los juegos">
      <h1 className="h1">Todos los juegos</h1>
      <p className="lead">Los {allGames().length} juegos que seguimos, de la A a la Z. Si no ves el tuyo, búscalo: consultamos las tiendas en el momento.</p>
      <nav className="stores" aria-label="Letras">{LETTERS.map(([l]) => <a key={l} className="chip" href={`#letra-${l}`}>{l}</a>)}</nav>
      {LETTERS.map(([l, games]) => (
        <section key={l} className="sec" id={`letra-${l}`} aria-label={l} style={{ marginTop: 32 }}>
          <h2 className="h2">{l}</h2>
          <ul className="cols3" role="list" style={{ marginTop: 8 }}>{games.map((g) => <li key={g.key}><A href={gameHref(g.key)}>{g.title}</A></li>)}</ul>
        </section>
      ))}
    </Page>
  );
}

/** Enlaces fijos a los juegos más buscados (en la portada). */
export function PopularGames() {
  return (
    <Section title="Juegos populares" more={{ href: '/juegos', text: 'Todos los juegos' }}>
      <ul className="stores" role="list" style={{ marginTop: 0 }}>
        {allGames().slice(1, 15).map((g) => <li key={g.key}><A className="chip" href={gameHref(g.key)}>{g.title}</A></li>)}
      </ul>
    </Section>
  );
}

