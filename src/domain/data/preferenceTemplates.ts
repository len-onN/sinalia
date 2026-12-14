import type { CardCategory } from '../entities/AppState';

/** Modelo pronto de cartão de preferências e acomodações para ambientes cotidianos. */
export interface PreferenceCardTemplate {
  id: string;
  categoria: CardCategory;
  defaultTom: 'cordial' | 'direto';
  defaultMencionarAutismo: boolean;
  titleKey: string;
  summaryKey: string;
  helpsKeys: readonly string[];
  avoidKeys: readonly string[];
  baseTextKey: string;
}

/** Catálogo dos 7 modelos sugeridos definidos na especificação do Épico 3. */
export const PREFERENCE_CARD_TEMPLATES: readonly PreferenceCardTemplate[] = [
  {
    id: 'tpl-alimentacao',
    categoria: 'alimentacao',
    defaultTom: 'cordial',
    defaultMencionarAutismo: false,
    titleKey: 'cards.templates.alimentacao.title',
    summaryKey: 'cards.templates.alimentacao.summary',
    helpsKeys: [
      'cards.templates.alimentacao.helps_1',
      'cards.templates.alimentacao.helps_2',
      'cards.templates.alimentacao.helps_3',
      'cards.templates.alimentacao.helps_4',
      'cards.templates.alimentacao.helps_5',
    ],
    avoidKeys: [
      'cards.templates.alimentacao.avoid_1',
      'cards.templates.alimentacao.avoid_2',
      'cards.templates.alimentacao.avoid_3',
    ],
    baseTextKey: 'cards.templates.alimentacao.base_text',
  },
  {
    id: 'tpl-estetica',
    categoria: 'estetica',
    defaultTom: 'cordial',
    defaultMencionarAutismo: false,
    titleKey: 'cards.templates.estetica.title',
    summaryKey: 'cards.templates.estetica.summary',
    helpsKeys: [
      'cards.templates.estetica.helps_1',
      'cards.templates.estetica.helps_2',
      'cards.templates.estetica.helps_3',
      'cards.templates.estetica.helps_4',
      'cards.templates.estetica.helps_5',
    ],
    avoidKeys: [
      'cards.templates.estetica.avoid_1',
      'cards.templates.estetica.avoid_2',
      'cards.templates.estetica.avoid_3',
    ],
    baseTextKey: 'cards.templates.estetica.base_text',
  },
  {
    id: 'tpl-saude',
    categoria: 'saude',
    defaultTom: 'cordial',
    defaultMencionarAutismo: false,
    titleKey: 'cards.templates.saude.title',
    summaryKey: 'cards.templates.saude.summary',
    helpsKeys: [
      'cards.templates.saude.helps_1',
      'cards.templates.saude.helps_2',
      'cards.templates.saude.helps_3',
      'cards.templates.saude.helps_4',
      'cards.templates.saude.helps_5',
    ],
    avoidKeys: [
      'cards.templates.saude.avoid_1',
      'cards.templates.saude.avoid_2',
      'cards.templates.saude.avoid_3',
    ],
    baseTextKey: 'cards.templates.saude.base_text',
  },
  {
    id: 'tpl-trabalho',
    categoria: 'trabalho',
    defaultTom: 'direto',
    defaultMencionarAutismo: false,
    titleKey: 'cards.templates.trabalho.title',
    summaryKey: 'cards.templates.trabalho.summary',
    helpsKeys: [
      'cards.templates.trabalho.helps_1',
      'cards.templates.trabalho.helps_2',
      'cards.templates.trabalho.helps_3',
      'cards.templates.trabalho.helps_4',
      'cards.templates.trabalho.helps_5',
    ],
    avoidKeys: [
      'cards.templates.trabalho.avoid_1',
      'cards.templates.trabalho.avoid_2',
      'cards.templates.trabalho.avoid_3',
    ],
    baseTextKey: 'cards.templates.trabalho.base_text',
  },
  {
    id: 'tpl-educacao',
    categoria: 'educacao',
    defaultTom: 'direto',
    defaultMencionarAutismo: false,
    titleKey: 'cards.templates.educacao.title',
    summaryKey: 'cards.templates.educacao.summary',
    helpsKeys: [
      'cards.templates.educacao.helps_1',
      'cards.templates.educacao.helps_2',
      'cards.templates.educacao.helps_3',
      'cards.templates.educacao.helps_4',
      'cards.templates.educacao.helps_5',
    ],
    avoidKeys: [
      'cards.templates.educacao.avoid_1',
      'cards.templates.educacao.avoid_2',
      'cards.templates.educacao.avoid_3',
    ],
    baseTextKey: 'cards.templates.educacao.base_text',
  },
  {
    id: 'tpl-geral',
    categoria: 'geral',
    defaultTom: 'cordial',
    defaultMencionarAutismo: false,
    titleKey: 'cards.templates.geral.title',
    summaryKey: 'cards.templates.geral.summary',
    helpsKeys: [
      'cards.templates.geral.helps_1',
      'cards.templates.geral.helps_2',
      'cards.templates.geral.helps_3',
      'cards.templates.geral.helps_4',
      'cards.templates.geral.helps_5',
      'cards.templates.geral.helps_6',
    ],
    avoidKeys: [
      'cards.templates.geral.avoid_1',
      'cards.templates.geral.avoid_2',
      'cards.templates.geral.avoid_3',
    ],
    baseTextKey: 'cards.templates.geral.base_text',
  },
  {
    id: 'tpl-viagem',
    categoria: 'viagem',
    defaultTom: 'cordial',
    defaultMencionarAutismo: false,
    titleKey: 'cards.templates.viagem.title',
    summaryKey: 'cards.templates.viagem.summary',
    helpsKeys: [
      'cards.templates.viagem.helps_1',
      'cards.templates.viagem.helps_2',
      'cards.templates.viagem.helps_3',
      'cards.templates.viagem.helps_4',
    ],
    avoidKeys: [
      'cards.templates.viagem.avoid_1',
      'cards.templates.viagem.avoid_2',
      'cards.templates.viagem.avoid_3',
    ],
    baseTextKey: 'cards.templates.viagem.base_text',
  },
];
