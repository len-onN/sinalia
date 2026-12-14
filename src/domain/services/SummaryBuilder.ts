import type { LibraryFeedbackItem } from '../entities/AppState';
import { LIBRARY_CARDS_CATALOG } from '../data/libraryCardsCatalog';
import type { FrequencyItem, HistoryAnalysisResult } from './HistoryAnalyzer';

const DEFAULT_SIGNAL_LABELS: Record<string, string> = {
  mandibula_tensa: 'Mandíbula ou ombros tensos',
  coracao_acelerado: 'Coração acelerado',
  cabeca_cheia: 'Cabeça "cheia" ou nebulosa',
  aperto_peito: 'Aperto no peito ou estômago',
  desconforto_termico: 'Calor ou frio desconfortável',
  inquietacao_fisica: 'Inquietação física / necessidade de mexer',
  cansaco_fisico: 'Cansaço físico / corpo pesado',
  nao_identifico: 'Não consigo identificar agora',
  ombros_rigidos: 'Ombros rígidos',
  fadiga_ocular: 'Fadiga ocular',
  tensao_pescoco: 'Tensão no pescoço',
  respiracao_calma: 'Respiração calma',
};

const DEFAULT_CONTEXT_LABELS: Record<string, string> = {
  em_casa: 'Em casa',
  ambiente_domestico: 'Em casa',
  trabalho_estudo: 'Trabalho / Estudo',
  transporte: 'Transporte',
  local_barulhento: 'Local barulhento',
  ruido_continuo: 'Ruído contínuo',
  luz_forte: 'Luz forte',
  multidao: 'Multidão',
  interacao_social: 'Interação social',
  mudanca_rotina: 'Mudança de rotina',
  sem_espaco_privado: 'Sem espaço privado',
};

const DEFAULT_CARD_TITLES: Record<string, string> = {
  'card-1': 'Soltar o Ar Mais Devagar (Respiração em 2 Tempos)',
  'card-2': 'Água Fria nos Pulsos ou na Nuca',
  'card-3': 'Força Suave na Parede ou nas Mãos (Alívio de Tensão)',
  'card-4': 'Focar em 1 Objeto ou Ponto Parado',
  'card-5': 'Pausa Curta de Redução Sensorial',
  'card-6': 'Movimento Repetitivo Seguro (Descarregar Inquietação)',
  'card-7': 'Checagem Básica do Corpo (Água, Fome e Conforto)',
  'card-8': 'Tempo Sem Exigência Social (Recarregar Bateria)',
};

function formatDecimalPtBr(value: number | null): string {
  if (value === null || Number.isNaN(value)) {
    return '—';
  }
  return value.toFixed(1).replace('.', ',');
}

export class SummaryBuilder {
  /**
   * Generates the exact 8-line clinical/personal consultation summary (.txt)
   * defined in Epic 2 specification. Pure domain service (zero React/DOM).
   */
  build(params: {
    analysis: HistoryAnalysisResult;
    libraryFeedback: Record<string, LibraryFeedbackItem>;
    resolveText?: (key: string) => string;
  }): string {
    const { analysis, libraryFeedback, resolveText } = params;

    const lookupSignal = (code: string): string => {
      if (resolveText) {
        const key = `checkin.signals.${code}`;
        const resolved = resolveText(key);
        if (resolved !== key) {
          return resolved;
        }
      }
      return DEFAULT_SIGNAL_LABELS[code] ?? code;
    };

    const lookupContext = (code: string): string => {
      if (resolveText) {
        const key = `checkin.contexts.${code}`;
        const resolved = resolveText(key);
        if (resolved !== key) {
          return resolved;
        }
      }
      return DEFAULT_CONTEXT_LABELS[code] ?? code;
    };

    const lookupCardTitle = (cardId: string, titleKey: string): string => {
      if (resolveText) {
        const resolved = resolveText(titleKey);
        if (resolved !== titleKey) {
          return resolved;
        }
      }
      return DEFAULT_CARD_TITLES[cardId] ?? cardId;
    };

    const formatFrequencyList = (
      items: FrequencyItem[],
      resolver: (code: string) => string,
    ): string => {
      if (items.length === 0) {
        return 'Nenhum registrado no período';
      }
      return items
        .map((item) => `${resolver(item.code)} (${item.count}x)`)
        .join(', ');
    };

    const helpfulCards = LIBRARY_CARDS_CATALOG.filter(
      (card) => libraryFeedback[card.id]?.rating === 'ajudou',
    ).map((card) => lookupCardTitle(card.id, card.titleKey));

    const estrategiasAjudaram =
      helpfulCards.length > 0
        ? helpfulCards.join(', ')
        : 'Nenhuma marcada até o momento';

    const lines = [
      `RESUMO DE AUTOPERCEPÇÃO — PERÍODO: ${analysis.startDateFormatted} a ${analysis.endDateFormatted}`,
      `Registros realizados: ${analysis.totalCheckins} check-ins (${analysis.daysWithoutRecords} dia(s) sem registro — pausa normal)`,
      `Média de bateria percebida: ${formatDecimalPtBr(analysis.avgEnergia)} / 5 | Média de carga ambiental: ${formatDecimalPtBr(analysis.avgAmbiente)} / 5`,
      `Sinais corporais mais frequentes: ${formatFrequencyList(analysis.topBodySignals, lookupSignal)}`,
      `Contextos mais associados a carga alta (>= 4): ${formatFrequencyList(analysis.topHighLoadContexts, lookupContext)}`,
      `Esforço social (masking) alto/exaustivo: ${analysis.highMaskingCount} registros | Dias sem descompressão: ${analysis.maxNoRecoveryStreak} seguidos`,
      `Estratégias da biblioteca marcadas como "Ajudou": ${estrategiasAjudaram}`,
      'Nota: Relato pessoal de apoio à conversa clínica. Não constitui avaliação diagnóstica.',
    ];

    return lines.join('\n');
  }
}

export const defaultSummaryBuilder = new SummaryBuilder();
export { SummaryBuilder as ConsultationSummaryBuilder };
