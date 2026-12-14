/** Aviso en memoria entre pantallas: favoritos, avisos y «ya lo tengo» se comparten en vivo sin reabrir la app. */
type Fn = (value: unknown, from: object) => void;
const subs = new Map<string, Set<Fn>>();

export function subscribeLive(key: string, fn: Fn): () => void {
  let set = subs.get(key);
  if (!set) subs.set(key, (set = new Set()));
  set.add(fn);
  return () => { set?.delete(fn); };
}

export function publishLive(key: string, value: unknown, from: object): void {
  subs.get(key)?.forEach((fn) => fn(value, from));
}
