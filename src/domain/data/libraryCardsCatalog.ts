import type { LibraryCardDefinition } from '../entities/LibraryCard';

export const LIBRARY_CARDS_CATALOG: readonly LibraryCardDefinition[] = [
  {
    id: 'card-1',
    number: 1,
    titleKey: 'library.cards.card_1.title',
    durationKey: 'library.cards.card_1.duration',
    contexts: ['em_publico', 'trabalho', 'em_casa'],
    requiresSink: false,
    requiresMotorEffort: false,
    styleKeys: {
      direto: 'library.cards.card_1.style_direto',
      tecnico: 'library.cards.card_1.style_tecnico',
      tatil: 'library.cards.card_1.style_tatil',
    },
    whenHelpsKey: 'library.cards.card_1.when_helps',
    contraindicationsKey: 'library.cards.card_1.contraindications',
    parallelStates: [
      {
        questionKey: 'library.cards.card_1.parallel_1_question',
        targetCardId: 'card-4',
      },
      {
        questionKey: 'library.cards.card_1.parallel_2_question',
        targetCardId: 'card-3',
      },
    ],
  },
  {
    id: 'card-2',
    number: 2,
    titleKey: 'library.cards.card_2.title',
    durationKey: 'library.cards.card_2.duration',
    contexts: ['em_publico', 'trabalho', 'em_casa'],
    requiresSink: true,
    requiresMotorEffort: false,
    styleKeys: {
      direto: 'library.cards.card_2.style_direto',
      tecnico: 'library.cards.card_2.style_tecnico',
      tatil: 'library.cards.card_2.style_tatil',
    },
    whenHelpsKey: 'library.cards.card_2.when_helps',
    contraindicationsKey: 'library.cards.card_2.contraindications',
    parallelStates: [
      {
        questionKey: 'library.cards.card_2.parallel_1_question',
        targetCardId: 'card-3',
      },
      {
        questionKey: 'library.cards.card_2.parallel_2_question',
        targetCardId: 'card-5',
      },
    ],
  },
  {
    id: 'card-3',
    number: 3,
    titleKey: 'library.cards.card_3.title',
    durationKey: 'library.cards.card_3.duration',
    contexts: ['trabalho', 'em_casa', 'em_publico'],
    requiresSink: false,
    requiresMotorEffort: true,
    styleKeys: {
      direto: 'library.cards.card_3.style_direto',
      tecnico: 'library.cards.card_3.style_tecnico',
      tatil: 'library.cards.card_3.style_tatil',
    },
    whenHelpsKey: 'library.cards.card_3.when_helps',
    contraindicationsKey: 'library.cards.card_3.contraindications',
    parallelStates: [
      {
        questionKey: 'library.cards.card_3.parallel_1_question',
        targetCardId: 'card-5',
      },
      {
        questionKey: 'library.cards.card_3.parallel_2_question',
        targetCardId: 'card-4',
      },
    ],
  },
  {
    id: 'card-4',
    number: 4,
    titleKey: 'library.cards.card_4.title',
    durationKey: 'library.cards.card_4.duration',
    contexts: ['em_publico', 'trabalho', 'em_casa', 'baixa_energia'],
    requiresSink: false,
    requiresMotorEffort: false,
    styleKeys: {
      direto: 'library.cards.card_4.style_direto',
      tecnico: 'library.cards.card_4.style_tecnico',
      tatil: 'library.cards.card_4.style_tatil',
    },
    whenHelpsKey: 'library.cards.card_4.when_helps',
    contraindicationsKey: 'library.cards.card_4.contraindications',
    parallelStates: [
      {
        questionKey: 'library.cards.card_4.parallel_1_question',
        targetCardId: 'card-5',
      },
      {
        questionKey: 'library.cards.card_4.parallel_2_question',
        targetCardId: 'card-2',
      },
    ],
  },
  {
    id: 'card-5',
    number: 5,
    titleKey: 'library.cards.card_5.title',
    durationKey: 'library.cards.card_5.duration',
    contexts: ['trabalho', 'em_casa', 'baixa_energia', 'em_publico'],
    requiresSink: false,
    requiresMotorEffort: false,
    styleKeys: {
      direto: 'library.cards.card_5.style_direto',
      tecnico: 'library.cards.card_5.style_tecnico',
      tatil: 'library.cards.card_5.style_tatil',
    },
    whenHelpsKey: 'library.cards.card_5.when_helps',
    contraindicationsKey: 'library.cards.card_5.contraindications',
    parallelStates: [
      {
        questionKey: 'library.cards.card_5.parallel_1_question',
        targetCardId: 'card-6',
      },
      {
        questionKey: 'library.cards.card_5.parallel_2_question',
        targetCardId: 'card-4',
      },
    ],
  },
  {
    id: 'card-6',
    number: 6,
    titleKey: 'library.cards.card_6.title',
    durationKey: 'library.cards.card_6.duration',
    contexts: ['em_casa', 'trabalho', 'em_publico'],
    requiresSink: false,
    requiresMotorEffort: true,
    styleKeys: {
      direto: 'library.cards.card_6.style_direto',
      tecnico: 'library.cards.card_6.style_tecnico',
      tatil: 'library.cards.card_6.style_tatil',
    },
    whenHelpsKey: 'library.cards.card_6.when_helps',
    contraindicationsKey: 'library.cards.card_6.contraindications',
    parallelStates: [
      {
        questionKey: 'library.cards.card_6.parallel_1_question',
        targetCardId: 'card-5',
      },
      {
        questionKey: 'library.cards.card_6.parallel_2_question',
        targetCardId: 'card-1',
      },
    ],
  },
  {
    id: 'card-7',
    number: 7,
    titleKey: 'library.cards.card_7.title',
    durationKey: 'library.cards.card_7.duration',
    contexts: ['em_casa', 'trabalho', 'em_publico', 'baixa_energia'],
    requiresSink: false,
    requiresMotorEffort: false,
    styleKeys: {
      direto: 'library.cards.card_7.style_direto',
      tecnico: 'library.cards.card_7.style_tecnico',
      tatil: 'library.cards.card_7.style_tatil',
    },
    whenHelpsKey: 'library.cards.card_7.when_helps',
    contraindicationsKey: 'library.cards.card_7.contraindications',
    parallelStates: [
      {
        questionKey: 'library.cards.card_7.parallel_1_question',
        targetCardId: 'card-4',
      },
      {
        questionKey: 'library.cards.card_7.parallel_2_question',
        targetCardId: 'card-8',
      },
    ],
  },
  {
    id: 'card-8',
    number: 8,
    titleKey: 'library.cards.card_8.title',
    durationKey: 'library.cards.card_8.duration',
    contexts: ['em_casa', 'baixa_energia'],
    requiresSink: false,
    requiresMotorEffort: false,
    styleKeys: {
      direto: 'library.cards.card_8.style_direto',
      tecnico: 'library.cards.card_8.style_tecnico',
      tatil: 'library.cards.card_8.style_tatil',
    },
    whenHelpsKey: 'library.cards.card_8.when_helps',
    contraindicationsKey: 'library.cards.card_8.contraindications',
    parallelStates: [
      {
        questionKey: 'library.cards.card_8.parallel_1_question',
        targetCardId: 'card-5',
      },
      {
        questionKey: 'library.cards.card_8.parallel_2_question',
        targetCardId: 'card-6',
      },
    ],
  },
] as const;

export function getLibraryCardById(id: string): LibraryCardDefinition | undefined {
  return LIBRARY_CARDS_CATALOG.find((card) => card.id === id);
}
