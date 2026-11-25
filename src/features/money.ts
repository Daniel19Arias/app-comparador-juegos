/** Formato de importes en es-ES; si la moneda no es válida, cae a "12.34 XXX". */
export function formatMoney(amount: number, currency: string): string {
  try {
    return new Intl.NumberFormat('es-ES', { style: 'currency', currency }).format(amount);
  } catch {
    return `${amount.toFixed(2)} ${currency}`;
  }
}

/** Importe para lector de pantalla: "19,99 euros" / "19,99 USD". */
export function spokenMoney(amount: number, currency: string): string {
  const n = amount.toFixed(2).replace('.', ',');
  return currency === 'EUR' ? `${n} euros` : `${n} ${currency}`;
}

/** Etiqueta de la placa de precio: "Mejor precio 19,99 euros en GOG, 40 % menos". */
export function spokenBestPrice(price: number, currency: string, storeName: string, savingPct: number | null): string {
  const base = `Mejor precio ${spokenMoney(price, currency)} en ${storeName}`;
  return savingPct != null ? `${base}, ${savingPct} % menos` : base;
}
