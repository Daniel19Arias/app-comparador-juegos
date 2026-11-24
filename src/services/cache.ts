import { normalizeTitle } from './grouping';

const TTL_MS = 5 * 60 * 1000;
const MAX_ENTRIES = 30;

interface Entry<T> { value: T; expires: number }

/** LRU en memoria con TTL. Map conserva el orden de inserción: la primera clave es la menos usada. */
export class LruCache<T> {
  private map = new Map<string, Entry<T>>();

  constructor(private ttlMs = TTL_MS, private max = MAX_ENTRIES) {}

  get(key: string): T | undefined {
    const e = this.map.get(key);
    if (!e) return undefined;
    if (e.expires <= Date.now()) {
      this.map.delete(key);
      return undefined;
    }
    this.map.delete(key);
    this.map.set(key, e); // marca como usada recientemente
    return e.value;
  }

  set(key: string, value: T): void {
    this.map.delete(key);
    this.map.set(key, { value, expires: Date.now() + this.ttlMs });
    while (this.map.size > this.max) this.map.delete(this.map.keys().next().value as string);
  }

  clear(): void {
    this.map.clear();
  }

  get size(): number {
    return this.map.size;
  }
}

export const cacheKey = (query: string, country: string): string => `${normalizeTitle(query)}|${country}`;
