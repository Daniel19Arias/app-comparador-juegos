import { useId, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { useRouter } from 'expo-router';
import trackedJson from '../../data/tracked-games.json';
import { POPULAR, suggest } from '../features/suggest';
import { MIN_QUERY } from '../features/useGameSearch';
import { useRecentSearches } from '../features/useStoredState';
import { Ico } from './icons';
import { searchHref } from './links';
import { useSearchBridge } from './searchBridge';

const CATALOG: string[] = (trackedJson as { games: string[] }).games;

/**
 * Buscador con sugerencias, manejable con el teclado (flechas, Intro, Escape). En la página de resultados lo que se teclea busca en
 * directo (`searchBridge`); en las demás, Intro abre los resultados. Es un formulario de verdad: funciona antes de cargar el JavaScript.
 * `large`: el de la portada, con su botón «Buscar mi juego».
 */
export function SearchBox({ large = false }: { large?: boolean }) {
  const router = useRouter();
  const bridge = useSearchBridge();
  const live = large ? null : bridge;
  const [draft, setDraft] = useState('');
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const input = useRef<HTMLInputElement>(null);
  const listId = useId();
  const { recent, clear } = useRecentSearches();
  const text = live ? live.text : draft;
  // Con resultados en directo debajo, las sugerencias solo estorbarían: salen con el cuadro vacío.
  const items = useMemo(() => (open && (!live || text.trim().length < MIN_QUERY) ? suggest(text, recent, CATALOG, undefined, POPULAR) : []), [open, live, text, recent]);
  const expanded = items.length > 0;
  const optionId = (i: number) => `${listId}-${i}`;

  const write = (value: string) => {
    if (live) live.setText(value);
    else setDraft(value);
    setActive(-1);
    setOpen(true);
  };
  const go = (value: string) => {
    const query = value.trim();
    setOpen(false);
    setActive(-1);
    if (query.length < MIN_QUERY) {
      input.current?.focus();
      return;
    }
    if (window.matchMedia('(pointer: coarse)').matches) input.current?.blur(); // cierra el teclado del móvil
    if (live) live.submit(query);
    else {
      setDraft('');
      router.push(searchHref(query) as never);
    }
  };
  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'Escape' && expanded) {
      e.preventDefault();
      setOpen(false);
      setActive(-1);
    } else if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && expanded) {
      e.preventDefault();
      const step = e.key === 'ArrowDown' ? 1 : -1;
      setActive((i) => (i + step + items.length + (i < 0 && step < 0 ? 1 : 0)) % items.length);
    } else if (e.key === 'ArrowDown') setOpen(true);
  };

  return (
    <form
      role="search"
      action="/"
      method="get"
      className={large ? 'sb sb-l' : 'sb'}
      // Al salir del buscador entero (no solo del cuadro): así «Borrar» se alcanza con el tabulador.
      onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) { setOpen(false); setActive(-1); } }}
      onSubmit={(e) => {
        e.preventDefault();
        go(active >= 0 && items[active] ? items[active].title : text);
      }}
    >
      <div className="sb-b">
        <Ico name="search" />
        <input
          ref={input}
          type="search"
          name="q"
          role="combobox"
          aria-label="Buscar un juego"
          aria-autocomplete="list"
          aria-expanded={expanded}
          aria-controls={expanded ? listId : undefined}
          aria-activedescendant={expanded && active >= 0 ? optionId(active) : undefined}
          placeholder={large ? 'Escribe el nombre de un juego' : 'Buscar un juego'}
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          enterKeyHint="search"
          maxLength={80}
          value={text}
          onChange={(e) => write(e.target.value)}
          onFocus={() => setOpen(true)}
          onKeyDown={onKeyDown}
        />
        {text !== '' && (
          <button type="button" className="sb-x" aria-label="Borrar búsqueda" onClick={() => { write(''); input.current?.focus(); }}>
            <Ico name="x" size={18} />
          </button>
        )}
        {large && <button type="submit" className="btn btn-p btn-m">Buscar mi juego</button>}
      </div>
      <span className="vh" role="status">{expanded ? `${items.length} ${items.length === 1 ? 'sugerencia' : 'sugerencias'}. Elige con las flechas.` : ''}</span>
      {expanded && (
        // `mousedown`: que el clic en una sugerencia no quite antes el foco del cuadro (se cerraría la lista).
        <div className="sb-p" onMouseDown={(e) => e.preventDefault()}>
          {text.trim() === '' && (
            <div className="sb-h">
              <span>{recent.length > 0 ? 'Recientes' : 'Populares'}</span>
              {recent.length > 0 && <button type="button" className="link" aria-label="Borrar las búsquedas recientes" onClick={() => { clear(); input.current?.focus(); }}>Borrar</button>}
            </div>
          )}
          <ul role="listbox" id={listId} aria-label="Sugerencias">
            {items.map((it, i) => (
              // El teclado se maneja desde el cuadro de texto (`aria-activedescendant`), como pide el patrón «combobox».
              <li key={it.title} id={optionId(i)} role="option" aria-selected={i === active} className="sb-o" onClick={() => go(it.title)}>
                <Ico name={it.kind === 'recent' ? 'history' : 'search'} size={16} />
                {it.title}
              </li>
            ))}
          </ul>
        </div>
      )}
    </form>
  );
}
