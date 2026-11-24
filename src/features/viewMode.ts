import type { FavoritesStorage } from './favorites';

export type ViewMode = 'grid' | 'list';

export const DEFAULT_VIEW_MODE: ViewMode = 'grid';
export const VIEW_MODE_KEY = 'view.v1';

export const isViewMode = (v: unknown): v is ViewMode => v === 'grid' || v === 'list';

export async function loadViewMode(storage: FavoritesStorage): Promise<ViewMode> {
  try {
    const v = await storage.getItem(VIEW_MODE_KEY);
    return isViewMode(v) ? v : DEFAULT_VIEW_MODE;
  } catch {
    return DEFAULT_VIEW_MODE;
  }
}

export async function saveViewMode(storage: FavoritesStorage, mode: ViewMode): Promise<boolean> {
  try {
    await storage.setItem(VIEW_MODE_KEY, mode);
    return true;
  } catch {
    return false;
  }
}
