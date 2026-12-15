import type { CheckinRecord, LibraryFeedbackItem } from './AppState';
import type { HistoryAnalysisResult, HistoryPeriod } from '../services/HistoryAnalyzer';

export type ConsultationExportMode = 'quick_txt' | 'detailed_dossier';

export type DossierQuickPreset =
  | 'all_in_window'
  | 'high_demand_days'
  | 'with_diary_or_audio';

export type DossierAudioExportMode = 'embed_playable' | 'metadata_only';

export type ConsultationTopicChipId =
  | 'masking_exhaustion'
  | 'sensory_overload'
  | 'sleep_recovery'
  | 'work_study_accommodations'
  | 'body_signals_alexithymia'
  | 'crisis_plan_review';

export const CONSULTATION_TOPIC_CHIP_IDS: readonly ConsultationTopicChipId[] = [
  'masking_exhaustion',
  'sensory_overload',
  'sleep_recovery',
  'work_study_accommodations',
  'body_signals_alexithymia',
  'crisis_plan_review',
] as const;

export interface ConsultationDossierConfig {
  basePeriod: HistoryPeriod; // '7d' | '14d' | 'all'
  customStartDate?: string; // 'YYYY-MM-DD' opcional (sobrepõe basePeriod quando ambos start/end válidos)
  customEndDate?: string; // 'YYYY-MM-DD' opcional
  selectedCheckinIds: string[]; // IDs exatos de CheckinRecord incluídos no dossiê
  includeExecutiveSummary: boolean; // default: true
  includeVisualChart: boolean; // default: true
  includeMetricTable: boolean; // default: true
  includePatternsAndLibrary: boolean; // default: true
  selectedTextNoteIds: string[]; // default: [] (Opt-In estrito LGPD)
  selectedAudioNoteIds: string[]; // default: [] (Opt-In estrito LGPD)
  audioExportMode: DossierAudioExportMode; // default: 'embed_playable'
  selectedTopicChips: ConsultationTopicChipId[]; // default: []
  customAgendaNotes: string; // default: ''
  secondaryChartMetric: 'sensory' | 'masking'; // default: 'sensory'
}

export interface DossierDayGroup {
  dateKey: string; // 'YYYY-MM-DD' em calendário local
  dateFormatted: string; // 'DD/MM/AAAA'
  weekdayShortKey: string; // ex.: 'dossier.weekday.mon'
  records: CheckinRecord[]; // ordenados do mais recente ao mais antigo no dia
  hasHighDemand: boolean; // energia <= 2 || cargaSensorial >= 4 || esforcoMasking >= 3 || recuperacao === 'nao'
  textNotesCount: number;
  audioNotesCount: number;
}

export interface DossierCuratedEpisode {
  record: CheckinRecord;
  includeTextNote: boolean; // true somente se record.id in selectedTextNoteIds && Boolean(record.notaTexto)
  includeAudioNote: boolean; // true somente se record.id in selectedAudioNoteIds && Boolean(record.notaAudioUrl)
  isDemoAudio: boolean;
}

export interface ConsultationDossierPayload {
  generatedAtIso: string;
  holderDisplayName?: string;
  isCuratedSubset: boolean; // true quando selectedRecords.length < candidateRecords.length
  candidateRecordsCount: number;
  selectedRecordsCount: number;
  selectedDaysCount: number;
  includedTextNotesCount: number;
  includedAudioNotesCount: number;
  windowStartFormatted: string;
  windowEndFormatted: string;
  subsetAnalysis: HistoryAnalysisResult;
  executiveSummaryTxt: string;
  curatedEpisodes: DossierCuratedEpisode[]; // ordenados cronologicamente (mais recente -> mais antigo)
  resolvedTopics: string[];
  customAgendaNotes: string;
  detailedPlainText: string; // saída .txt completa pronta para copiar/baixar
}

export interface BuildConsultationDossierParams {
  allCheckins: readonly CheckinRecord[];
  config: ConsultationDossierConfig;
  libraryFeedback: Record<string, LibraryFeedbackItem>;
  holderDisplayName?: string;
  resolveText?: (key: string, params?: Record<string, string | number>) => string;
  referenceNow?: Date;
}

export function createDefaultConsultationDossierConfig(
  selectedCheckinIds: string[] = [],
  basePeriod: HistoryPeriod = '7d',
): ConsultationDossierConfig {
  return {
    basePeriod,
    selectedCheckinIds: [...selectedCheckinIds],
    includeExecutiveSummary: true,
    includeVisualChart: true,
    includeMetricTable: true,
    includePatternsAndLibrary: true,
    selectedTextNoteIds: [],
    selectedAudioNoteIds: [],
    audioExportMode: 'embed_playable',
    selectedTopicChips: [],
    customAgendaNotes: '',
    secondaryChartMetric: 'sensory',
  };
}
