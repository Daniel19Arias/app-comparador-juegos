import type { ReactNode } from 'react';
import { Ico } from './icons';

/** Desplegable del propio sistema con aspecto de botón. `on`: hay algo elegido distinto de lo normal. */
export function Select({ label, value, options, onChange, on = false }: { label: string; value: string; options: { value: string; label: string }[]; onChange: (value: string) => void; on?: boolean }) {
  return (
    <label className={on ? 'sel on' : 'sel'}>
      <span aria-hidden="true">{options.find((o) => o.value === value)?.label ?? label}</span>
      <Ico name="chevron-down" size={16} />
      <select aria-label={label} value={value} onChange={(e) => onChange(e.target.value)}>
        {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    </label>
  );
}

/** Opción que se marca y se desmarca. */
export function Chip({ on, onClick, children }: { on: boolean; onClick: () => void; children: ReactNode }) {
  return <button type="button" className="chip" aria-pressed={on} onClick={onClick}>{children}</button>;
}

export function Check({ checked, onChange, children }: { checked: boolean; onChange: (checked: boolean) => void; children: ReactNode }) {
  return <label className="check"><input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />{children}</label>;
}

/** Marcador de favorito de una fila (va al lado del enlace, nunca dentro). */
export function FavButton({ on, title, onToggle }: { on: boolean; title: string; onToggle: () => void }) {
  return <button type="button" className="ib fav above" aria-pressed={on} aria-label={`Guardar ${title} en favoritos`} onClick={onToggle}><Ico name="bookmark" /></button>;
}
