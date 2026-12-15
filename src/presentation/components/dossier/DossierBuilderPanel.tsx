import React, { useId } from 'react';
import {
  AlertTriangle,
  Calendar,
  Check,
  Copy,
  Download,
  Eye,
  FileCode2,
  FileText,
  Printer,
  RotateCcw,
  ShieldCheck,
  Volume2,
  XCircle,
} from 'lucide-react';
import type { CheckinRecord } from '../../../domain/entities/AppState';
import {
  CONSULTATION_TOPIC_CHIP_IDS,
  type ConsultationDossierConfig,
  type ConsultationDossierPayload,
  type ConsultationTopicChipId,
  type DossierAudioExportMode,
  type DossierDayGroup,
  type DossierQuickPreset,
} from '../../../domain/entities/ConsultationDossier';
import {
  formatLocalDateTimePtBr,
  isValidIsoDateKey,
} from '../../../domain/services/ConsultationDossierBuilder';
import { formatDateKeyPtBr } from '../../../domain/services/HistoryAnalyzer';
import { sanitizeSafeAudioDataUrl } from '../../../infrastructure/dossier/DossierFileDownloader';
import { useTranslator } from '../../hooks/useText';
import { SegmentedScale } from '../primitives/SegmentedScale';
import { SelectableChip } from '../primitives/SelectableChip';

export interface DossierBuilderPanelProps {
  config: ConsultationDossierConfig;
  dayGroups: DossierDayGroup[];
  payload: ConsultationDossierPayload;
  sharedDevice: boolean;
  copiedDetailedTxt: boolean;
  onApplyPreset: (preset: DossierQuickPreset) => void;
  onClearSelection: () => void;
  onChangeCustomDate: (field: 'customStartDate' | 'customEndDate', value: string) => void;
  onClearCustomDates: () => void;
  onToggleDayGroup: (dayGroup: DossierDayGroup) => void;
  onToggleSingleRecord: (recordId: string) => void;
  onToggleTopicChip: (topicId: ConsultationTopicChipId) => void;
  onChangeAgendaNotes: (notes: string) => void;
  onToggleSection: (
    sectionKey:
      | 'includeExecutiveSummary'
      | 'includeVisualChart'
      | 'includeMetricTable'
      | 'includePatternsAndLibrary',
  ) => void;
  onChangeSecondaryChartMetric: (metric: 'sensory' | 'masking') => void;
  onToggleTextNote: (recordId: string) => void;
  onToggleAudioNote: (recordId: string) => void;
  onClearAllOptIn: () => void;
  onChangeAudioExportMode: (mode: DossierAudioExportMode) => void;
  onDownloadSingleAudio: (record: CheckinRecord) => void;
  onOpenScreenMode: () => void;
  onDownloadHtml: () => void;
  onPrintA4: () => void;
  onCopyDetailedTxt: () => void;
  onDownloadDetailedTxt: () => void;
}

function formatTimeOnly(iso: string): string {
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) {
    return iso;
  }
  const hh = String(parsed.getHours()).padStart(2, '0');
  const mm = String(parsed.getMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
}

export const DossierBuilderPanel: React.FC<DossierBuilderPanelProps> = ({
  config,
  dayGroups,
  payload,
  sharedDevice,
  copiedDetailedTxt,
  onApplyPreset,
  onClearSelection,
  onChangeCustomDate,
  onClearCustomDates,
  onToggleDayGroup,
  onToggleSingleRecord,
  onToggleTopicChip,
  onChangeAgendaNotes,
  onToggleSection,
  onChangeSecondaryChartMetric,
  onToggleTextNote,
  onToggleAudioNote,
  onClearAllOptIn,
  onChangeAudioExportMode,
  onDownloadSingleAudio,
  onOpenScreenMode,
  onDownloadHtml,
  onPrintA4,
  onCopyDetailedTxt,
  onDownloadDetailedTxt,
}) => {
  const t = useTranslator();
  const baseId = useId();
  const startDateInputId = `${baseId}-start-date`;
  const endDateInputId = `${baseId}-end-date`;
  const agendaTextareaId = `${baseId}-agenda-notes`;

  const selectedIdSet = new Set(config.selectedCheckinIds);
  const hasCustomWindowActive =
    isValidIsoDateKey(config.customStartDate) &&
    isValidIsoDateKey(config.customEndDate);
  const hasAnyCustomDateInput = Boolean(
    config.customStartDate || config.customEndDate,
  );

  const episodesWithDiaryOrAudio = payload.curatedEpisodes.filter((ep) =>
    Boolean(ep.record.notaTexto?.trim() || ep.record.notaAudioUrl?.trim()),
  );

  const hasAnyOptInSelected =
    payload.includedTextNotesCount > 0 ||
    payload.includedAudioNotesCount > 0;

  const hasNoRecordsSelected = payload.selectedRecordsCount === 0;

  return (
    <div className="space-y-6 pt-2 min-w-0">
      {/* Bloco 1 — Dias e Registros do Recorte */}
      <div className="rounded-2xl border border-border bg-bg p-4 sm:p-5 space-y-4 min-w-0">
        <div className="space-y-1">
          <h3 className="text-lg font-bold text-text break-words">
            {t('dossier.step1_title')}
          </h3>
          <p className="text-sm sm:text-base text-text-muted leading-relaxed break-words">
            {t('dossier.step1_help')}
          </p>
        </div>

        {/* Presets rápidos de seleção */}
        <div
          role="group"
          aria-label={t('dossier.presets_legend')}
          className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-1 lg:grid-cols-2 gap-2.5 min-w-0"
        >
          <button
            type="button"
            onClick={() => onApplyPreset('all_in_window')}
            className="min-h-[3rem] px-3.5 py-2.5 rounded-xl border border-border-strong bg-surface text-text font-semibold text-sm sm:text-base inline-flex items-center justify-center gap-2 hover:bg-surface-muted min-w-0 break-words"
          >
            <Check className="w-4 h-4 text-primary shrink-0" aria-hidden="true" />
            <span className="break-words">{t('dossier.preset_all_in_window')}</span>
          </button>

          <button
            type="button"
            onClick={() => onApplyPreset('high_demand_days')}
            className="min-h-[3rem] px-3.5 py-2.5 rounded-xl border border-border-strong bg-surface text-text font-semibold text-sm sm:text-base inline-flex items-center justify-center gap-2 hover:bg-surface-muted min-w-0 break-words"
          >
            <span className="break-words">
              {t('dossier.preset_high_demand_days')}
            </span>
          </button>

          <button
            type="button"
            onClick={() => onApplyPreset('with_diary_or_audio')}
            className="min-h-[3rem] px-3.5 py-2.5 rounded-xl border border-border-strong bg-surface text-text font-semibold text-sm sm:text-base inline-flex items-center justify-center gap-2 hover:bg-surface-muted min-w-0 break-words"
          >
            <span className="break-words">
              {t('dossier.preset_with_diary_or_audio')}
            </span>
          </button>

          <button
            type="button"
            onClick={onClearSelection}
            className="min-h-[3rem] px-3.5 py-2.5 rounded-xl border border-border bg-surface text-text font-semibold text-sm sm:text-base inline-flex items-center justify-center gap-2 hover:border-border-strong min-w-0 break-words"
          >
            <XCircle className="w-4 h-4 text-text-muted shrink-0" aria-hidden="true" />
            <span className="break-words">{t('dossier.clear_selection_cta')}</span>
          </button>
        </div>

        {/* Filtro opcional de datas específicas (De / Até) */}
        <details
          open={hasAnyCustomDateInput}
          className="rounded-xl border border-border bg-surface p-3.5 min-w-0"
        >
          <summary className="cursor-pointer min-h-[3rem] flex flex-wrap items-center justify-between gap-2 font-semibold text-sm sm:text-base text-text">
            <span className="inline-flex items-center gap-2 min-w-0 break-words">
              <Calendar className="w-4 h-4 text-primary shrink-0" aria-hidden="true" />
              <span className="break-words">{t('dossier.custom_dates_summary')}</span>
            </span>
            {hasCustomWindowActive &&
              config.customStartDate &&
              config.customEndDate && (
                <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-surface-muted border border-border-strong text-text">
                  {t('dossier.custom_dates_active_badge', {
                    start: formatDateKeyPtBr(config.customStartDate),
                    end: formatDateKeyPtBr(config.customEndDate),
                  })}
                </span>
              )}
          </summary>

          <div className="pt-3 space-y-3 min-w-0">
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-1 lg:grid-cols-2 gap-3 min-w-0">
              <div className="flex flex-col gap-1.5 min-w-0">
                <label
                  htmlFor={startDateInputId}
                  className="text-sm font-semibold text-text"
                >
                  {t('dossier.start_date_label')}
                </label>
                <input
                  id={startDateInputId}
                  type="date"
                  value={config.customStartDate ?? ''}
                  onChange={(e) =>
                    onChangeCustomDate('customStartDate', e.target.value)
                  }
                  className="w-full min-w-0 min-h-[3rem] px-3 py-2 rounded-xl border border-border-strong bg-bg text-text text-base"
                />
              </div>

              <div className="flex flex-col gap-1.5 min-w-0">
                <label
                  htmlFor={endDateInputId}
                  className="text-sm font-semibold text-text"
                >
                  {t('dossier.end_date_label')}
                </label>
                <input
                  id={endDateInputId}
                  type="date"
                  value={config.customEndDate ?? ''}
                  onChange={(e) =>
                    onChangeCustomDate('customEndDate', e.target.value)
                  }
                  className="w-full min-w-0 min-h-[3rem] px-3 py-2 rounded-xl border border-border-strong bg-bg text-text text-base"
                />
              </div>
            </div>

            {hasAnyCustomDateInput && (
              <button
                type="button"
                onClick={onClearCustomDates}
                className="min-h-[3rem] px-4 py-2 rounded-xl border border-border-strong bg-bg text-text font-semibold text-sm inline-flex items-center gap-2 hover:bg-surface-muted"
              >
                <RotateCcw className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{t('dossier.clear_custom_dates_cta')}</span>
              </button>
            )}
          </div>
        </details>

        {/* Contador vivo calmo (role="status") */}
        <div
          role="status"
          aria-live="polite"
          className="rounded-xl border-2 border-border-strong bg-surface p-3.5 text-sm sm:text-base font-semibold text-text leading-relaxed break-words"
        >
          {t('dossier.selection_full_status', {
            selected: payload.selectedRecordsCount,
            total: payload.candidateRecordsCount,
            days: payload.selectedDaysCount,
            notes: payload.includedTextNotesCount,
            audios: payload.includedAudioNotesCount,
          })}
        </div>

        {/* Lista agrupada por Dia (DossierDayGroup) */}
        {dayGroups.length === 0 ? (
          <p className="rounded-xl border border-border bg-surface p-4 text-sm sm:text-base text-text-muted">
            {t('dossier.empty_window_notice')}
          </p>
        ) : (
          <div className="space-y-3 min-w-0">
            {dayGroups.map((group) => {
              const selectedInDayCount = group.records.filter((r) =>
                selectedIdSet.has(r.id),
              ).length;
              const allDaySelected =
                group.records.length > 0 &&
                selectedInDayCount === group.records.length;
              const isPartialDay =
                selectedInDayCount > 0 &&
                selectedInDayCount < group.records.length;

              const descBadges: string[] = [];
              if (group.hasHighDemand) {
                descBadges.push(t('dossier.day_high_demand_badge'));
              }
              if (group.textNotesCount > 0) {
                descBadges.push(
                  t('dossier.day_notes_badge', { count: group.textNotesCount }),
                );
              }
              if (group.audioNotesCount > 0) {
                descBadges.push(
                  t('dossier.day_audios_badge', {
                    count: group.audioNotesCount,
                  }),
                );
              }
              if (isPartialDay) {
                descBadges.push(
                  t('dossier.day_partial_badge', {
                    selected: selectedInDayCount,
                    total: group.records.length,
                  }),
                );
              }

              return (
                <div
                  key={group.dateKey}
                  className="rounded-xl border border-border bg-surface p-3 space-y-2.5 min-w-0"
                >
                  <SelectableChip
                    label={t('dossier.day_chip_label', {
                      date: group.dateFormatted,
                      weekday: t(group.weekdayShortKey),
                      count: group.records.length,
                    })}
                    description={
                      descBadges.length > 0 ? descBadges.join(' · ') : undefined
                    }
                    selected={allDaySelected}
                    onToggle={() => onToggleDayGroup(group)}
                  />

                  {group.records.length >= 2 && (
                    <details
                      open={isPartialDay}
                      className="rounded-xl border border-border bg-bg p-3 min-w-0"
                    >
                      <summary className="cursor-pointer min-h-[3rem] flex items-center text-sm font-semibold text-primary break-words">
                        {t('dossier.day_hours_summary', {
                          selected: selectedInDayCount,
                          total: group.records.length,
                        })}
                      </summary>
                      <div className="pt-2.5 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-1 lg:grid-cols-2 gap-2.5 min-w-0">
                        {group.records.map((rec) => {
                          const recBadges: string[] = [];
                          if (rec.notaTexto?.trim()) {
                            recBadges.push(t('dossier.record_has_text_badge'));
                          }
                          if (rec.notaAudioUrl?.trim()) {
                            recBadges.push(t('dossier.record_has_audio_badge'));
                          }
                          return (
                            <SelectableChip
                              key={rec.id}
                              label={t('dossier.hour_chip_label', {
                                time: formatTimeOnly(rec.timestamp),
                                mode: t(`history.timeline_mode_${rec.mode}`),
                              })}
                              description={
                                recBadges.length > 0
                                  ? recBadges.join(' · ')
                                  : undefined
                              }
                              selected={selectedIdSet.has(rec.id)}
                              onToggle={() => onToggleSingleRecord(rec.id)}
                            />
                          );
                        })}
                      </div>
                    </details>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Bloco 2 — Pauta da Consulta e Visão Geral */}
      <div className="rounded-2xl border border-border bg-bg p-4 sm:p-5 space-y-5 min-w-0">
        <div className="space-y-1">
          <h3 className="text-lg font-bold text-text break-words">
            {t('dossier.step2_title')}
          </h3>
          <p className="text-sm sm:text-base text-text-muted leading-relaxed break-words">
            {t('dossier.step2_help')}
          </p>
        </div>

        {/* 6 Chips de pauta clínica */}
        <fieldset className="w-full min-w-0 border-0 p-0 m-0 space-y-2.5">
          <legend className="text-base font-bold text-text mb-1">
            {t('dossier.topics_legend')}
          </legend>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-2.5 min-w-0">
            {CONSULTATION_TOPIC_CHIP_IDS.map((topicId) => (
              <SelectableChip
                key={topicId}
                label={t(`dossier.topics.${topicId}`)}
                selected={config.selectedTopicChips.includes(topicId)}
                onToggle={() => onToggleTopicChip(topicId)}
              />
            ))}
          </div>
        </fieldset>

        {/* Observações e perguntas livres para levar à consulta */}
        <div className="space-y-1.5 min-w-0">
          <label
            htmlFor={agendaTextareaId}
            className="block text-base font-bold text-text break-words"
          >
            {t('dossier.agenda_notes_label')}
          </label>
          <textarea
            id={agendaTextareaId}
            rows={3}
            value={config.customAgendaNotes}
            onChange={(e) => onChangeAgendaNotes(e.target.value)}
            placeholder={t('dossier.agenda_notes_placeholder')}
            className="w-full min-w-0 rounded-xl border border-border-strong bg-surface p-3.5 text-base text-text leading-relaxed"
          />
        </div>

        {/* 4 Chips das seções analíticas */}
        <fieldset className="w-full min-w-0 border-0 p-0 m-0 space-y-2.5">
          <legend className="text-base font-bold text-text mb-1">
            {t('dossier.sections_legend')}
          </legend>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-1 lg:grid-cols-2 gap-2.5 min-w-0">
            <SelectableChip
              label={t('dossier.section_executive_summary')}
              selected={config.includeExecutiveSummary}
              onToggle={() => onToggleSection('includeExecutiveSummary')}
            />
            <SelectableChip
              label={t('dossier.section_visual_chart')}
              selected={config.includeVisualChart}
              onToggle={() => onToggleSection('includeVisualChart')}
            />
            <SelectableChip
              label={t('dossier.section_metric_table')}
              selected={config.includeMetricTable}
              onToggle={() => onToggleSection('includeMetricTable')}
            />
            <SelectableChip
              label={t('dossier.section_patterns_library')}
              selected={config.includePatternsAndLibrary}
              onToggle={() => onToggleSection('includePatternsAndLibrary')}
            />
          </div>
        </fieldset>

        {config.includeVisualChart && (
          <SegmentedScale<'sensory' | 'masking'>
            legend={t('dossier.chart_metric_legend')}
            value={config.secondaryChartMetric}
            onChange={onChangeSecondaryChartMetric}
            columnsClassName="grid-cols-1 sm:grid-cols-2 md:grid-cols-1 lg:grid-cols-2"
            options={[
              { value: 'sensory', label: t('dossier.chart_metric_sensory') },
              { value: 'masking', label: t('dossier.chart_metric_masking') },
            ]}
          />
        )}
      </div>

      {/* Bloco 3 — Anotações Escritas e Registros de Áudio (Opt-In Estrito LGPD) */}
      <div className="rounded-2xl border border-border bg-bg p-4 sm:p-5 space-y-4 min-w-0">
        <div className="space-y-1">
          <h3 className="text-lg font-bold text-text break-words">
            {t('dossier.step3_title')}
          </h3>
          <p className="text-sm sm:text-base text-text-muted leading-relaxed break-words">
            {t('dossier.step3_help')}
          </p>
        </div>

        {/* Faixa direta em linha sobre Privacidade por Padrão (Opt-In LGPD) */}
        <div
          role="note"
          className="rounded-xl border border-border-strong bg-surface p-3.5 flex items-start gap-3 text-sm sm:text-base text-text leading-relaxed min-w-0"
        >
          <ShieldCheck
            className="w-5 h-5 text-primary shrink-0 mt-0.5"
            aria-hidden="true"
          />
          <p className="min-w-0 break-words">{t('dossier.privacy_optin_notice')}</p>
        </div>

        {episodesWithDiaryOrAudio.length === 0 ? (
          <p className="rounded-xl border border-border bg-surface p-4 text-sm sm:text-base text-text-muted leading-relaxed break-words">
            {t('dossier.no_diary_in_selection')}
          </p>
        ) : (
          <div className="space-y-4 min-w-0">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 rounded-xl border border-border bg-surface p-3.5 min-w-0">
              <p
                role="status"
                aria-live="polite"
                className="text-sm sm:text-base font-semibold text-text break-words"
              >
                {t('dossier.optin_summary_status', {
                  textCount: payload.includedTextNotesCount,
                  audioCount: payload.includedAudioNotesCount,
                })}
              </p>

              {hasAnyOptInSelected && (
                <button
                  type="button"
                  onClick={onClearAllOptIn}
                  className="min-h-[3rem] px-4 py-2 rounded-xl border border-border-strong bg-bg text-text font-semibold text-sm inline-flex items-center justify-center gap-2 shrink-0 hover:bg-surface-muted"
                >
                  <XCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{t('dossier.clear_all_optin_cta')}</span>
                </button>
              )}
            </div>

            <div className="space-y-3.5 min-w-0">
              {episodesWithDiaryOrAudio.map((episode) => {
                const { record } = episode;
                const recDate = new Date(record.timestamp);
                const formattedDateTime = Number.isNaN(recDate.getTime())
                  ? record.timestamp
                  : formatLocalDateTimePtBr(recDate);
                const hasText = Boolean(record.notaTexto?.trim());
                const safeAudioUrl = sanitizeSafeAudioDataUrl(
                  record.notaAudioUrl,
                );

                return (
                  <div
                    key={record.id}
                    className="rounded-xl border border-border bg-surface p-4 space-y-3.5 min-w-0"
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-base font-bold text-text">
                        {formattedDateTime}
                      </p>
                      <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-surface-muted text-text border border-border">
                        {t(`history.timeline_mode_${record.mode}`)}
                      </span>
                    </div>

                    {hasText && record.notaTexto && (
                      <div className="space-y-2 rounded-xl border border-border bg-bg p-3.5 min-w-0">
                        <SelectableChip
                          label={t('dossier.include_text_note_chip')}
                          selected={episode.includeTextNote}
                          onToggle={() => onToggleTextNote(record.id)}
                        />
                        <div className="flex items-start gap-2 pt-1 min-w-0">
                          <FileText
                            className="w-4 h-4 text-primary shrink-0 mt-1"
                            aria-hidden="true"
                          />
                          <p className="text-sm sm:text-base text-text leading-relaxed whitespace-pre-wrap break-words min-w-0">
                            {record.notaTexto.trim()}
                          </p>
                        </div>
                      </div>
                    )}

                    {safeAudioUrl && (
                      <div className="space-y-2.5 rounded-xl border border-border bg-bg p-3.5 min-w-0">
                        <SelectableChip
                          label={t('dossier.include_audio_note_chip')}
                          selected={episode.includeAudioNote}
                          onToggle={() => onToggleAudioNote(record.id)}
                        />

                        <div className="space-y-2 pt-1 min-w-0">
                          <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm font-semibold text-text">
                            <Volume2
                              className="w-4 h-4 text-primary shrink-0"
                              aria-hidden="true"
                            />
                            <span className="break-words">
                              {t('dossier.audio_preview_label', {
                                dateTime: formattedDateTime,
                              })}
                            </span>
                            {episode.isDemoAudio && (
                              <span className="px-2.5 py-0.5 rounded-full bg-surface border border-border text-xs">
                                {t('dossier.demo_audio_badge')}
                              </span>
                            )}
                          </div>

                          <audio
                            controls
                            preload="metadata"
                            src={safeAudioUrl}
                            aria-label={t('dossier.audio_preview_label', {
                              dateTime: formattedDateTime,
                            })}
                            className="w-full max-w-full"
                          />

                          <div>
                            <button
                              type="button"
                              onClick={() => onDownloadSingleAudio(record)}
                              className="min-h-[3rem] px-3.5 py-2 rounded-xl border border-border-strong bg-surface text-text font-semibold text-sm inline-flex items-center gap-2 hover:bg-surface-muted"
                            >
                              <Download
                                className="w-4 h-4 text-primary shrink-0"
                                aria-hidden="true"
                              />
                              <span>{t('dossier.download_single_audio_cta')}</span>
                            </button>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {payload.includedAudioNotesCount > 0 && (
              <div className="rounded-xl border border-border bg-surface p-4 min-w-0">
                <SegmentedScale<DossierAudioExportMode>
                  legend={t('dossier.audio_mode_legend')}
                  value={config.audioExportMode}
                  onChange={onChangeAudioExportMode}
                  columnsClassName="grid-cols-1 lg:grid-cols-2"
                  options={[
                    {
                      value: 'embed_playable',
                      label: t('dossier.audio_mode_embed'),
                    },
                    {
                      value: 'metadata_only',
                      label: t('dossier.audio_mode_metadata'),
                    },
                  ]}
                />
              </div>
            )}
          </div>
        )}
      </div>

      {/* Bloco 4 — Disponibilizar Dados (4 Ações Finais >= 48x48 px) */}
      <div className="rounded-2xl border-2 border-border-strong bg-bg p-4 sm:p-5 space-y-4 min-w-0">
        <div className="space-y-1">
          <h3 className="text-lg font-bold text-text break-words">
            {t('dossier.step4_title')}
          </h3>
          <p className="text-sm sm:text-base text-text-muted leading-relaxed break-words">
            {t('dossier.step4_help')}
          </p>
        </div>

        {/* Aviso preventivo em aparelho compartilhado */}
        {sharedDevice && (
          <div
            role="note"
            className="rounded-xl border-2 border-border-strong bg-surface-muted p-3.5 flex items-start gap-3 text-sm sm:text-base font-medium text-text leading-relaxed min-w-0"
          >
            <AlertTriangle
              className="w-5 h-5 text-accent shrink-0 mt-0.5"
              aria-hidden="true"
            />
            <p className="min-w-0 break-words">
              {t('dossier.shared_device_download_warning')}
            </p>
          </div>
        )}

        {/* Orientação calma caso nenhum registro esteja marcado no Passo 1 */}
        {hasNoRecordsSelected && (
          <div
            role="status"
            aria-live="polite"
            className="rounded-xl border border-border-strong bg-surface p-3.5 text-sm sm:text-base font-semibold text-text leading-relaxed break-words"
          >
            {t('dossier.empty_selection_warning')}
          </div>
        )}

        {/* Grade responsiva das 4 ações principais (zero estouro com Sidebar aberta em 768px–1024px) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-1 lg:grid-cols-2 gap-3 min-w-0">
          <button
            type="button"
            disabled={hasNoRecordsSelected}
            onClick={onOpenScreenMode}
            className="min-h-[3.25rem] px-4 py-3 rounded-xl bg-primary text-primary-fg font-bold text-base inline-flex items-center justify-center gap-2.5 hover:opacity-95 disabled:opacity-50 disabled:cursor-not-allowed min-w-0 break-words"
          >
            <Eye className="w-5 h-5 shrink-0" aria-hidden="true" />
            <span className="break-words">{t('dossier.open_screen_mode_cta')}</span>
          </button>

          <button
            type="button"
            disabled={hasNoRecordsSelected}
            onClick={onDownloadHtml}
            className="min-h-[3.25rem] px-4 py-3 rounded-xl border-2 border-border-strong bg-surface text-text font-bold text-base inline-flex items-center justify-center gap-2.5 hover:bg-surface-muted disabled:opacity-50 disabled:cursor-not-allowed min-w-0 break-words"
          >
            <FileCode2
              className="w-5 h-5 text-primary shrink-0"
              aria-hidden="true"
            />
            <span className="break-words">{t('dossier.download_html_cta')}</span>
          </button>

          <button
            type="button"
            disabled={hasNoRecordsSelected}
            onClick={onPrintA4}
            className="min-h-[3.25rem] px-4 py-3 rounded-xl border-2 border-border-strong bg-surface text-text font-bold text-base inline-flex items-center justify-center gap-2.5 hover:bg-surface-muted disabled:opacity-50 disabled:cursor-not-allowed min-w-0 break-words"
          >
            <Printer
              className="w-5 h-5 text-primary shrink-0"
              aria-hidden="true"
            />
            <span className="break-words">{t('dossier.print_a4_cta')}</span>
          </button>

          <button
            type="button"
            disabled={hasNoRecordsSelected}
            onClick={onCopyDetailedTxt}
            className="min-h-[3.25rem] px-4 py-3 rounded-xl border-2 border-border-strong bg-surface text-text font-bold text-base inline-flex items-center justify-center gap-2.5 hover:bg-surface-muted disabled:opacity-50 disabled:cursor-not-allowed min-w-0 break-words"
          >
            {copiedDetailedTxt ? (
              <Check
                className="w-5 h-5 text-primary shrink-0"
                aria-hidden="true"
              />
            ) : (
              <Copy
                className="w-5 h-5 text-primary shrink-0"
                aria-hidden="true"
              />
            )}
            <span className="break-words">
              {copiedDetailedTxt
                ? t('dossier.copied_detailed_txt_status')
                : t('dossier.copy_detailed_txt_cta')}
            </span>
          </button>
        </div>

        {/* Ação secundária: Baixar arquivo .txt detalhado */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1 min-w-0">
          <button
            type="button"
            disabled={hasNoRecordsSelected}
            onClick={onDownloadDetailedTxt}
            className="min-h-[3rem] px-4 py-2.5 rounded-xl border border-border-strong bg-surface text-text font-semibold text-sm sm:text-base inline-flex items-center justify-center gap-2 hover:bg-surface-muted disabled:opacity-50 disabled:cursor-not-allowed min-w-0 break-words"
          >
            <Download
              className="w-4 h-4 text-primary shrink-0"
              aria-hidden="true"
            />
            <span className="break-words">
              {t('dossier.download_detailed_txt_cta')}
            </span>
          </button>

          <p className="text-xs sm:text-sm text-text-muted leading-relaxed break-words">
            {t('dossier.regulatory_disclaimer')}
          </p>
        </div>
      </div>
    </div>
  );
};
