import { create } from 'zustand';
import type {
  CheckinMode,
  CheckinRecord,
  CommunicationStyle,
  CrisisPlanState,
  FontSizeScale,
  LibraryFeedbackItem,
  LibraryRating,
  NeedCardId,
  PreferenceCard,
  SafeWindow,
  SinaliaAppState,
  ThemeMode,
} from '../../domain/entities/AppState';
import { generateShortPublicToken } from '../../domain/services/CrisisPlanService';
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

function sortCheckinsNewestFirst(items: readonly CheckinRecord[]): CheckinRecord[] {
  return [...items].sort(
    (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime(),
  );
}

export interface NewCheckinInput {
  id?: string;
  timestamp: string;
  mode: CheckinMode;
  energia?: 1 | 2 | 3 | 4 | 5;
  cargaSensorial?: 1 | 2 | 3 | 4 | 5;
  sinaisCorporais: string[];
  contexto: string[];
  esforcoMasking?: 0 | 1 | 2 | 3 | 4;
  estadoResposta?: CheckinRecord['estadoResposta'];
  recuperacao?: CheckinRecord['recuperacao'];
  rotuloOpcional?: string[];
  notaTexto?: string;
  notaAudioUrl?: string;
  seloPrecisao: CheckinRecord['seloPrecisao'];
}

export type NewPreferenceCardInput = Omit<PreferenceCard, 'id'> & {
  id?: string;
};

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
  addCheckin: (input: NewCheckinInput) => CheckinRecord;
  updateCheckin: (
    id: string,
    patch: Omit<NewCheckinInput, 'id' | 'seloPrecisao'> & {
      seloPrecisao?: CheckinRecord['seloPrecisao'];
    },
  ) => CheckinRecord | undefined;
  deleteCheckin: (id: string) => CheckinRecord | undefined;
  restoreCheckin: (record: CheckinRecord) => void;
  dismissHistoricoHint: () => void;
  dismissBibliotecaHint: () => void;
  rateLibraryCard: (
    cardId: string,
    rating: LibraryRating,
    contextTag?: string,
  ) => void;
  toggleCardInCrisisPlan: (cardId: string) => boolean;
  mergeCrisisWarningSigns: (signLabels: string[]) => void;
  updateCrisisPlan: (
    patch: Partial<Omit<CrisisPlanState, 'updatedAt'>>,
  ) => void;
  rotateCrisisPublicToken: () => { previousToken: string; newToken: string };
  setCrisisTokenActive: (tokenActive: boolean) => void;
  restoreDemoCrisisToken: () => void;
  addPreferenceCard: (input: NewPreferenceCardInput) => PreferenceCard;
  updatePreferenceCard: (
    id: string,
    patch: Omit<PreferenceCard, 'id'>,
  ) => PreferenceCard | undefined;
  deletePreferenceCard: (
    id: string,
  ) => { card: PreferenceCard; index: number } | undefined;
  restorePreferenceCard: (card: PreferenceCard, index?: number) => void;
  duplicatePreferenceCard: (
    id: string,
    copySuffix: string,
  ) => PreferenceCard | undefined;
  togglePinPreferenceCard: (id: string) => boolean | undefined;
  resetSeenHints: () => void;
  restoreDemoPersona: () => void;
  clearAllLocalData: () => void;
  touchActivity: () => void;
}

export const useAppStore = create<AppStore>((set, get) => {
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

    addCheckin: (input) => {
      const record: CheckinRecord = {
        ...input,
        id:
          input.id ??
          `chk-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      };
      persist((prev) => ({
        checkins: sortCheckinsNewestFirst([record, ...prev.checkins]),
        session: {
          ...prev.session,
          lastActiveAt: new Date().toISOString(),
        },
      }));
      return record;
    },

    updateCheckin: (id, patch) => {
      const existing = get().checkins.find((c) => c.id === id);
      if (!existing) {
        return undefined;
      }
      const updated: CheckinRecord = {
        id: existing.id,
        timestamp: patch.timestamp,
        mode: patch.mode,
        energia: patch.energia,
        cargaSensorial: patch.cargaSensorial,
        sinaisCorporais: patch.sinaisCorporais,
        contexto: patch.contexto,
        esforcoMasking: patch.esforcoMasking,
        estadoResposta: patch.estadoResposta,
        recuperacao: patch.recuperacao,
        rotuloOpcional: patch.rotuloOpcional,
        notaTexto: patch.notaTexto,
        notaAudioUrl: patch.notaAudioUrl,
        seloPrecisao: 'ajustado',
      };
      persist((prev) => ({
        checkins: sortCheckinsNewestFirst(
          prev.checkins.map((c) => (c.id === id ? updated : c)),
        ),
        session: {
          ...prev.session,
          lastActiveAt: new Date().toISOString(),
        },
      }));
      return updated;
    },

    deleteCheckin: (id) => {
      const target = get().checkins.find((c) => c.id === id);
      if (!target) {
        return undefined;
      }
      persist((prev) => ({
        checkins: prev.checkins.filter((c) => c.id !== id),
      }));
      return target;
    },

    restoreCheckin: (record) =>
      persist((prev) => {
        if (prev.checkins.some((c) => c.id === record.id)) {
          return {};
        }
        return {
          checkins: sortCheckinsNewestFirst([record, ...prev.checkins]),
        };
      }),

    dismissHistoricoHint: () =>
      persist((prev) => ({
        seenHints: {
          ...prev.seenHints,
          historicoHintDismissed: true,
        },
      })),

    dismissBibliotecaHint: () =>
      persist((prev) => ({
        seenHints: {
          ...prev.seenHints,
          bibliotecaHintDismissed: true,
        },
      })),

    rateLibraryCard: (cardId, rating, contextTag) =>
      persist((prev) => {
        const current: LibraryFeedbackItem = prev.libraryFeedback[cardId] ?? {
          helpfulCount: 0,
          contextsHelpful: [],
          savedInCrisis: prev.crisisPlan.step1CardIds.includes(cardId),
        };

        let nextHelpfulCount = current.helpfulCount;
        if (rating === 'ajudou' && current.rating !== 'ajudou') {
          nextHelpfulCount += 1;
        } else if (rating !== 'ajudou' && current.rating === 'ajudou') {
          nextHelpfulCount = Math.max(0, nextHelpfulCount - 1);
        }

        const nextContexts =
          rating === 'ajudou' &&
          contextTag &&
          !current.contextsHelpful.includes(contextTag)
            ? [...current.contextsHelpful, contextTag]
            : current.contextsHelpful;

        return {
          libraryFeedback: {
            ...prev.libraryFeedback,
            [cardId]: {
              ...current,
              rating,
              helpfulCount: nextHelpfulCount,
              contextsHelpful: nextContexts,
            },
          },
        };
      }),

    toggleCardInCrisisPlan: (cardId) => {
      const currentlyInPlan = get().crisisPlan.step1CardIds.includes(cardId);
      const nextSaved = !currentlyInPlan;

      persist((prev) => {
        const nextStep1Ids = nextSaved
          ? [...prev.crisisPlan.step1CardIds, cardId]
          : prev.crisisPlan.step1CardIds.filter((id) => id !== cardId);

        const currentFeedback: LibraryFeedbackItem = prev.libraryFeedback[
          cardId
        ] ?? {
          helpfulCount: 0,
          contextsHelpful: [],
          savedInCrisis: false,
        };

        return {
          crisisPlan: {
            ...prev.crisisPlan,
            step1CardIds: nextStep1Ids,
            updatedAt: new Date().toISOString(),
          },
          libraryFeedback: {
            ...prev.libraryFeedback,
            [cardId]: {
              ...currentFeedback,
              savedInCrisis: nextSaved,
            },
          },
        };
      });

      return nextSaved;
    },

    mergeCrisisWarningSigns: (signLabels) =>
      persist((prev) => {
        const existing = new Set(prev.crisisPlan.warningSigns);
        const merged = [...prev.crisisPlan.warningSigns];
        for (const label of signLabels) {
          const trimmed = label.trim();
          if (trimmed && !existing.has(trimmed)) {
            existing.add(trimmed);
            merged.push(trimmed);
          }
        }
        return {
          crisisPlan: {
            ...prev.crisisPlan,
            warningSigns: merged,
            updatedAt: new Date().toISOString(),
          },
        };
      }),

    updateCrisisPlan: (patch) =>
      persist((prev) => {
        const nextCrisisPlan: CrisisPlanState = {
          ...prev.crisisPlan,
          ...patch,
          updatedAt: new Date().toISOString(),
        };

        if (!patch.step1CardIds) {
          return { crisisPlan: nextCrisisPlan };
        }

        const selectedIds = new Set(patch.step1CardIds);
        const allKnownIds = new Set([
          ...Object.keys(prev.libraryFeedback),
          ...patch.step1CardIds,
        ]);
        const nextFeedback: Record<string, LibraryFeedbackItem> = {
          ...prev.libraryFeedback,
        };
        for (const cardId of allKnownIds) {
          const current = nextFeedback[cardId] ?? {
            helpfulCount: 0,
            contextsHelpful: [],
            savedInCrisis: false,
          };
          nextFeedback[cardId] = {
            ...current,
            savedInCrisis: selectedIds.has(cardId),
          };
        }

        return {
          crisisPlan: nextCrisisPlan,
          libraryFeedback: nextFeedback,
        };
      }),

    rotateCrisisPublicToken: () => {
      const previousToken = get().crisisPlan.publicToken;
      const newToken = generateShortPublicToken(previousToken);
      persist((prev) => ({
        crisisPlan: {
          ...prev.crisisPlan,
          publicToken: newToken,
          tokenActive: true,
          updatedAt: new Date().toISOString(),
        },
      }));
      return { previousToken, newToken };
    },

    setCrisisTokenActive: (tokenActive) =>
      persist((prev) => ({
        crisisPlan: {
          ...prev.crisisPlan,
          tokenActive,
          updatedAt: new Date().toISOString(),
        },
      })),

    restoreDemoCrisisToken: () =>
      persist((prev) => ({
        crisisPlan: {
          ...prev.crisisPlan,
          publicToken: 'demo',
          tokenActive: true,
          updatedAt: new Date().toISOString(),
        },
      })),

    addPreferenceCard: (input) => {
      const card: PreferenceCard = {
        ...input,
        id:
          input.id ??
          `pref-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      };
      persist((prev) => ({
        preferenceCards: [card, ...prev.preferenceCards],
        session: {
          ...prev.session,
          lastActiveAt: new Date().toISOString(),
        },
      }));
      return card;
    },

    updatePreferenceCard: (id, patch) => {
      const existing = get().preferenceCards.find((c) => c.id === id);
      if (!existing) {
        return undefined;
      }
      const updated: PreferenceCard = {
        ...patch,
        id: existing.id,
      };
      persist((prev) => ({
        preferenceCards: prev.preferenceCards.map((c) =>
          c.id === id ? updated : c,
        ),
        session: {
          ...prev.session,
          lastActiveAt: new Date().toISOString(),
        },
      }));
      return updated;
    },

    deletePreferenceCard: (id) => {
      const cards = get().preferenceCards;
      const index = cards.findIndex((c) => c.id === id);
      if (index === -1) {
        return undefined;
      }
      const card = cards[index];
      persist((prev) => ({
        preferenceCards: prev.preferenceCards.filter((c) => c.id !== id),
      }));
      return { card, index };
    },

    restorePreferenceCard: (card, index) =>
      persist((prev) => {
        if (prev.preferenceCards.some((c) => c.id === card.id)) {
          return {};
        }
        const next = [...prev.preferenceCards];
        if (typeof index === 'number' && index >= 0 && index <= next.length) {
          next.splice(index, 0, card);
        } else {
          next.unshift(card);
        }
        return { preferenceCards: next };
      }),

    duplicatePreferenceCard: (id, copySuffix) => {
      const cards = get().preferenceCards;
      const index = cards.findIndex((c) => c.id === id);
      if (index === -1) {
        return undefined;
      }
      const source = cards[index];
      const duplicated: PreferenceCard = {
        ...source,
        id: `pref-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        titulo: `${source.titulo} ${copySuffix}`.trim(),
        preferenciasMarcadas: [...source.preferenciasMarcadas],
        gatilhosEvitar: [...source.gatilhosEvitar],
        fixadoNaHome: false,
      };
      persist((prev) => {
        const next = [...prev.preferenceCards];
        const currentIndex = next.findIndex((c) => c.id === id);
        if (currentIndex === -1) {
          next.unshift(duplicated);
        } else {
          next.splice(currentIndex + 1, 0, duplicated);
        }
        return {
          preferenceCards: next,
          session: {
            ...prev.session,
            lastActiveAt: new Date().toISOString(),
          },
        };
      });
      return duplicated;
    },

    togglePinPreferenceCard: (id) => {
      const target = get().preferenceCards.find((c) => c.id === id);
      if (!target) {
        return undefined;
      }
      const nextPinned = !target.fixadoNaHome;
      persist((prev) => ({
        preferenceCards: prev.preferenceCards.map((c) =>
          c.id === id ? { ...c, fixadoNaHome: nextPinned } : c,
        ),
      }));
      return nextPinned;
    },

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
