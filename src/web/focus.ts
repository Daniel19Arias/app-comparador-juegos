/** Página que se está viendo (las anteriores siguen montadas, pero ocultas). */
export function visiblePage(): HTMLElement | null {
  return Array.from(document.querySelectorAll<HTMLElement>('main.page')).find((el) => el.offsetParent !== null) ?? null;
}

/** Pone el cursor en el buscador que se vea: el de la portada, el de la cabecera o el de la fila del móvil. */
export function focusSearch(): boolean {
  const input = Array.from(document.querySelectorAll<HTMLInputElement>('.sb input')).find((el) => el.offsetParent !== null);
  input?.focus();
  return !!input;
}
