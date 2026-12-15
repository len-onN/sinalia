import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  BarChart3,
  Check,
  ClipboardCheck,
  Copy,
  Download,
  Edit3,
  FileText,
  Info,
  RotateCcw,
  ShieldAlert,
  Table2,
  Trash2,
  Volume2,
} from 'lucide-react';
import type { CheckinRecord } from '../../domain/entities/AppState';
import {
  createDefaultConsultationDossierConfig,
  type ConsultationDossierConfig,
  type ConsultationExportMode,
  type ConsultationTopicChipId,
  type DossierAudioExportMode,
  type DossierDayGroup,
  type DossierQuickPreset,
} from '../../domain/entities/ConsultationDossier';
import {
  defaultConsultationDossierBuilder,
  isValidIsoDateKey,
} from '../../domain/services/ConsultationDossierBuilder';
import {
  defaultHistoryAnalyzer,
  type HistoryPeriod,
} from '../../domain/services/HistoryAnalyzer';
import { defaultSummaryBuilder } from '../../domain/services/SummaryBuilder';
import { isDemoVoiceNoteUrl } from '../../infrastructure/audio/AudioRecorderAdapter';
import {
  downloadAudioDataUrl,
  downloadHtmlFile,
  downloadTextFile,
  formatDossierAudioFilenameBase,
  formatDossierDocumentFilename,
} from '../../infrastructure/dossier/DossierFileDownloader';
import { defaultDossierHtmlExporter } from '../../infrastructure/dossier/DossierHtmlExporter';
import { useLiveAnnouncer } from '../components/a11y/LiveAnnouncer';
import { DossierBuilderPanel } from '../components/dossier/DossierBuilderPanel';
import { DossierPrintSheetA4 } from '../components/dossier/DossierPrintSheetA4';
import { DossierScreenModal } from '../components/dossier/DossierScreenModal';
import { LongitudinalHtmlTable } from '../components/history/LongitudinalHtmlTable';
import { LongitudinalSvgChart } from '../components/history/LongitudinalSvgChart';
import { SegmentedScale } from '../components/primitives/SegmentedScale';
import { useTranslator } from '../hooks/useText';
import { useAppStore } from '../store/useAppStore';

type VisualizationFormat = 'chart' | 'table';
type SecondaryMetric = 'sensory' | 'masking';

function formatCardTimestamp(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return iso;
  }
  const dd = String(date.getDate()).padStart(2, '0');
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const yyyy = date.getFullYear();
  const hh = String(date.getHours()).padStart(2, '0');
  const min = String(date.getMinutes()).padStart(2, '0');
  return `${dd}/${mm}/${yyyy} · ${hh}:${min}`;
}

export const HistoryView: React.FC = () => {
  const t = useTranslator();
  const navigate = useNavigate();
  const { announcePolite } = useLiveAnnouncer();

  const checkins = useAppStore((s) => s.checkins);
  const libraryFeedback = useAppStore((s) => s.libraryFeedback);
  const session = useAppStore((s) => s.session);
  const crisisDisplayName = useAppStore((s) => s.crisisPlan.displayName);
  const seenHints = useAppStore((s) => s.seenHints);
  const dismissHistoricoHint = useAppStore((s) => s.dismissHistoricoHint);
  const deleteCheckin = useAppStore((s) => s.deleteCheckin);
  const restoreCheckin = useAppStore((s) => s.restoreCheckin);
  const mergeCrisisWarningSigns = useAppStore((s) => s.mergeCrisisWarningSigns);

  const [period, setPeriod] = useState<HistoryPeriod>('7d');
  const [viewFormat, setViewFormat] = useState<VisualizationFormat>('chart');
  const [secondaryMetric, setSecondaryMetric] =
    useState<SecondaryMetric>('sensory');
  const [copiedSummary, setCopiedSummary] = useState(false);

  // Épico 5B — Divulgação progressiva: Resumo Rápido (.txt 8 linhas) vs. Dossiê Detalhado e Seletivo
  const [exportMode, setExportMode] =
    useState<ConsultationExportMode>('quick_txt');
  const [dossierConfig, setDossierConfig] = useState<ConsultationDossierConfig>(
    () => {
      const initialCandidates =
        defaultConsultationDossierBuilder.filterWindowCandidates(
          checkins,
          '7d',
        );
      return createDefaultConsultationDossierConfig(
        initialCandidates.map((r) => r.id),
        '7d',
      );
    },
  );
  const [isDossierScreenOpen, setIsDossierScreenOpen] = useState(false);
  const [copiedDetailedTxt, setCopiedDetailedTxt] = useState(false);

  // 5-second Undo bar state & feedback timers
  const [deletedItem, setDeletedItem] = useState<CheckinRecord | null>(null);
  const undoTimerRef = useRef<number | null>(null);
  const copiedQuickTimerRef = useRef<number | null>(null);
  const copiedDetailedTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (undoTimerRef.current !== null) {
        window.clearTimeout(undoTimerRef.current);
      }
      if (copiedQuickTimerRef.current !== null) {
        window.clearTimeout(copiedQuickTimerRef.current);
      }
      if (copiedDetailedTimerRef.current !== null) {
        window.clearTimeout(copiedDetailedTimerRef.current);
      }
    };
  }, []);

  const analysis = useMemo(
    () => defaultHistoryAnalyzer.analyze(checkins, period),
    [checkins, period],
  );

  const summaryText = useMemo(
    () =>
      defaultSummaryBuilder.build({
        analysis,
        libraryFeedback,
        resolveText: (key) => t(key),
      }),
    [analysis, libraryFeedback, t],
  );

  const holderDisplayName = useMemo(() => {
    const fromCrisis = crisisDisplayName?.trim();
    if (fromCrisis) {
      return fromCrisis;
    }
    const fromSession = session.displayName?.trim();
    return fromSession || undefined;
  }, [crisisDisplayName, session.displayName]);

  const dossierWindowCandidates = useMemo(
    () =>
      defaultConsultationDossierBuilder.filterWindowCandidates(
        checkins,
        dossierConfig.basePeriod,
        dossierConfig.customStartDate,
        dossierConfig.customEndDate,
      ),
    [
      checkins,
      dossierConfig.basePeriod,
      dossierConfig.customStartDate,
      dossierConfig.customEndDate,
    ],
  );

  const dossierDayGroups = useMemo(
    () =>
      defaultConsultationDossierBuilder.groupCandidatesByDay(
        dossierWindowCandidates,
      ),
    [dossierWindowCandidates],
  );

  const dossierPayload = useMemo(
    () =>
      defaultConsultationDossierBuilder.buildPayload({
        allCheckins: checkins,
        config: dossierConfig,
        libraryFeedback,
        holderDisplayName,
        resolveText: (key, vars) => t(key, vars),
      }),
    [checkins, dossierConfig, libraryFeedback, holderDisplayName, t],
  );

  const handlePeriodChange = (nextPeriod: HistoryPeriod) => {
    setPeriod(nextPeriod);
    setDossierConfig((prev) => {
      const hasCustomRange =
        isValidIsoDateKey(prev.customStartDate) &&
        isValidIsoDateKey(prev.customEndDate);
      if (hasCustomRange) {
        return {
          ...prev,
          basePeriod: nextPeriod,
        };
      }
      const nextCandidates =
        defaultConsultationDossierBuilder.filterWindowCandidates(
          checkins,
          nextPeriod,
        );
      const nextIds = nextCandidates.map((r) => r.id);
      const nextIdSet = new Set(nextIds);
      return {
        ...prev,
        basePeriod: nextPeriod,
        selectedCheckinIds: nextIds,
        selectedTextNoteIds: prev.selectedTextNoteIds.filter((id) =>
          nextIdSet.has(id),
        ),
        selectedAudioNoteIds: prev.selectedAudioNoteIds.filter((id) =>
          nextIdSet.has(id),
        ),
      };
    });
  };

  const handleSecondaryMetricChange = (nextMetric: SecondaryMetric) => {
    setSecondaryMetric(nextMetric);
    setDossierConfig((prev) => ({
      ...prev,
      secondaryChartMetric: nextMetric,
    }));
  };

  const resolveSignalLabel = (code: string): string => {
    const key = `checkin.signals.${code}`;
    const resolved = t(key);
    return resolved !== key ? resolved : code;
  };

  const resolveContextLabel = (code: string): string => {
    const key = `checkin.contexts.${code}`;
    const resolved = t(key);
    return resolved !== key ? resolved : code;
  };

  const handleCopySummary = async () => {
    try {
      await navigator.clipboard.writeText(summaryText);
      setCopiedSummary(true);
      announcePolite(t('history.export_copied_status'));
      if (copiedQuickTimerRef.current !== null) {
        window.clearTimeout(copiedQuickTimerRef.current);
      }
      copiedQuickTimerRef.current = window.setTimeout(() => {
        setCopiedSummary(false);
        copiedQuickTimerRef.current = null;
      }, 3000);
    } catch {
      announcePolite(t('history.export_copy_error'));
    }
  };

  const handleDownloadSummary = () => {
    downloadTextFile(`resumo-sinalia-${analysis.endDateKey}.txt`, summaryText);
    announcePolite(t('history.export_downloaded_status'));
  };

  // --- Handlers do Construtor do Dossiê Seletivo (Épico 5B) ---
  const handleApplyDossierPreset = (preset: DossierQuickPreset) => {
    const nextConfig = defaultConsultationDossierBuilder.applyPresetToConfig(
      dossierConfig,
      dossierWindowCandidates,
      preset,
    );
    setDossierConfig(nextConfig);
    announcePolite(
      t('dossier.feedback_preset_applied', {
        selected: nextConfig.selectedCheckinIds.length,
        total: dossierWindowCandidates.length,
      }),
    );
  };

  const handleClearDossierSelection = () => {
    setDossierConfig((prev) => ({
      ...prev,
      selectedCheckinIds: [],
      selectedTextNoteIds: [],
      selectedAudioNoteIds: [],
    }));
    announcePolite(t('dossier.feedback_selection_cleared'));
  };

  const handleChangeDossierCustomDate = (
    field: 'customStartDate' | 'customEndDate',
    value: string,
  ) => {
    const normalized = value.trim() || undefined;
    setDossierConfig((prev) => {
      const nextStart =
        field === 'customStartDate' ? normalized : prev.customStartDate;
      const nextEnd =
        field === 'customEndDate' ? normalized : prev.customEndDate;

      if (isValidIsoDateKey(nextStart) && isValidIsoDateKey(nextEnd)) {
        const nextCandidates =
          defaultConsultationDossierBuilder.filterWindowCandidates(
            checkins,
            prev.basePeriod,
            nextStart,
            nextEnd,
          );
        const nextIds = nextCandidates.map((r) => r.id);
        const nextIdSet = new Set(nextIds);
        return {
          ...prev,
          customStartDate: nextStart,
          customEndDate: nextEnd,
          selectedCheckinIds: nextIds,
          selectedTextNoteIds: prev.selectedTextNoteIds.filter((id) =>
            nextIdSet.has(id),
          ),
          selectedAudioNoteIds: prev.selectedAudioNoteIds.filter((id) =>
            nextIdSet.has(id),
          ),
        };
      }

      return {
        ...prev,
        [field]: normalized,
      };
    });
  };

  const handleClearDossierCustomDates = () => {
    setDossierConfig((prev) => {
      const nextCandidates =
        defaultConsultationDossierBuilder.filterWindowCandidates(
          checkins,
          prev.basePeriod,
        );
      const nextIds = nextCandidates.map((r) => r.id);
      const nextIdSet = new Set(nextIds);
      return {
        ...prev,
        customStartDate: undefined,
        customEndDate: undefined,
        selectedCheckinIds: nextIds,
        selectedTextNoteIds: prev.selectedTextNoteIds.filter((id) =>
          nextIdSet.has(id),
        ),
        selectedAudioNoteIds: prev.selectedAudioNoteIds.filter((id) =>
          nextIdSet.has(id),
        ),
      };
    });
    announcePolite(t('dossier.feedback_custom_dates_cleared'));
  };

  const handleToggleDossierDayGroup = (dayGroup: DossierDayGroup) => {
    const dayIds = dayGroup.records.map((r) => r.id);
    const dayIdSet = new Set(dayIds);

    setDossierConfig((prev) => {
      const prevSet = new Set(prev.selectedCheckinIds);
      const allDaySelected =
        dayIds.length > 0 && dayIds.every((id) => prevSet.has(id));

      if (allDaySelected) {
        return {
          ...prev,
          selectedCheckinIds: prev.selectedCheckinIds.filter(
            (id) => !dayIdSet.has(id),
          ),
          selectedTextNoteIds: prev.selectedTextNoteIds.filter(
            (id) => !dayIdSet.has(id),
          ),
          selectedAudioNoteIds: prev.selectedAudioNoteIds.filter(
            (id) => !dayIdSet.has(id),
          ),
        };
      }

      const nextSelected = [...prev.selectedCheckinIds];
      for (const id of dayIds) {
        if (!prevSet.has(id)) {
          nextSelected.push(id);
        }
      }
      return {
        ...prev,
        selectedCheckinIds: nextSelected,
      };
    });
  };

  const handleToggleDossierSingleRecord = (recordId: string) => {
    setDossierConfig((prev) => {
      const exists = prev.selectedCheckinIds.includes(recordId);
      if (exists) {
        return {
          ...prev,
          selectedCheckinIds: prev.selectedCheckinIds.filter(
            (id) => id !== recordId,
          ),
          selectedTextNoteIds: prev.selectedTextNoteIds.filter(
            (id) => id !== recordId,
          ),
          selectedAudioNoteIds: prev.selectedAudioNoteIds.filter(
            (id) => id !== recordId,
          ),
        };
      }
      return {
        ...prev,
        selectedCheckinIds: [...prev.selectedCheckinIds, recordId],
      };
    });
  };

  const handleToggleDossierTopicChip = (topicId: ConsultationTopicChipId) => {
    setDossierConfig((prev) => {
      const exists = prev.selectedTopicChips.includes(topicId);
      return {
        ...prev,
        selectedTopicChips: exists
          ? prev.selectedTopicChips.filter((id) => id !== topicId)
          : [...prev.selectedTopicChips, topicId],
      };
    });
  };

  const handleChangeDossierAgendaNotes = (notes: string) => {
    setDossierConfig((prev) => ({
      ...prev,
      customAgendaNotes: notes,
    }));
  };

  const handleToggleDossierSection = (
    sectionKey:
      | 'includeExecutiveSummary'
      | 'includeVisualChart'
      | 'includeMetricTable'
      | 'includePatternsAndLibrary',
  ) => {
    setDossierConfig((prev) => ({
      ...prev,
      [sectionKey]: !prev[sectionKey],
    }));
  };

  const handleChangeDossierChartMetric = (metric: 'sensory' | 'masking') => {
    setDossierConfig((prev) => ({
      ...prev,
      secondaryChartMetric: metric,
    }));
  };

  const handleToggleDossierTextNote = (recordId: string) => {
    setDossierConfig((prev) => {
      const exists = prev.selectedTextNoteIds.includes(recordId);
      return {
        ...prev,
        selectedTextNoteIds: exists
          ? prev.selectedTextNoteIds.filter((id) => id !== recordId)
          : [...prev.selectedTextNoteIds, recordId],
      };
    });
  };

  const handleToggleDossierAudioNote = (recordId: string) => {
    setDossierConfig((prev) => {
      const exists = prev.selectedAudioNoteIds.includes(recordId);
      return {
        ...prev,
        selectedAudioNoteIds: exists
          ? prev.selectedAudioNoteIds.filter((id) => id !== recordId)
          : [...prev.selectedAudioNoteIds, recordId],
      };
    });
  };

  const handleClearAllDossierOptIn = () => {
    setDossierConfig((prev) => ({
      ...prev,
      selectedTextNoteIds: [],
      selectedAudioNoteIds: [],
    }));
    announcePolite(t('dossier.feedback_optin_cleared'));
  };

  const handleChangeDossierAudioMode = (mode: DossierAudioExportMode) => {
    setDossierConfig((prev) => ({
      ...prev,
      audioExportMode: mode,
    }));
  };

  const handleDownloadSingleDossierAudio = (record: CheckinRecord) => {
    if (!record.notaAudioUrl) return;
    const filenameBase = formatDossierAudioFilenameBase(record.timestamp);
    const ok = downloadAudioDataUrl(filenameBase, record.notaAudioUrl);
    if (ok) {
      announcePolite(t('dossier.feedback_audio_downloaded'));
    }
  };

  const handleDownloadDossierHtml = () => {
    if (dossierPayload.selectedRecordsCount === 0) return;
    const htmlContent = defaultDossierHtmlExporter.exportHtml({
      payload: dossierPayload,
      config: dossierConfig,
      libraryFeedback,
      resolveText: (key, vars) => t(key, vars),
    });
    const filename = formatDossierDocumentFilename('html');
    downloadHtmlFile(filename, htmlContent);
    announcePolite(t('dossier.feedback_html_downloaded'));
  };

  const handlePrintDossierA4 = () => {
    if (dossierPayload.selectedRecordsCount === 0) return;
    announcePolite(t('dossier.feedback_print_triggered'));
    window.print();
  };

  const handleCopyDossierDetailedTxt = async () => {
    if (dossierPayload.selectedRecordsCount === 0) return;
    try {
      await navigator.clipboard.writeText(dossierPayload.detailedPlainText);
      setCopiedDetailedTxt(true);
      announcePolite(t('dossier.feedback_txt_copied'));
      if (copiedDetailedTimerRef.current !== null) {
        window.clearTimeout(copiedDetailedTimerRef.current);
      }
      copiedDetailedTimerRef.current = window.setTimeout(() => {
        setCopiedDetailedTxt(false);
        copiedDetailedTimerRef.current = null;
      }, 3000);
    } catch {
      announcePolite(t('dossier.feedback_txt_copy_error'));
    }
  };

  const handleDownloadDossierDetailedTxt = () => {
    if (dossierPayload.selectedRecordsCount === 0) return;
    const filename = formatDossierDocumentFilename('txt');
    downloadTextFile(filename, dossierPayload.detailedPlainText);
    announcePolite(t('dossier.feedback_txt_downloaded'));
  };

  const handleUseTopSignalsInCrisis = () => {
    const labels = analysis.topBodySignals.map((item) =>
      resolveSignalLabel(item.code),
    );
    if (labels.length > 0) {
      mergeCrisisWarningSigns(labels);
      announcePolite(t('history.patterns_added_to_crisis_status'));
    }
    navigate('/crise?aba=montar');
  };

  const handleDeleteRecord = (id: string) => {
    const removed = deleteCheckin(id);
    if (!removed) return;

    if (undoTimerRef.current !== null) {
      window.clearTimeout(undoTimerRef.current);
    }

    setDeletedItem(removed);
    announcePolite(t('history.undo_deleted_message'));

    undoTimerRef.current = window.setTimeout(() => {
      setDeletedItem(null);
      undoTimerRef.current = null;
    }, 5000);
  };

  const handleUndoDelete = () => {
    if (!deletedItem) return;
    if (undoTimerRef.current !== null) {
      window.clearTimeout(undoTimerRef.current);
      undoTimerRef.current = null;
    }
    restoreCheckin(deletedItem);
    setDeletedItem(null);
    announcePolite(t('history.undo_restored_status'));
  };

  const chartAriaSummary = t('history.chart_aria_summary', {
    start: analysis.startDateFormatted,
    end: analysis.endDateFormatted,
    total: analysis.totalCheckins,
    gaps: analysis.daysWithoutRecords,
    avgEnergy:
      analysis.avgEnergia !== null
        ? analysis.avgEnergia.toFixed(1).replace('.', ',')
        : t('history.table_empty_cell'),
    avgSensory:
      analysis.avgAmbiente !== null
        ? analysis.avgAmbiente.toFixed(1).replace('.', ',')
        : t('history.table_empty_cell'),
  });

  const isDossierPrintSheetActive =
    exportMode === 'detailed_dossier' && checkins.length > 0;

  return (
    <div className="space-y-6">
      {/* Folha A4 dedicada (.sinalia-print-only) para o Dossiê Seletivo */}
      {isDossierPrintSheetActive && (
        <DossierPrintSheetA4
          payload={dossierPayload}
          config={dossierConfig}
          libraryFeedback={libraryFeedback}
        />
      )}

      {/* Interface de tela (oculta em @media print quando o Dossiê Seletivo está ativo) */}
      <div
        className={
          isDossierPrintSheetActive
            ? 'sinalia-screen-only space-y-6'
            : 'space-y-6'
        }
      >
        <header className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
          <div className="space-y-2 max-w-2xl">
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-text">
              {t('history.title')}
            </h1>
            <p className="text-base text-text-muted leading-relaxed">
              {t('history.subtitle')}
            </p>
          </div>

          <Link
            to="/checkin"
            className="min-h-[3rem] px-4 py-2.5 rounded-xl bg-primary text-primary-fg font-semibold inline-flex items-center justify-center gap-2 shrink-0 hover:opacity-95"
          >
            <ClipboardCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{t('history.new_checkin_cta')}</span>
          </Link>
        </header>

        {/* Just-in-Time Micro-card (1st visit) */}
        {!seenHints.historicoHintDismissed && (
          <section
            aria-label={t('history.title')}
            className="sinalia-card rounded-2xl border-2 border-border-strong bg-surface p-5 space-y-4"
          >
            <div className="flex items-start gap-3">
              <Info
                className="w-5 h-5 text-primary shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <p className="text-sm sm:text-base text-text leading-relaxed">
                {t('history.jit_hint_body')}
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={dismissHistoricoHint}
                className="min-h-[2.75rem] px-4 py-2 rounded-xl bg-primary text-primary-fg font-semibold inline-flex items-center gap-2"
              >
                <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{t('history.jit_hint_dismiss')}</span>
              </button>
              <Link
                to="/ajustes#guia"
                className="min-h-[2.75rem] px-4 py-2 rounded-xl border border-border-strong bg-surface text-text font-semibold inline-flex items-center hover:bg-surface-muted"
              >
                {t('history.jit_hint_guide')}
              </Link>
            </div>
          </section>
        )}

        {/* Always-visible Fixed Interpretative Disclaimer Banner */}
        <div
          role="note"
          className="rounded-2xl border border-border-strong bg-surface-muted p-4 text-sm sm:text-base text-text leading-relaxed"
        >
          {t('history.disclaimer_banner')}
        </div>

        {/* Period & Format Controls */}
        <section className="sinalia-card rounded-2xl border border-border bg-surface p-5 sm:p-6 space-y-5">
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
            <SegmentedScale<HistoryPeriod>
              legend={t('history.period_legend')}
              value={period}
              onChange={handlePeriodChange}
              columnsClassName="grid-cols-1 sm:grid-cols-3 md:grid-cols-1 lg:grid-cols-3"
              options={[
                { value: '7d', label: t('history.period_7d') },
                { value: '14d', label: t('history.period_14d') },
                { value: 'all', label: t('history.period_all') },
              ]}
            />

            <SegmentedScale<VisualizationFormat>
              legend={t('history.view_mode_legend')}
              value={viewFormat}
              onChange={setViewFormat}
              columnsClassName="grid-cols-1 sm:grid-cols-2"
              options={[
                { value: 'chart', label: t('history.view_chart') },
                { value: 'table', label: t('history.view_table') },
              ]}
            />
          </div>

          {viewFormat === 'chart' && analysis.totalCheckins > 0 && (
            <SegmentedScale<SecondaryMetric>
              legend={t('history.secondary_metric_legend')}
              value={secondaryMetric}
              onChange={handleSecondaryMetricChange}
              columnsClassName="grid-cols-1 sm:grid-cols-2"
              options={[
                { value: 'sensory', label: t('history.secondary_sensory') },
                { value: 'masking', label: t('history.secondary_masking') },
              ]}
            />
          )}
        </section>

        {analysis.totalCheckins === 0 ? (
          <section className="sinalia-card rounded-2xl border border-border bg-surface p-6 space-y-4">
            <h2 className="text-xl font-bold text-text">
              {t('history.empty_title')}
            </h2>
            <p className="text-base text-text-muted leading-relaxed">
              {t('history.empty_body')}
            </p>
            <Link
              to="/checkin"
              className="min-h-[3rem] px-5 py-2.5 rounded-xl bg-primary text-primary-fg font-semibold inline-flex items-center gap-2"
            >
              <ClipboardCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{t('history.empty_cta')}</span>
            </Link>
          </section>
        ) : (
          <>
            {/* Longitudinal Chart or Semantic Table */}
            <section
              aria-labelledby="history-viz-heading"
              className="sinalia-card rounded-2xl border border-border bg-surface p-5 sm:p-6 space-y-4"
            >
              <div className="flex items-center gap-2">
                {viewFormat === 'chart' ? (
                  <BarChart3
                    className="w-5 h-5 text-primary shrink-0"
                    aria-hidden="true"
                  />
                ) : (
                  <Table2
                    className="w-5 h-5 text-primary shrink-0"
                    aria-hidden="true"
                  />
                )}
                <h2
                  id="history-viz-heading"
                  className="text-xl font-bold text-text"
                >
                  {t('history.chart_title', {
                    start: analysis.startDateFormatted,
                    end: analysis.endDateFormatted,
                  })}
                </h2>
              </div>

              {viewFormat === 'chart' ? (
                <LongitudinalSvgChart
                  buckets={analysis.dailyBuckets}
                  secondarySeries={secondaryMetric}
                  ariaSummary={chartAriaSummary}
                />
              ) : (
                <LongitudinalHtmlTable
                  records={analysis.filteredRecords}
                  caption={t('history.table_caption', {
                    start: analysis.startDateFormatted,
                    end: analysis.endDateFormatted,
                    total: analysis.totalCheckins,
                  })}
                />
              )}
            </section>

            {/* Descriptive Pattern Synthesis (HistoryAnalyzer) */}
            <section
              aria-labelledby="history-patterns-heading"
              className="sinalia-card rounded-2xl border border-border bg-surface p-5 sm:p-6 space-y-4"
            >
              <h2
                id="history-patterns-heading"
                className="text-xl font-bold text-text"
              >
                {t('history.patterns_title')}
              </h2>

              <p className="text-base text-text leading-relaxed">
                {analysis.topCooccurrence
                  ? t('history.patterns_cooccurrence', {
                      signal: resolveSignalLabel(
                        analysis.topCooccurrence.signalCode,
                      ),
                      context: resolveContextLabel(
                        analysis.topCooccurrence.contextCode,
                      ),
                      count: analysis.topCooccurrence.count,
                    })
                  : t('history.patterns_no_cooccurrence')}
              </p>

              <div className="rounded-xl border border-border bg-bg p-4 space-y-3">
                <h3 className="text-base font-bold text-text">
                  {t('history.patterns_top_signals_title')}
                </h3>

                {analysis.topBodySignals.length > 0 ? (
                  <>
                    <ul className="flex flex-wrap gap-2">
                      {analysis.topBodySignals.map((item) => (
                        <li
                          key={item.code}
                          className="px-3 py-1.5 rounded-full border border-border-strong bg-surface text-sm font-semibold text-text"
                        >
                          {t('history.patterns_top_signals_item', {
                            signal: resolveSignalLabel(item.code),
                            count: item.count,
                          })}
                        </li>
                      ))}
                    </ul>

                    <button
                      type="button"
                      onClick={handleUseTopSignalsInCrisis}
                      className="min-h-[3rem] px-4 py-2.5 rounded-xl border border-border-strong bg-surface text-text font-semibold inline-flex items-center gap-2 hover:bg-surface-muted"
                    >
                      <ShieldAlert
                        className="w-4 h-4 text-primary shrink-0"
                        aria-hidden="true"
                      />
                      <span>{t('history.patterns_use_in_crisis_cta')}</span>
                    </button>
                  </>
                ) : (
                  <p className="text-sm text-text-muted">
                    {t('history.patterns_top_signals_empty')}
                  </p>
                )}
              </div>

              {analysis.hasCumulativeWearAlert && (
                <div className="rounded-xl border-2 border-border-strong bg-surface-muted p-4 text-sm sm:text-base text-text font-medium leading-relaxed">
                  {t('history.patterns_wear_notice')}
                </div>
              )}
            </section>

            {/* Consultation Export: Progressive Disclosure (Quick .txt vs. Selective Dossier) */}
            <section
              aria-labelledby="history-export-heading"
              className="sinalia-card rounded-2xl border border-border bg-surface p-5 sm:p-6 space-y-5 min-w-0"
            >
              <div className="space-y-1">
                <h2
                  id="history-export-heading"
                  className="text-xl font-bold text-text"
                >
                  {t('history.export_title')}
                </h2>
                <p className="text-sm sm:text-base text-text-muted">
                  {t('history.export_desc')}
                </p>
              </div>

              <SegmentedScale<ConsultationExportMode>
                legend={t('dossier.mode_legend')}
                value={exportMode}
                onChange={setExportMode}
                columnsClassName="grid-cols-1 sm:grid-cols-2 md:grid-cols-1 lg:grid-cols-2"
                options={[
                  {
                    value: 'quick_txt',
                    label: t('dossier.mode_quick_label'),
                    description: t('dossier.mode_quick_desc'),
                  },
                  {
                    value: 'detailed_dossier',
                    label: t('dossier.mode_detailed_label'),
                    description: t('dossier.mode_detailed_desc'),
                  },
                ]}
              />

              {exportMode === 'quick_txt' ? (
                <div className="space-y-4 min-w-0">
                  <pre className="whitespace-pre-wrap break-words rounded-xl border border-border bg-bg p-4 text-xs sm:text-sm text-text font-mono leading-relaxed">
                    {summaryText}
                  </pre>

                  <div className="flex flex-wrap gap-3">
                    <button
                      type="button"
                      onClick={() => void handleCopySummary()}
                      className="min-h-[3rem] px-4 py-2.5 rounded-xl bg-primary text-primary-fg font-semibold inline-flex items-center justify-center gap-2 hover:opacity-95"
                    >
                      {copiedSummary ? (
                        <Check
                          className="w-4 h-4 shrink-0"
                          aria-hidden="true"
                        />
                      ) : (
                        <Copy className="w-4 h-4 shrink-0" aria-hidden="true" />
                      )}
                      <span>
                        {copiedSummary
                          ? t('history.export_copied_status')
                          : t('history.export_copy_cta')}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={handleDownloadSummary}
                      className="min-h-[3rem] px-4 py-2.5 rounded-xl border border-border-strong bg-surface text-text font-semibold inline-flex items-center justify-center gap-2 hover:bg-surface-muted"
                    >
                      <Download
                        className="w-4 h-4 text-primary shrink-0"
                        aria-hidden="true"
                      />
                      <span>{t('history.export_download_cta')}</span>
                    </button>
                  </div>
                </div>
              ) : (
                <DossierBuilderPanel
                  config={dossierConfig}
                  dayGroups={dossierDayGroups}
                  payload={dossierPayload}
                  sharedDevice={session.sharedDevice}
                  copiedDetailedTxt={copiedDetailedTxt}
                  onApplyPreset={handleApplyDossierPreset}
                  onClearSelection={handleClearDossierSelection}
                  onChangeCustomDate={handleChangeDossierCustomDate}
                  onClearCustomDates={handleClearDossierCustomDates}
                  onToggleDayGroup={handleToggleDossierDayGroup}
                  onToggleSingleRecord={handleToggleDossierSingleRecord}
                  onToggleTopicChip={handleToggleDossierTopicChip}
                  onChangeAgendaNotes={handleChangeDossierAgendaNotes}
                  onToggleSection={handleToggleDossierSection}
                  onChangeSecondaryChartMetric={handleChangeDossierChartMetric}
                  onToggleTextNote={handleToggleDossierTextNote}
                  onToggleAudioNote={handleToggleDossierAudioNote}
                  onClearAllOptIn={handleClearAllDossierOptIn}
                  onChangeAudioExportMode={handleChangeDossierAudioMode}
                  onDownloadSingleAudio={handleDownloadSingleDossierAudio}
                  onOpenScreenMode={() => setIsDossierScreenOpen(true)}
                  onDownloadHtml={handleDownloadDossierHtml}
                  onPrintA4={handlePrintDossierA4}
                  onCopyDetailedTxt={() => void handleCopyDossierDetailedTxt()}
                  onDownloadDetailedTxt={handleDownloadDossierDetailedTxt}
                />
              )}
            </section>
          </>
        )}

        {/* 5-second Undo bar (role="status") */}
        {deletedItem && (
          <div
            role="status"
            aria-live="polite"
            className="sinalia-card rounded-2xl border-2 border-border-strong bg-surface p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 shadow-md"
          >
            <p className="text-base font-semibold text-text">
              {t('history.undo_deleted_message')}
            </p>
            <button
              type="button"
              onClick={handleUndoDelete}
              className="min-h-[3rem] px-4 py-2.5 rounded-xl bg-primary text-primary-fg font-bold inline-flex items-center justify-center gap-2 shrink-0"
            >
              <RotateCcw className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{t('history.undo_cta')}</span>
            </button>
          </div>
        )}

        {/* Chronological Timeline (cards, never chat) */}
        {analysis.filteredRecords.length > 0 && (
          <section
            aria-labelledby="history-timeline-heading"
            className="space-y-4"
          >
            <h2
              id="history-timeline-heading"
              className="text-xl font-bold text-text"
            >
              {t('history.timeline_title')}
            </h2>

            <div className="space-y-4">
              {analysis.filteredRecords.map((rec) => {
                const emptyVal = t('history.table_empty_cell');
                const energyText =
                  rec.energia !== undefined
                    ? `${rec.energia}/5 (${t(`checkin.energy_${rec.energia}`)})`
                    : emptyVal;
                const sensoryText =
                  rec.cargaSensorial !== undefined
                    ? `${rec.cargaSensorial}/5 (${t(`checkin.sensory_${rec.cargaSensorial}`)})`
                    : emptyVal;
                const maskingText =
                  rec.esforcoMasking !== undefined
                    ? `${rec.esforcoMasking}/4 (${t(`checkin.masking_${rec.esforcoMasking}`)})`
                    : emptyVal;

                const hasDiary = Boolean(rec.notaTexto || rec.notaAudioUrl);

                return (
                  <article
                    key={rec.id}
                    className="sinalia-card rounded-2xl border border-border bg-surface p-5 space-y-3.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-base sm:text-lg font-bold text-text">
                          {formatCardTimestamp(rec.timestamp)}
                        </h3>
                        <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-surface-muted text-text border border-border">
                          {t(`history.timeline_mode_${rec.mode}`)}
                        </span>
                        {rec.seloPrecisao !== 'tempo_real' && (
                          <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-bg text-text-muted border border-border">
                            {t(`checkin.precision.${rec.seloPrecisao}`)}
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-2">
                        <Link
                          to={`/checkin?edit=${rec.id}`}
                          className="min-h-[2.75rem] px-3.5 py-2 rounded-xl border border-border bg-bg text-sm font-semibold text-text inline-flex items-center gap-1.5 hover:border-border-strong"
                        >
                          <Edit3
                            className="w-4 h-4 shrink-0"
                            aria-hidden="true"
                          />
                          <span>{t('history.timeline_edit_cta')}</span>
                        </Link>
                        <button
                          type="button"
                          onClick={() => handleDeleteRecord(rec.id)}
                          className="min-h-[2.75rem] px-3.5 py-2 rounded-xl border border-border bg-bg text-sm font-semibold text-text inline-flex items-center gap-1.5 hover:border-border-strong"
                        >
                          <Trash2
                            className="w-4 h-4 shrink-0"
                            aria-hidden="true"
                          />
                          <span>{t('history.timeline_delete_cta')}</span>
                        </button>
                      </div>
                    </div>

                    <p className="text-sm sm:text-base font-medium text-text">
                      {t('history.timeline_summary_line', {
                        energy: energyText,
                        sensory: sensoryText,
                        masking: maskingText,
                      })}
                    </p>

                    {(rec.sinaisCorporais.length > 0 ||
                      rec.contexto.length > 0 ||
                      rec.estadoResposta ||
                      rec.recuperacao) && (
                      <div className="flex flex-wrap gap-2">
                        {rec.sinaisCorporais.map((sig) => (
                          <span
                            key={`sig-${sig}`}
                            className="text-xs sm:text-sm px-2.5 py-1 rounded-lg border border-border bg-bg text-text"
                          >
                            {resolveSignalLabel(sig)}
                          </span>
                        ))}
                        {rec.contexto.map((ctx) => (
                          <span
                            key={`ctx-${ctx}`}
                            className="text-xs sm:text-sm px-2.5 py-1 rounded-lg border border-border bg-surface-muted text-text"
                          >
                            {resolveContextLabel(ctx)}
                          </span>
                        ))}
                        {rec.estadoResposta && (
                          <span className="text-xs sm:text-sm px-2.5 py-1 rounded-lg border border-border bg-surface-muted text-text">
                            {t('history.timeline_reaction_badge', {
                              reaction: t(
                                `checkin.reaction_${rec.estadoResposta}`,
                              ),
                            })}
                          </span>
                        )}
                        {rec.recuperacao && (
                          <span className="text-xs sm:text-sm px-2.5 py-1 rounded-lg border border-border bg-surface-muted text-text">
                            {t('history.timeline_recovery_badge', {
                              recovery: t(
                                `checkin.recovery_${rec.recuperacao}`,
                              ),
                            })}
                          </span>
                        )}
                      </div>
                    )}

                    {hasDiary && (
                      <details className="rounded-xl border border-border bg-bg p-3.5">
                        <summary className="cursor-pointer font-semibold text-sm sm:text-base text-primary min-h-[2.5rem] flex items-center gap-2">
                          <FileText
                            className="w-4 h-4 shrink-0"
                            aria-hidden="true"
                          />
                          <span>{t('history.timeline_diary_toggle')}</span>
                        </summary>
                        <div className="pt-3 space-y-3">
                          {rec.notaTexto && (
                            <p className="text-sm sm:text-base text-text leading-relaxed whitespace-pre-wrap">
                              {rec.notaTexto}
                            </p>
                          )}
                          {rec.notaAudioUrl && (
                            <div className="space-y-2">
                              <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm font-semibold text-text">
                                <Volume2
                                  className="w-4 h-4 text-primary shrink-0"
                                  aria-hidden="true"
                                />
                                <span>{t('history.timeline_voice_label')}</span>
                                {isDemoVoiceNoteUrl(rec.notaAudioUrl) && (
                                  <span className="px-2 py-0.5 rounded-full bg-surface-muted border border-border text-xs">
                                    {t('history.timeline_voice_demo_badge')}
                                  </span>
                                )}
                              </div>
                              <audio
                                src={rec.notaAudioUrl}
                                controls
                                className="w-full"
                              />
                            </div>
                          )}
                        </div>
                      </details>
                    )}
                  </article>
                );
              })}
            </div>
          </section>
        )}

        {/* Modo Consulta Presencial em Tela Cheia (FocusTrapModal, Esc devolvendo foco ao botão acionador) */}
        <DossierScreenModal
          isOpen={isDossierScreenOpen}
          onClose={() => setIsDossierScreenOpen(false)}
          payload={dossierPayload}
          config={dossierConfig}
          libraryFeedback={libraryFeedback}
          onDownloadSingleAudio={handleDownloadSingleDossierAudio}
          onPrintA4={handlePrintDossierA4}
        />
      </div>
    </div>
  );
};
