import { LIBRARY_CARDS_CATALOG } from '../data/libraryCardsCatalog';
import type {
  BodyResponseState,
  CheckinMode,
  CheckinRecord,
  PrecisionStamp,
  RecoveryStatus,
} from '../entities/AppState';
import type {
  BuildConsultationDossierParams,
  ConsultationDossierConfig,
  ConsultationDossierPayload,
  ConsultationTopicChipId,
  DossierCuratedEpisode,
  DossierDayGroup,
  DossierQuickPreset,
} from '../entities/ConsultationDossier';
import {
  formatDateKeyPtBr,
  HistoryAnalyzer,
  type HistoryPeriod,
  parseLocalDateKey,
  toLocalDateKey,
} from './HistoryAnalyzer';
import { SummaryBuilder } from './SummaryBuilder';

const DEMO_WAV_AUDIO_PREFIX = 'data:audio/wav;base64,';

const WEEKDAY_SHORT_KEYS: readonly string[] = [
  'dossier.weekday.sun',
  'dossier.weekday.mon',
  'dossier.weekday.tue',
  'dossier.weekday.wed',
  'dossier.weekday.thu',
  'dossier.weekday.fri',
  'dossier.weekday.sat',
];

const FALLBACK_TOPIC_LABELS: Record<ConsultationTopicChipId, string> = {
  masking_exhaustion: 'Exaustão por esforço social (masking) e tempo de recuperação',
  sensory_overload: 'Sobrecarga sensorial no ambiente (ruído, luz, multidão)',
  sleep_recovery: 'Dificuldade de descanso, sono ou descompressão após demandas',
  work_study_accommodations: 'Necessidade de acomodações no trabalho ou nos estudos',
  body_signals_alexithymia: 'Sinais físicos frequentes e percepção corporal no dia a dia',
  crisis_plan_review: 'Revisão de estratégias de autorregulação e plano de crise',
};

const FALLBACK_MODE_LABELS: Record<CheckinMode, string> = {
  relampago: 'Modo Relâmpago',
  corpo_ambiente: 'Corpo & Ambiente',
  energia_masking: 'Energia & Masking',
};

const FALLBACK_STAMP_LABELS: Record<PrecisionStamp, string> = {
  tempo_real: 'Em tempo real',
  memoria: 'De memória recente',
  estimativa: 'Estimativa aproximada',
  ajustado: 'Ajustado depois',
};

const FALLBACK_BODY_RESPONSE_LABELS: Record<BodyResponseState, string> = {
  estavel: 'Estável / regulado',
  agitado: 'Agitado / alerta alto',
  desligando: 'Desligando / travando',
};

const FALLBACK_RECOVERY_LABELS: Record<RecoveryStatus, string> = {
  sim: 'Sim, consegui descansar',
  pouco: 'Um pouco / parcial',
  nao: 'Não consegui descomprimir',
};

const FALLBACK_SIGNAL_LABELS: Record<string, string> = {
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

const FALLBACK_CONTEXT_LABELS: Record<string, string> = {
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

const FALLBACK_CARD_TITLES: Record<string, string> = {
  'card-1': 'Soltar o Ar Mais Devagar (Respiração em 2 Tempos)',
  'card-2': 'Água Fria nos Pulsos ou na Nuca',
  'card-3': 'Força Suave na Parede ou nas Mãos (Alívio de Tensão)',
  'card-4': 'Focar em 1 Objeto ou Ponto Parado',
  'card-5': 'Pausa Curta de Redução Sensorial',
  'card-6': 'Movimento Repetitivo Seguro (Descarregar Inquietação)',
  'card-7': 'Checagem Básica do Corpo (Água, Fome e Conforto)',
  'card-8': 'Tempo Sem Exigência Social (Recarregar Bateria)',
};

const FALLBACK_DOSSIER_TEXTS: Record<string, string> = {
  'dossier.doc_title': 'Dossiê Seletivo de Autopercepção para Consulta — Sinalia',
  'dossier.doc_generated_at': 'Gerado em: {dateTime}',
  'dossier.doc_holder_label': 'Titular: {name}',
  'dossier.scope_full_window':
    'Recorte integral do período: todos os {selected} registros entre {start} e {end} ({emptyDays} dia(s) sem registro — pausa normal)',
  'dossier.scope_curated_subset':
    'Recorte selecionado pelo titular: {selected} de {totalInWindow} registros entre {start} e {end} (dias/episódios específicos escolhidos para esta consulta)',
  'dossier.regulatory_disclaimer':
    'Relato pessoal estruturado pelo titular para apoio à comunicação em consulta. Não constitui laudo, prontuário médico ou avaliação diagnóstica.',
  'dossier.doc_agenda_heading': 'Pauta e Tópicos Prioritários para a Consulta',
  'dossier.doc_agenda_notes_heading': 'Observações e perguntas do titular',
  'dossier.doc_summary_heading': 'Resumo Executivo do Recorte',
  'dossier.doc_patterns_heading': 'Sinais Frequentes, Contextos e Estratégias que Ajudaram',
  'dossier.doc_patterns_signals': 'Sinais corporais mais frequentes',
  'dossier.doc_patterns_contexts': 'Contextos associados a carga alta (>= 4)',
  'dossier.doc_patterns_cooccurrence': 'Co-ocorrência recorrente observada',
  'dossier.doc_patterns_wear': 'Indicadores de desgaste e recuperação',
  'dossier.doc_patterns_wear_value':
    '{highMasking} registro(s) com masking alto (>= 3) | Maior sequência sem recuperação: {noRecoveryStreak}',
  'dossier.doc_patterns_wear_alert':
    'Observação: houve 3 ou mais registros seguidos de esforço alto ou ausência de recuperação no recorte.',
  'dossier.doc_patterns_helpful_cards': 'Estratégias da biblioteca marcadas como "Ajudou"',
  'dossier.doc_patterns_none': 'Nenhum registrado no recorte selecionado',
  'dossier.doc_episodes_heading': 'Registros Episódicos Selecionados ({count})',
  'dossier.doc_episode_mode_label': 'Modo',
  'dossier.doc_episode_stamp_label': 'Precisão',
  'dossier.doc_episode_energy_label': 'Energia',
  'dossier.doc_episode_sensory_label': 'Carga sensorial',
  'dossier.doc_episode_masking_label': 'Esforço social (masking)',
  'dossier.doc_episode_response_label': 'Estado corporal',
  'dossier.doc_episode_recovery_label': 'Recuperação / descompressão',
  'dossier.doc_episode_signals_label': 'Sinais corporais',
  'dossier.doc_episode_contexts_label': 'Contexto',
  'dossier.doc_episode_text_note_label': 'Anotação escrita autorizada pelo titular',
  'dossier.doc_episode_audio_txt_stamp':
    '[Áudio anexado no Dossiê Digital — gravado em {dateTime}]',
};

function interpolateTemplate(
  template: string,
  params?: Record<string, string | number>,
): string {
  if (!params) {
    return template;
  }
  return template.replace(/\{(\w+)\}/g, (_, token: string) => {
    const val = params[token];
    return val !== undefined ? String(val) : `{${token}}`;
  });
}

export function isValidIsoDateKey(value?: string): value is string {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }
  const parsed = parseLocalDateKey(value);
  return !Number.isNaN(parsed.getTime()) && toLocalDateKey(parsed) === value;
}

export function isHighDemandCheckin(record: CheckinRecord): boolean {
  return (
    (record.energia !== undefined && record.energia <= 2) ||
    (record.cargaSensorial !== undefined && record.cargaSensorial >= 4) ||
    (record.esforcoMasking !== undefined && record.esforcoMasking >= 3) ||
    record.recuperacao === 'nao'
  );
}

export function formatLocalDateTimePtBr(date: Date): string {
  const d = String(date.getDate()).padStart(2, '0');
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const y = date.getFullYear();
  const hh = String(date.getHours()).padStart(2, '0');
  const mm = String(date.getMinutes()).padStart(2, '0');
  return `${d}/${m}/${y} ${hh}:${mm}`;
}

export function formatShortLocalDateTimePtBr(date: Date): string {
  const d = String(date.getDate()).padStart(2, '0');
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const hh = String(date.getHours()).padStart(2, '0');
  const mm = String(date.getMinutes()).padStart(2, '0');
  return `${d}/${m} ${hh}:${mm}`;
}

function countInclusiveDays(startKey: string, endKey: string): number {
  const start = parseLocalDateKey(startKey);
  const end = parseLocalDateKey(endKey);
  if (start.getTime() > end.getTime()) {
    return 1;
  }
  let count = 0;
  const cursor = new Date(start.getTime());
  while (cursor.getTime() <= end.getTime() && count < 3660) {
    count += 1;
    cursor.setDate(cursor.getDate() + 1);
  }
  return count;
}

interface ResolvedWindowCandidates {
  candidates: CheckinRecord[];
  windowStartKey: string;
  windowEndKey: string;
  windowStartFormatted: string;
  windowEndFormatted: string;
  hasCustomWindow: boolean;
  windowEmptyDays: number;
}

export class ConsultationDossierBuilder {
  private readonly historyAnalyzer: HistoryAnalyzer;
  private readonly summaryBuilder: SummaryBuilder;

  constructor(
    historyAnalyzer: HistoryAnalyzer = new HistoryAnalyzer(),
    summaryBuilder: SummaryBuilder = new SummaryBuilder(),
  ) {
    this.historyAnalyzer = historyAnalyzer;
    this.summaryBuilder = summaryBuilder;
  }

  private resolveWindow(
    checkins: readonly CheckinRecord[],
    basePeriod: HistoryPeriod = '7d',
    customStartDate?: string,
    customEndDate?: string,
    referenceNow: Date = new Date(),
  ): ResolvedWindowCandidates {
    const validCheckins = checkins.filter(
      (c) => !Number.isNaN(new Date(c.timestamp).getTime()),
    );
    const sortedDesc = [...validCheckins].sort(
      (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime(),
    );

    if (isValidIsoDateKey(customStartDate) && isValidIsoDateKey(customEndDate)) {
      const [startKey, endKey] =
        customStartDate <= customEndDate
          ? [customStartDate, customEndDate]
          : [customEndDate, customStartDate];

      const candidates = sortedDesc.filter((record) => {
        const key = toLocalDateKey(new Date(record.timestamp));
        return key >= startKey && key <= endKey;
      });

      const totalDays = countInclusiveDays(startKey, endKey);
      const daysWithRecords = new Set(
        candidates.map((r) => toLocalDateKey(new Date(r.timestamp))),
      ).size;

      return {
        candidates,
        windowStartKey: startKey,
        windowEndKey: endKey,
        windowStartFormatted: formatDateKeyPtBr(startKey),
        windowEndFormatted: formatDateKeyPtBr(endKey),
        hasCustomWindow: true,
        windowEmptyDays: Math.max(0, totalDays - daysWithRecords),
      };
    }

    const windowAnalysis = this.historyAnalyzer.analyze(
      sortedDesc,
      basePeriod,
      referenceNow,
    );

    return {
      candidates: windowAnalysis.filteredRecords,
      windowStartKey: windowAnalysis.startDateKey,
      windowEndKey: windowAnalysis.endDateKey,
      windowStartFormatted: windowAnalysis.startDateFormatted,
      windowEndFormatted: windowAnalysis.endDateFormatted,
      hasCustomWindow: false,
      windowEmptyDays: windowAnalysis.daysWithoutRecords,
    };
  }

  filterWindowCandidates(
    checkins: readonly CheckinRecord[],
    basePeriod: HistoryPeriod = '7d',
    customStartDate?: string,
    customEndDate?: string,
    referenceNow: Date = new Date(),
  ): CheckinRecord[] {
    return this.resolveWindow(
      checkins,
      basePeriod,
      customStartDate,
      customEndDate,
      referenceNow,
    ).candidates;
  }

  groupCandidatesByDay(records: readonly CheckinRecord[]): DossierDayGroup[] {
    const validSorted = records
      .filter((c) => !Number.isNaN(new Date(c.timestamp).getTime()))
      .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

    const byDate = new Map<string, CheckinRecord[]>();
    for (const record of validSorted) {
      const dateKey = toLocalDateKey(new Date(record.timestamp));
      const list = byDate.get(dateKey);
      if (list) {
        list.push(record);
      } else {
        byDate.set(dateKey, [record]);
      }
    }

    const sortedDateKeysDesc = [...byDate.keys()].sort((a, b) => b.localeCompare(a));

    return sortedDateKeysDesc.map((dateKey) => {
      const dayRecords = byDate.get(dateKey) ?? [];
      const weekdayIndex = parseLocalDateKey(dateKey).getDay();
      const weekdayShortKey = WEEKDAY_SHORT_KEYS[weekdayIndex] ?? 'dossier.weekday.mon';

      return {
        dateKey,
        dateFormatted: formatDateKeyPtBr(dateKey),
        weekdayShortKey,
        records: dayRecords,
        hasHighDemand: dayRecords.some(isHighDemandCheckin),
        textNotesCount: dayRecords.filter((r) => Boolean(r.notaTexto?.trim())).length,
        audioNotesCount: dayRecords.filter((r) => Boolean(r.notaAudioUrl?.trim())).length,
      };
    });
  }

  /**
   * Returns candidate check-in IDs matching the quick preset.
   * LGPD Invariant: Never returns or auto-authorizes free-text or audio opt-in IDs.
   */
  applyQuickPreset(
    candidates: readonly CheckinRecord[],
    preset: DossierQuickPreset,
  ): string[] {
    if (preset === 'all_in_window') {
      return candidates.map((r) => r.id);
    }

    if (preset === 'high_demand_days') {
      const dayGroups = this.groupCandidatesByDay(candidates);
      const highDemandDateKeys = new Set(
        dayGroups.filter((g) => g.hasHighDemand).map((g) => g.dateKey),
      );
      return candidates
        .filter((r) => {
          const key = toLocalDateKey(new Date(r.timestamp));
          return isHighDemandCheckin(r) || highDemandDateKeys.has(key);
        })
        .map((r) => r.id);
    }

    // preset === 'with_diary_or_audio'
    return candidates
      .filter((r) => Boolean(r.notaTexto?.trim() || r.notaAudioUrl?.trim()))
      .map((r) => r.id);
  }

  /**
   * Pure helper applying a preset to a ConsultationDossierConfig while preserving
   * strict LGPD Opt-In (never adding IDs to selectedTextNoteIds or selectedAudioNoteIds).
   */
  applyPresetToConfig(
    config: ConsultationDossierConfig,
    candidates: readonly CheckinRecord[],
    preset: DossierQuickPreset,
  ): ConsultationDossierConfig {
    const nextSelectedIds = this.applyQuickPreset(candidates, preset);
    const nextIdSet = new Set(nextSelectedIds);

    return {
      ...config,
      selectedCheckinIds: nextSelectedIds,
      selectedTextNoteIds: config.selectedTextNoteIds.filter((id) => nextIdSet.has(id)),
      selectedAudioNoteIds: config.selectedAudioNoteIds.filter((id) => nextIdSet.has(id)),
    };
  }

  buildPayload(params: BuildConsultationDossierParams): ConsultationDossierPayload {
    const {
      allCheckins,
      config,
      libraryFeedback,
      holderDisplayName,
      resolveText,
      referenceNow = new Date(),
    } = params;

    const t = (key: string, vars?: Record<string, string | number>): string => {
      if (resolveText) {
        const resolved = resolveText(key, vars);
        if (resolved !== key) {
          return interpolateTemplate(resolved, vars);
        }
      }
      const fallback = FALLBACK_DOSSIER_TEXTS[key] ?? key;
      return interpolateTemplate(fallback, vars);
    };

    const lookupWithFallback = (
      key: string,
      fallbackMap: Record<string, string>,
      code: string,
    ): string => {
      if (resolveText) {
        const resolved = resolveText(key);
        if (resolved !== key) {
          return resolved;
        }
      }
      return fallbackMap[code] ?? code;
    };

    const windowMeta = this.resolveWindow(
      allCheckins,
      config.basePeriod,
      config.customStartDate,
      config.customEndDate,
      referenceNow,
    );

    const selectedIdSet = new Set(config.selectedCheckinIds);
    const selectedRecords = windowMeta.candidates.filter((r) => selectedIdSet.has(r.id));
    const candidateRecordsCount = windowMeta.candidates.length;
    const selectedRecordsCount = selectedRecords.length;
    const isCuratedSubset = selectedRecordsCount < candidateRecordsCount;

    const selectedDaysCount = new Set(
      selectedRecords.map((r) => toLocalDateKey(new Date(r.timestamp))),
    ).size;

    const subsetAnalysis = (() => {
      if (selectedRecords.length === 0) {
        return this.historyAnalyzer.analyze([], 'all', referenceNow);
      }

      if (!isCuratedSubset && !windowMeta.hasCustomWindow) {
        return this.historyAnalyzer.analyze(
          selectedRecords,
          config.basePeriod,
          referenceNow,
        );
      }

      const selectedDateKeys = selectedRecords.map((r) =>
        toLocalDateKey(new Date(r.timestamp)),
      );
      const maxDateKey = selectedDateKeys.reduce(
        (max, k) => (k > max ? k : max),
        selectedDateKeys[0],
      );
      return this.historyAnalyzer.analyze(
        selectedRecords,
        'all',
        parseLocalDateKey(maxDateKey),
      );
    })();

    const authorizedTextIds = new Set(config.selectedTextNoteIds);
    const authorizedAudioIds = new Set(config.selectedAudioNoteIds);

    const curatedEpisodes: DossierCuratedEpisode[] = selectedRecords.map((record) => {
      const hasText = Boolean(record.notaTexto && record.notaTexto.trim().length > 0);
      const hasAudio = Boolean(
        record.notaAudioUrl && record.notaAudioUrl.trim().length > 0,
      );

      return {
        record,
        includeTextNote: authorizedTextIds.has(record.id) && hasText,
        includeAudioNote: authorizedAudioIds.has(record.id) && hasAudio,
        isDemoAudio: Boolean(
          record.notaAudioUrl && record.notaAudioUrl.startsWith(DEMO_WAV_AUDIO_PREFIX),
        ),
      };
    });

    const includedTextNotesCount = curatedEpisodes.filter(
      (ep) => ep.includeTextNote,
    ).length;
    const includedAudioNotesCount = curatedEpisodes.filter(
      (ep) => ep.includeAudioNote,
    ).length;

    const simpleResolveText = resolveText
      ? (key: string) => resolveText(key)
      : undefined;

    const executiveSummaryTxt = config.includeExecutiveSummary
      ? this.summaryBuilder.build({
          analysis: subsetAnalysis,
          libraryFeedback,
          resolveText: simpleResolveText,
        })
      : '';

    const resolvedTopics = config.selectedTopicChips.map((chipId) => {
      const key = `dossier.topics.${chipId}`;
      if (resolveText) {
        const resolved = resolveText(key);
        if (resolved !== key) {
          return resolved;
        }
      }
      return FALLBACK_TOPIC_LABELS[chipId] ?? chipId;
    });

    const trimmedAgendaNotes = config.customAgendaNotes.trim();
    const trimmedHolderName = holderDisplayName?.trim() || undefined;

    const emptyDaysForFullWindow = windowMeta.hasCustomWindow
      ? windowMeta.windowEmptyDays
      : subsetAnalysis.daysWithoutRecords;

    const scopeTransparencyDeclaration = isCuratedSubset
      ? t('dossier.scope_curated_subset', {
          selected: selectedRecordsCount,
          totalInWindow: candidateRecordsCount,
          start: windowMeta.windowStartFormatted,
          end: windowMeta.windowEndFormatted,
        })
      : t('dossier.scope_full_window', {
          selected: selectedRecordsCount,
          start: windowMeta.windowStartFormatted,
          end: windowMeta.windowEndFormatted,
          emptyDays: emptyDaysForFullWindow,
        });

    const detailedPlainText = this.buildDetailedPlainText({
      referenceNow,
      holderDisplayName: trimmedHolderName,
      scopeTransparencyDeclaration,
      resolvedTopics,
      customAgendaNotes: trimmedAgendaNotes,
      config,
      subsetAnalysis,
      executiveSummaryTxt,
      libraryFeedback,
      curatedEpisodes,
      t,
      lookupWithFallback,
    });

    return {
      generatedAtIso: referenceNow.toISOString(),
      holderDisplayName: trimmedHolderName,
      isCuratedSubset,
      candidateRecordsCount,
      selectedRecordsCount,
      selectedDaysCount,
      includedTextNotesCount,
      includedAudioNotesCount,
      windowStartFormatted: windowMeta.windowStartFormatted,
      windowEndFormatted: windowMeta.windowEndFormatted,
      subsetAnalysis,
      executiveSummaryTxt,
      curatedEpisodes,
      resolvedTopics,
      customAgendaNotes: trimmedAgendaNotes,
      detailedPlainText,
    };
  }

  private buildDetailedPlainText(params: {
    referenceNow: Date;
    holderDisplayName?: string;
    scopeTransparencyDeclaration: string;
    resolvedTopics: string[];
    customAgendaNotes: string;
    config: ConsultationDossierConfig;
    subsetAnalysis: ConsultationDossierPayload['subsetAnalysis'];
    executiveSummaryTxt: string;
    libraryFeedback: BuildConsultationDossierParams['libraryFeedback'];
    curatedEpisodes: DossierCuratedEpisode[];
    t: (key: string, vars?: Record<string, string | number>) => string;
    lookupWithFallback: (
      key: string,
      fallbackMap: Record<string, string>,
      code: string,
    ) => string;
  }): string {
    const {
      referenceNow,
      holderDisplayName,
      scopeTransparencyDeclaration,
      resolvedTopics,
      customAgendaNotes,
      config,
      subsetAnalysis,
      executiveSummaryTxt,
      libraryFeedback,
      curatedEpisodes,
      t,
      lookupWithFallback,
    } = params;

    const sections: string[] = [];

    // 1. Header + Generation Timestamp + Optional Holder Name + Scope Transparency
    const headerLines: string[] = [
      t('dossier.doc_title').toUpperCase(),
      t('dossier.doc_generated_at', {
        dateTime: formatLocalDateTimePtBr(referenceNow),
      }),
    ];
    if (holderDisplayName) {
      headerLines.push(t('dossier.doc_holder_label', { name: holderDisplayName }));
    }
    headerLines.push(scopeTransparencyDeclaration);
    sections.push(headerLines.join('\n'));

    // 2. Priority Agenda / Consultation Topics (if chips or custom notes present)
    if (resolvedTopics.length > 0 || customAgendaNotes.length > 0) {
      const agendaLines: string[] = [`=== ${t('dossier.doc_agenda_heading')} ===`];
      for (const topic of resolvedTopics) {
        agendaLines.push(`- ${topic}`);
      }
      if (customAgendaNotes.length > 0) {
        agendaLines.push(`${t('dossier.doc_agenda_notes_heading')}: ${customAgendaNotes}`);
      }
      sections.push(agendaLines.join('\n'));
    }

    // 3. Executive Summary & Subset Averages (if checked)
    if (config.includeExecutiveSummary && executiveSummaryTxt.length > 0) {
      sections.push(
        [`=== ${t('dossier.doc_summary_heading')} ===`, executiveSummaryTxt].join('\n'),
      );
    }

    // 4. Patterns, Frequent Body Signals & Helpful Library Strategies (if checked)
    if (config.includePatternsAndLibrary) {
      const lookupSignal = (code: string) =>
        lookupWithFallback(`checkin.signals.${code}`, FALLBACK_SIGNAL_LABELS, code);
      const lookupContext = (code: string) =>
        lookupWithFallback(`checkin.contexts.${code}`, FALLBACK_CONTEXT_LABELS, code);

      const signalsFormatted =
        subsetAnalysis.topBodySignals.length > 0
          ? subsetAnalysis.topBodySignals
              .map((item) => `${lookupSignal(item.code)} (${item.count}x)`)
              .join(', ')
          : t('dossier.doc_patterns_none');

      const contextsFormatted =
        subsetAnalysis.topHighLoadContexts.length > 0
          ? subsetAnalysis.topHighLoadContexts
              .map((item) => `${lookupContext(item.code)} (${item.count}x)`)
              .join(', ')
          : t('dossier.doc_patterns_none');

      const helpfulCards = LIBRARY_CARDS_CATALOG.filter(
        (card) => libraryFeedback[card.id]?.rating === 'ajudou',
      ).map((card) =>
        lookupWithFallback(card.titleKey, FALLBACK_CARD_TITLES, card.id),
      );

      const patternLines: string[] = [
        `=== ${t('dossier.doc_patterns_heading')} ===`,
        `${t('dossier.doc_patterns_signals')}: ${signalsFormatted}`,
        `${t('dossier.doc_patterns_contexts')}: ${contextsFormatted}`,
      ];

      if (subsetAnalysis.topCooccurrence) {
        const co = subsetAnalysis.topCooccurrence;
        patternLines.push(
          `${t('dossier.doc_patterns_cooccurrence')}: ${lookupSignal(co.signalCode)} + ${lookupContext(co.contextCode)} (${co.count}x)`,
        );
      }

      patternLines.push(
        `${t('dossier.doc_patterns_wear')}: ${t('dossier.doc_patterns_wear_value', {
          highMasking: subsetAnalysis.highMaskingCount,
          noRecoveryStreak: subsetAnalysis.maxNoRecoveryStreak,
        })}`,
      );

      if (subsetAnalysis.hasCumulativeWearAlert) {
        patternLines.push(t('dossier.doc_patterns_wear_alert'));
      }

      patternLines.push(
        `${t('dossier.doc_patterns_helpful_cards')}: ${
          helpfulCards.length > 0 ? helpfulCards.join(', ') : t('dossier.doc_patterns_none')
        }`,
      );

      sections.push(patternLines.join('\n'));
    }

    // 5. Curated Episodic Records (strict LGPD Opt-In for free-text and audio notes)
    const episodeLines: string[] = [
      `=== ${t('dossier.doc_episodes_heading', { count: curatedEpisodes.length })} ===`,
    ];

    if (curatedEpisodes.length === 0) {
      episodeLines.push(t('dossier.doc_patterns_none'));
    } else {
      for (const episode of curatedEpisodes) {
        const { record } = episode;
        const recordDate = new Date(record.timestamp);
        const dateTimeStr = formatLocalDateTimePtBr(recordDate);
        const shortDateTimeStr = formatShortLocalDateTimePtBr(recordDate);

        const modeLabel = lookupWithFallback(
          `checkin.mode_${record.mode}_title`,
          FALLBACK_MODE_LABELS,
          record.mode,
        );
        const stampLabel = lookupWithFallback(
          `checkin.stamp_${record.seloPrecisao}`,
          FALLBACK_STAMP_LABELS,
          record.seloPrecisao,
        );

        const metricParts: string[] = [];
        if (record.energia !== undefined) {
          metricParts.push(
            `${t('dossier.doc_episode_energy_label')}: ${record.energia}/5`,
          );
        }
        if (record.cargaSensorial !== undefined) {
          metricParts.push(
            `${t('dossier.doc_episode_sensory_label')}: ${record.cargaSensorial}/5`,
          );
        }
        if (record.esforcoMasking !== undefined) {
          metricParts.push(
            `${t('dossier.doc_episode_masking_label')}: ${record.esforcoMasking}/4`,
          );
        }
        if (record.estadoResposta !== undefined) {
          const respLabel = lookupWithFallback(
            `checkin.body_response_${record.estadoResposta}`,
            FALLBACK_BODY_RESPONSE_LABELS,
            record.estadoResposta,
          );
          metricParts.push(`${t('dossier.doc_episode_response_label')}: ${respLabel}`);
        }
        if (record.recuperacao !== undefined) {
          const recLabel = lookupWithFallback(
            `checkin.recovery_${record.recuperacao}`,
            FALLBACK_RECOVERY_LABELS,
            record.recuperacao,
          );
          metricParts.push(`${t('dossier.doc_episode_recovery_label')}: ${recLabel}`);
        }

        const singleEpisodeLines: string[] = [
          `• ${dateTimeStr} | ${t('dossier.doc_episode_mode_label')}: ${modeLabel} | ${t('dossier.doc_episode_stamp_label')}: ${stampLabel}`,
        ];

        if (metricParts.length > 0) {
          singleEpisodeLines.push(`  ${metricParts.join(' | ')}`);
        }

        if (record.sinaisCorporais.length > 0) {
          const sigs = record.sinaisCorporais
            .map((code) =>
              lookupWithFallback(
                `checkin.signals.${code}`,
                FALLBACK_SIGNAL_LABELS,
                code,
              ),
            )
            .join(', ');
          singleEpisodeLines.push(
            `  ${t('dossier.doc_episode_signals_label')}: ${sigs}`,
          );
        }

        if (record.contexto.length > 0) {
          const ctxs = record.contexto
            .map((code) =>
              lookupWithFallback(
                `checkin.contexts.${code}`,
                FALLBACK_CONTEXT_LABELS,
                code,
              ),
            )
            .join(', ');
          singleEpisodeLines.push(
            `  ${t('dossier.doc_episode_contexts_label')}: ${ctxs}`,
          );
        }

        // Strict LGPD Opt-In: free-text note included ONLY when explicitly authorized
        if (episode.includeTextNote && record.notaTexto) {
          singleEpisodeLines.push(
            `  ${t('dossier.doc_episode_text_note_label')}: "${record.notaTexto.trim()}"`,
          );
        }

        // Strict LGPD Opt-In: audio note stamp included ONLY when explicitly authorized
        if (episode.includeAudioNote && record.notaAudioUrl) {
          singleEpisodeLines.push(
            `  ${t('dossier.doc_episode_audio_txt_stamp', { dateTime: shortDateTimeStr })}`,
          );
        }

        episodeLines.push(singleEpisodeLines.join('\n'));
      }
    }

    sections.push(episodeLines.join('\n\n'));

    // 6. Fixed Ethical / Regulatory Disclaimer Footer
    sections.push(`---\n${t('dossier.regulatory_disclaimer')}`);

    return sections.join('\n\n');
  }
}

export const defaultConsultationDossierBuilder = new ConsultationDossierBuilder();
