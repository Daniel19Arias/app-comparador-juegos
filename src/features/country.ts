import type { FavoritesStorage } from './favorites';

export interface Country {
  code: string;
  name: string;
  /** Moneda esperada en esa tienda regional (ISO 4217). */
  currency: string;
}

export const COUNTRIES: Country[] = [
  { code: 'ES', name: 'España', currency: 'EUR' },
  { code: 'US', name: 'Estados Unidos', currency: 'USD' },
  { code: 'GB', name: 'Reino Unido', currency: 'GBP' },
  { code: 'MX', name: 'México', currency: 'MXN' },
];

export const DEFAULT_COUNTRY = 'ES';
export const COUNTRY_KEY = 'country.v1';

export const countryByCode = (code: string): Country =>
  COUNTRIES.find((c) => c.code === code) ?? COUNTRIES[0];

export const isCountryCode = (v: unknown): v is string => typeof v === 'string' && COUNTRIES.some((c) => c.code === v);

export async function loadCountry(storage: FavoritesStorage): Promise<string> {
  try {
    const v = await storage.getItem(COUNTRY_KEY);
    return isCountryCode(v) ? v : DEFAULT_COUNTRY;
  } catch {
    return DEFAULT_COUNTRY;
  }
}

export async function saveCountry(storage: FavoritesStorage, code: string): Promise<boolean> {
  try {
    await storage.setItem(COUNTRY_KEY, code);
    return true;
  } catch {
    return false;
  }
}
