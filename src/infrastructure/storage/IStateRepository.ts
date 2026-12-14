import type { SinaliaAppState } from '../../domain/entities/AppState';

export const SINALIA_STORAGE_KEY = 'sinalia_app_state_v1';

export interface IStateRepository {
  load(): SinaliaAppState;
  save(state: SinaliaAppState): void;
  resetToDemo(): SinaliaAppState;
  clearAll(): SinaliaAppState;
}
