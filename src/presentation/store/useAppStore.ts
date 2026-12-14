import { create } from 'zustand';
import type {
  CheckinMode,
  CommunicationStyle,
  FontSizeScale,
  NeedCardId,
  SafeWindow,
  SinaliaAppState,
  ThemeMode,
} from '../../domain/entities/AppState';
import {
  createAlexDemoSeed,
  createEmptyAppState,
} from '../../domain/data/alexDemoSeed';
import { LocalStorageRepository } from '../../infrastructure/storage/LocalStorageRepository';

const repository = new LocalStorageRepository(
  () => createAlexDemoSeed(),
  () => createEmptyAppState(),
);

function computeRecommendedCheckinMode(selectedNeeds: NeedCardId[]): CheckinMode {
  if (selectedNeeds.includes('body_first')) {
    return 'corpo_ambiente';
  }
  if (selectedNeeds.includes('masking')) {
    return 'energia_masking';
  }
  if (selectedNeeds.includes('low_demand') && selectedNeeds.length === 1) {
    return 'relampago';
  }
  return 'corpo_ambiente';
}

export interface AppStore extends SinaliaAppState {
  enterOfflineMode: (sharedDevice?: boolean) => void;
  enterSimulatedAccount: (payload: {
    displayName: string;
    pronouns?: string;
    email?: string;
    sharedDevice: boolean;
  }) => void;
  setSharedDevice: (sharedDevice: boolean) => void;
  toggleSessionModeQuick: () => void;
  applyOnboarding: (payload: {
    selectedNeeds: NeedCardId[];
    communicationStyle: CommunicationStyle;
    transitionNotice: string;
  }) => void;
  skipOnboarding: () => void;
  dismissTransitionNotice: () => void;
  setFontSize: (fontSize: FontSizeScale) => void;
  setTheme: (theme: ThemeMode) => void;
  setReducedMotion: (reducedMotion: boolean) => void;
  setCommunicationStyle: (communicationStyle: CommunicationStyle) => void;
  setPauseMode: (active: boolean) => void;
  setRemindersEnabled: (enabled: boolean) => void;
  updateSafeWindow: (index: number, windowValue: SafeWindow) => void;
  resetSeenHints: () => void;
  restoreDemoPersona: () => void;
  clearAllLocalData: () => void;
  touchActivity: () => void;
}

export const useAppStore = create<AppStore>((set) => {
  const persist = (updater: (prev: AppStore) => Partial<SinaliaAppState>) => {
    set((prev) => {
      const patch = updater(prev);
      const nextState: SinaliaAppState = {
        version: 1,
        session: patch.session ?? prev.session,
        preferences: patch.preferences ?? prev.preferences,
        onboarding: patch.onboarding ?? prev.onboarding,
        checkins: patch.checkins ?? prev.checkins,
        libraryFeedback: patch.libraryFeedback ?? prev.libraryFeedback,
        preferenceCards: patch.preferenceCards ?? prev.preferenceCards,
        crisisPlan: patch.crisisPlan ?? prev.crisisPlan,
        lexiconOverrides: patch.lexiconOverrides ?? prev.lexiconOverrides,
        seenHints: patch.seenHints ?? prev.seenHints,
      };
      repository.save(nextState);
      return patch;
    });
  };

  const initialState = repository.load();

  // Detect OS prefers-reduced-motion on first load if not already active
  if (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches &&
    !initialState.preferences.reducedMotion
  ) {
    initialState.preferences = {
      ...initialState.preferences,
      reducedMotion: true,
    };
  }

  return {
    ...initialState,

    enterOfflineMode: (sharedDevice) =>
      persist((prev) => ({
        session: {
          ...prev.session,
          mode: 'offline_local',
          sharedDevice: sharedDevice ?? prev.session.sharedDevice,
          lastActiveAt: new Date().toISOString(),
        },
      })),

    enterSimulatedAccount: ({ displayName, pronouns, email, sharedDevice }) =>
      persist((prev) => ({
        session: {
          mode: 'simulated_account',
          displayName: displayName.trim() || prev.session.displayName || 'Alex',
          pronouns: pronouns?.trim() || prev.session.pronouns,
          email: email?.trim() || prev.session.email,
          sharedDevice,
          lastActiveAt: new Date().toISOString(),
        },
      })),

    setSharedDevice: (sharedDevice) =>
      persist((prev) => ({
        session: {
          ...prev.session,
          sharedDevice,
          lastActiveAt: new Date().toISOString(),
        },
      })),

    toggleSessionModeQuick: () =>
      persist((prev) => ({
        session: {
          ...prev.session,
          mode:
            prev.session.mode === 'offline_local'
              ? 'simulated_account'
              : 'offline_local',
          displayName:
            prev.session.mode === 'offline_local' && !prev.session.displayName
              ? 'Alex'
              : prev.session.displayName,
          lastActiveAt: new Date().toISOString(),
        },
      })),

    applyOnboarding: ({ selectedNeeds, communicationStyle, transitionNotice }) =>
      persist((prev) => ({
        preferences: {
          ...prev.preferences,
          communicationStyle,
          remindersEnabled: selectedNeeds.includes('low_demand')
            ? false
            : prev.preferences.remindersEnabled,
        },
        onboarding: {
          completed: true,
          skipped: false,
          selectedNeeds,
          recommendedCheckinMode: computeRecommendedCheckinMode(selectedNeeds),
          transitionNotice,
        },
      })),

    skipOnboarding: () =>
      persist((prev) => ({
        onboarding: {
          ...prev.onboarding,
          skipped: true,
        },
      })),

    dismissTransitionNotice: () =>
      persist((prev) => ({
        onboarding: {
          ...prev.onboarding,
          transitionNotice: undefined,
        },
      })),

    setFontSize: (fontSize) =>
      persist((prev) => ({
        preferences: { ...prev.preferences, fontSize },
      })),

    setTheme: (theme) =>
      persist((prev) => ({
        preferences: { ...prev.preferences, theme },
      })),

    setReducedMotion: (reducedMotion) =>
      persist((prev) => ({
        preferences: { ...prev.preferences, reducedMotion },
      })),

    setCommunicationStyle: (communicationStyle) =>
      persist((prev) => ({
        preferences: { ...prev.preferences, communicationStyle },
      })),

    setPauseMode: (pauseModeActive) =>
      persist((prev) => ({
        preferences: { ...prev.preferences, pauseModeActive },
      })),

    setRemindersEnabled: (remindersEnabled) =>
      persist((prev) => ({
        preferences: { ...prev.preferences, remindersEnabled },
      })),

    updateSafeWindow: (index, windowValue) =>
      persist((prev) => {
        const nextWindows = [...prev.preferences.safeWindows];
        nextWindows[index] = windowValue;
        return {
          preferences: {
            ...prev.preferences,
            safeWindows: nextWindows,
          },
        };
      }),

    resetSeenHints: () =>
      persist(() => ({
        seenHints: {
          historicoHintDismissed: false,
          bibliotecaHintDismissed: false,
        },
      })),

    restoreDemoPersona: () => {
      const demo = repository.resetToDemo();
      set(demo);
    },

    clearAllLocalData: () => {
      const empty = repository.clearAll();
      set(empty);
    },

    touchActivity: () =>
      persist((prev) => ({
        session: {
          ...prev.session,
          lastActiveAt: new Date().toISOString(),
        },
      })),
  };
});

export function extractPureAppState(store: AppStore): SinaliaAppState {
  return {
    version: store.version,
    session: store.session,
    preferences: store.preferences,
    onboarding: store.onboarding,
    checkins: store.checkins,
    libraryFeedback: store.libraryFeedback,
    preferenceCards: store.preferenceCards,
    crisisPlan: store.crisisPlan,
    lexiconOverrides: store.lexiconOverrides,
    seenHints: store.seenHints,
  };
}
