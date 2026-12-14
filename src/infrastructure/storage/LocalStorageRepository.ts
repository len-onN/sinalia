import type { SinaliaAppState } from '../../domain/entities/AppState';
import { SINALIA_STORAGE_KEY, type IStateRepository } from './IStateRepository';

export class LocalStorageRepository implements IStateRepository {
  private readonly demoFactory: () => SinaliaAppState;
  private readonly emptyFactory: () => SinaliaAppState;

  constructor(
    demoFactory: () => SinaliaAppState,
    emptyFactory: () => SinaliaAppState,
  ) {
    this.demoFactory = demoFactory;
    this.emptyFactory = emptyFactory;
  }

  load(): SinaliaAppState {
    if (typeof window === 'undefined' || !window.localStorage) {
      return this.demoFactory();
    }

    try {
      const raw = window.localStorage.getItem(SINALIA_STORAGE_KEY);
      if (!raw) {
        const initial = this.demoFactory();
        this.save(initial);
        return initial;
      }

      const parsed = JSON.parse(raw) as Partial<SinaliaAppState>;
      if (parsed && parsed.version === 1 && parsed.session && parsed.preferences && parsed.crisisPlan) {
        return parsed as SinaliaAppState;
      }

      const fallback = this.demoFactory();
      this.save(fallback);
      return fallback;
    } catch {
      const fallback = this.demoFactory();
      this.save(fallback);
      return fallback;
    }
  }

  save(state: SinaliaAppState): void {
    if (typeof window === 'undefined' || !window.localStorage) {
      return;
    }
    try {
      window.localStorage.setItem(SINALIA_STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore quota errors silently to avoid crashing user interaction
    }
  }

  resetToDemo(): SinaliaAppState {
    const demo = this.demoFactory();
    this.save(demo);
    return demo;
  }

  clearAll(): SinaliaAppState {
    const empty = this.emptyFactory();
    if (typeof window !== 'undefined' && window.localStorage) {
      try {
        window.localStorage.removeItem(SINALIA_STORAGE_KEY);
      } catch {
        // Ignore storage removal errors
      }
    }
    this.save(empty);
    return empty;
  }
}
