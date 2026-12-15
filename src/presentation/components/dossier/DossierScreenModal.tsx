import React from 'react';
import { Download, FileText, MessageSquare, Printer, Volume2 } from 'lucide-react';
import { LIBRARY_CARDS_CATALOG } from '../../../domain/data/libraryCardsCatalog';
import type {
  CheckinRecord,
  LibraryFeedbackItem,
} from '../../../domain/entities/AppState';
import type {
  ConsultationDossierConfig,
  ConsultationDossierPayload,
} from '../../../domain/entities/ConsultationDossier';
import { formatLocalDateTimePtBr } from '../../../domain/services/ConsultationDossierBuilder';
import { formatDateKeyPtBr } from '../../../domain/services/HistoryAnalyzer';
import { sanitizeSafeAudioDataUrl } from '../../../infrastructure/dossier/DossierFileDownloader';
import { useTranslator } from '../../hooks/useText';
import { FocusTrapModal } from '../a11y/FocusTrapModal';
import { LongitudinalSvgChart } from '../history/LongitudinalSvgChart';

export interface DossierScreenModalProps {
  isOpen: boolean;
  onClose: () => void;
  payload: ConsultationDossierPayload;
  config: ConsultationDossierConfig;
  libraryFeedback: Record<string, LibraryFeedbackItem>;
  onDownloadSingleAudio: (record: CheckinRecord) => void;
  onPrintA4: () => void;
}

function formatDecimalPtBr(value: number | null, emptyText: string): string {
  if (value === null || Number.isNaN(value)) {
    return emptyText;
  }
  return value.toFixed(1).replace('.', ',');
}

export const DossierScreenModal: React.FC<DossierScreenModalProps> = ({
  isOpen,
  onClose,
  payload,
  config,
  libraryFeedback,
  onDownloadSingleAudio,
  onPrintA4,
}) => {
  const t = useTranslator();
  const emptyCell = t('history.table_empty_cell');

  const generatedDate = new Date(payload.generatedAtIso);
  const generatedAtFormatted = Number.isNaN(generatedDate.getTime())
    ? payload.generatedAtIso
    : formatLocalDateTimePtBr(generatedDate);

  const scopeDeclaration = payload.isCuratedSubset
    ? t('dossier.scope_curated_subset', {
        selected: payload.selectedRecordsCount,
        totalInWindow: payload.candidateRecordsCount,
        start: payload.windowStartFormatted,
        end: payload.windowEndFormatted,
      })
    : t('dossier.scope_full_window', {
        selected: payload.selectedRecordsCount,
        start: payload.windowStartFormatted,
        end: payload.windowEndFormatted,
        emptyDays: payload.subsetAnalysis.daysWithoutRecords,
      });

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

  const helpfulCards = LIBRARY_CARDS_CATALOG.filter(
    (card) => libraryFeedback[card.id]?.rating === 'ajudou',
  ).map((card) => t(card.titleKey));

  const secondaryLegendLabel =
    config.secondaryChartMetric === 'masking'
      ? t('dossier.svg_legend_masking')
      : t('dossier.svg_legend_sensory');

  const chartAriaSummary = t('dossier.svg_aria_label', {
    secondaryLabel: secondaryLegendLabel,
  });

  const hasAgenda =
    payload.resolvedTopics.length > 0 || payload.customAgendaNotes.length > 0;

  return (
    <FocusTrapModal
      isOpen={isOpen}
      onClose={onClose}
      title={t('dossier.screen_modal_title')}
      fullscreen
    >
      <div className="space-y-6 min-w-0">
        {/* 1. Cabeçalho com escopo transparente do recorte */}
        <section
          aria-labelledby="dossier-screen-scope-heading"
          className="rounded-2xl border-2 border-border-strong bg-bg p-4 sm:p-5 space-y-3 min-w-0"
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="space-y-1 min-w-0">
              <h3
                id="dossier-screen-scope-heading"
                className="text-lg font-bold text-text break-words"
              >
                {t('dossier.doc_scope_heading')}
              </h3>
              <p className="text-sm text-text-muted break-words">
                {t('dossier.doc_generated_at', {
                  dateTime: generatedAtFormatted,
                })}
                {payload.holderDisplayName
                  ? ` · ${t('dossier.doc_holder_label', {
                      name: payload.holderDisplayName,
                    })}`
                  : ''}
              </p>
            </div>

            <button
              type="button"
              onClick={onPrintA4}
              className="min-h-[3rem] px-4 py-2 rounded-xl border border-border-strong bg-surface text-text font-semibold text-sm inline-flex items-center gap-2 shrink-0 hover:bg-surface-muted"
            >
              <Printer className="w-4 h-4 text-primary shrink-0" aria-hidden="true" />
              <span>{t('dossier.print_a4_cta')}</span>
            </button>
          </div>

          <p className="text-base font-semibold text-text leading-relaxed break-words">
            {scopeDeclaration}
          </p>

          <p className="text-xs sm:text-sm text-text-muted leading-relaxed break-words">
            {t('dossier.regulatory_disclaimer')}
          </p>
        </section>

        {/* 2. Destaque no topo: Pauta / O que quero conversar hoje */}
        {hasAgenda && (
          <section
            aria-labelledby="dossier-screen-agenda-heading"
            className="rounded-2xl border-2 border-border-strong bg-surface p-5 sm:p-6 space-y-4 min-w-0 shadow-sm"
          >
            <div className="flex items-center gap-2.5">
              <MessageSquare
                className="w-5 h-5 text-primary shrink-0"
                aria-hidden="true"
              />
              <h3
                id="dossier-screen-agenda-heading"
                className="text-lg sm:text-xl font-bold text-text break-words"
              >
                {t('dossier.screen_agenda_highlight_title')}
              </h3>
            </div>

            {payload.resolvedTopics.length > 0 && (
              <ul className="list-disc pl-5 space-y-2 text-base font-semibold text-text">
                {payload.resolvedTopics.map((topic, index) => (
                  <li key={`${topic}-${index}`} className="break-words">
                    {topic}
                  </li>
                ))}
              </ul>
            )}

            {payload.customAgendaNotes.length > 0 && (
              <div className="rounded-xl border border-border bg-bg p-4 space-y-1.5 min-w-0">
                <p className="text-sm font-bold text-text">
                  {t('dossier.doc_agenda_notes_heading')}
                </p>
                <p className="text-base text-text leading-relaxed whitespace-pre-wrap break-words">
                  {payload.customAgendaNotes}
                </p>
              </div>
            )}
          </section>
        )}

        {/* 3. Resumo Executivo do Recorte */}
        {config.includeExecutiveSummary &&
          payload.executiveSummaryTxt.length > 0 && (
            <section
              aria-labelledby="dossier-screen-summary-heading"
              className="rounded-2xl border border-border bg-surface p-5 space-y-3 min-w-0"
            >
              <h3
                id="dossier-screen-summary-heading"
                className="text-lg font-bold text-text break-words"
              >
                {t('dossier.doc_summary_heading')}
              </h3>
              <pre className="whitespace-pre-wrap break-words rounded-xl border border-border bg-bg p-4 text-sm sm:text-base text-text font-mono leading-relaxed">
                {payload.executiveSummaryTxt}
              </pre>
            </section>
          )}

        {/* 4. Gráfico SVG Longitudinal */}
        {config.includeVisualChart && (
          <section
            aria-labelledby="dossier-screen-chart-heading"
            className="rounded-2xl border border-border bg-surface p-5 space-y-4 min-w-0"
          >
            <h3
              id="dossier-screen-chart-heading"
              className="text-lg font-bold text-text break-words"
            >
              {t('dossier.doc_chart_heading')}
            </h3>
            <LongitudinalSvgChart
              buckets={payload.subsetAnalysis.dailyBuckets}
              secondarySeries={config.secondaryChartMetric}
              ariaSummary={chartAriaSummary}
            />
          </section>
        )}

        {/* 5. Tabela Diária Acessível de Médias e Pausas */}
        {config.includeMetricTable &&
          payload.subsetAnalysis.dailyBuckets.length > 0 && (
            <section
              aria-labelledby="dossier-screen-table-heading"
              className="rounded-2xl border border-border bg-surface p-5 space-y-4 min-w-0"
            >
              <h3
                id="dossier-screen-table-heading"
                className="text-lg font-bold text-text break-words"
              >
                {t('dossier.doc_table_heading')}
              </h3>
              <div className="overflow-x-auto rounded-xl border border-border">
                <table className="w-full border-collapse text-left text-sm sm:text-base">
                  <caption className="sr-only">
                    {t('dossier.doc_table_heading')}
                  </caption>
                  <thead className="bg-surface-muted text-text">
                    <tr>
                      <th scope="col" className="p-3 font-bold border-b border-border">
                        {t('dossier.doc_table_col_date')}
                      </th>
                      <th scope="col" className="p-3 font-bold border-b border-border">
                        {t('dossier.doc_table_col_count')}
                      </th>
                      <th scope="col" className="p-3 font-bold border-b border-border">
                        {t('dossier.doc_table_col_energy')}
                      </th>
                      <th scope="col" className="p-3 font-bold border-b border-border">
                        {t('dossier.doc_table_col_sensory')}
                      </th>
                      <th scope="col" className="p-3 font-bold border-b border-border">
                        {t('dossier.doc_table_col_masking')}
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {payload.subsetAnalysis.dailyBuckets.map((bucket) => {
                      const dateLabel = formatDateKeyPtBr(bucket.dateKey);
                      if (!bucket.hasRecords) {
                        return (
                          <tr
                            key={bucket.dateKey}
                            className="bg-bg text-text-muted italic border-b border-border last:border-b-0"
                          >
                            <td className="p-3 font-medium">{dateLabel}</td>
                            <td colSpan={4} className="p-3">
                              {t('dossier.doc_table_pause_row')}
                            </td>
                          </tr>
                        );
                      }
                      return (
                        <tr
                          key={bucket.dateKey}
                          className="border-b border-border last:border-b-0 text-text"
                        >
                          <td className="p-3 font-semibold">{dateLabel}</td>
                          <td className="p-3">{bucket.recordsCount}</td>
                          <td className="p-3">
                            {formatDecimalPtBr(bucket.avgEnergia, emptyCell)} / 5
                          </td>
                          <td className="p-3">
                            {formatDecimalPtBr(
                              bucket.avgCargaSensorial,
                              emptyCell,
                            )}{' '}
                            / 5
                          </td>
                          <td className="p-3">
                            {formatDecimalPtBr(bucket.avgMasking, emptyCell)} / 4
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </section>
          )}

        {/* 6. Síntese de Sinais Corporais, Contextos e Estratégias que Ajudaram */}
        {config.includePatternsAndLibrary && (
          <section
            aria-labelledby="dossier-screen-patterns-heading"
            className="rounded-2xl border border-border bg-surface p-5 space-y-3.5 min-w-0"
          >
            <h3
              id="dossier-screen-patterns-heading"
              className="text-lg font-bold text-text break-words"
            >
              {t('dossier.doc_patterns_heading')}
            </h3>

            <dl className="space-y-3 text-sm sm:text-base">
              <div className="rounded-xl border border-border bg-bg p-3.5 space-y-1">
                <dt className="font-bold text-text">
                  {t('dossier.doc_patterns_signals')}
                </dt>
                <dd className="text-text break-words">
                  {payload.subsetAnalysis.topBodySignals.length > 0
                    ? payload.subsetAnalysis.topBodySignals
                        .map(
                          (item) =>
                            `${resolveSignalLabel(item.code)} (${item.count}x)`,
                        )
                        .join(', ')
                    : t('dossier.doc_patterns_none')}
                </dd>
              </div>

              <div className="rounded-xl border border-border bg-bg p-3.5 space-y-1">
                <dt className="font-bold text-text">
                  {t('dossier.doc_patterns_contexts')}
                </dt>
                <dd className="text-text break-words">
                  {payload.subsetAnalysis.topHighLoadContexts.length > 0
                    ? payload.subsetAnalysis.topHighLoadContexts
                        .map(
                          (item) =>
                            `${resolveContextLabel(item.code)} (${item.count}x)`,
                        )
                        .join(', ')
                    : t('dossier.doc_patterns_none')}
                </dd>
              </div>

              {payload.subsetAnalysis.topCooccurrence && (
                <div className="rounded-xl border border-border bg-bg p-3.5 space-y-1">
                  <dt className="font-bold text-text">
                    {t('dossier.doc_patterns_cooccurrence')}
                  </dt>
                  <dd className="text-text break-words">
                    {`${resolveSignalLabel(
                      payload.subsetAnalysis.topCooccurrence.signalCode,
                    )} + ${resolveContextLabel(
                      payload.subsetAnalysis.topCooccurrence.contextCode,
                    )} (${payload.subsetAnalysis.topCooccurrence.count}x)`}
                  </dd>
                </div>
              )}

              <div className="rounded-xl border border-border bg-bg p-3.5 space-y-1">
                <dt className="font-bold text-text">
                  {t('dossier.doc_patterns_wear')}
                </dt>
                <dd className="text-text space-y-1.5 break-words">
                  <p>
                    {t('dossier.doc_patterns_wear_value', {
                      highMasking: payload.subsetAnalysis.highMaskingCount,
                      noRecoveryStreak:
                        payload.subsetAnalysis.maxNoRecoveryStreak,
                    })}
                  </p>
                  {payload.subsetAnalysis.hasCumulativeWearAlert && (
                    <p className="font-semibold text-text">
                      {t('dossier.doc_patterns_wear_alert')}
                    </p>
                  )}
                </dd>
              </div>

              <div className="rounded-xl border border-border bg-bg p-3.5 space-y-1">
                <dt className="font-bold text-text">
                  {t('dossier.doc_patterns_helpful_cards')}
                </dt>
                <dd className="text-text break-words">
                  {helpfulCards.length > 0
                    ? helpfulCards.join(', ')
                    : t('dossier.doc_patterns_none')}
                </dd>
              </div>
            </dl>
          </section>
        )}

        {/* 7. Episódios Selecionados com Notas e Players de Áudio Autorizados */}
        <section
          aria-labelledby="dossier-screen-episodes-heading"
          className="rounded-2xl border border-border bg-surface p-5 space-y-4 min-w-0"
        >
          <h3
            id="dossier-screen-episodes-heading"
            className="text-lg font-bold text-text break-words"
          >
            {t('dossier.doc_episodes_heading', {
              count: payload.curatedEpisodes.length,
            })}
          </h3>

          {payload.curatedEpisodes.length === 0 ? (
            <p className="text-base text-text-muted">
              {t('dossier.doc_patterns_none')}
            </p>
          ) : (
            <div className="space-y-4 min-w-0">
              {payload.curatedEpisodes.map((episode) => {
                const { record } = episode;
                const recDate = new Date(record.timestamp);
                const formattedDateTime = Number.isNaN(recDate.getTime())
                  ? record.timestamp
                  : formatLocalDateTimePtBr(recDate);
                const safeAudioUrl = episode.includeAudioNote
                  ? sanitizeSafeAudioDataUrl(record.notaAudioUrl)
                  : null;

                return (
                  <article
                    key={record.id}
                    className="rounded-xl border border-border-strong bg-bg p-4 sm:p-5 space-y-3 min-w-0"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h4 className="text-base sm:text-lg font-bold text-text">
                        {formattedDateTime}
                      </h4>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-surface text-text border border-border">
                          {t(`history.timeline_mode_${record.mode}`)}
                        </span>
                        <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-surface-muted text-text border border-border">
                          {t(`checkin.precision.${record.seloPrecisao}`)}
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      {record.energia !== undefined && (
                        <span className="text-xs sm:text-sm font-semibold px-3 py-1 rounded-lg border border-border bg-surface text-text">
                          {`${t('dossier.doc_episode_energy_label')}: ${record.energia}/5 (${t(`checkin.energy_${record.energia}`)})`}
                        </span>
                      )}
                      {record.cargaSensorial !== undefined && (
                        <span className="text-xs sm:text-sm font-semibold px-3 py-1 rounded-lg border border-border bg-surface text-text">
                          {`${t('dossier.doc_episode_sensory_label')}: ${record.cargaSensorial}/5 (${t(`checkin.sensory_${record.cargaSensorial}`)})`}
                        </span>
                      )}
                      {record.esforcoMasking !== undefined && (
                        <span className="text-xs sm:text-sm font-semibold px-3 py-1 rounded-lg border border-border bg-surface text-text">
                          {`${t('dossier.doc_episode_masking_label')}: ${record.esforcoMasking}/4 (${t(`checkin.masking_${record.esforcoMasking}`)})`}
                        </span>
                      )}
                      {record.estadoResposta && (
                        <span className="text-xs sm:text-sm font-semibold px-3 py-1 rounded-lg border border-border bg-surface text-text">
                          {`${t('dossier.doc_episode_response_label')}: ${t(`checkin.reaction_${record.estadoResposta}`)}`}
                        </span>
                      )}
                      {record.recuperacao && (
                        <span className="text-xs sm:text-sm font-semibold px-3 py-1 rounded-lg border border-border bg-surface text-text">
                          {`${t('dossier.doc_episode_recovery_label')}: ${t(`checkin.recovery_${record.recuperacao}`)}`}
                        </span>
                      )}
                    </div>

                    {record.sinaisCorporais.length > 0 && (
                      <p className="text-sm sm:text-base text-text break-words">
                        <span className="font-bold">
                          {`${t('dossier.doc_episode_signals_label')}: `}
                        </span>
                        {record.sinaisCorporais
                          .map((code) => resolveSignalLabel(code))
                          .join(', ')}
                      </p>
                    )}

                    {record.contexto.length > 0 && (
                      <p className="text-sm sm:text-base text-text break-words">
                        <span className="font-bold">
                          {`${t('dossier.doc_episode_contexts_label')}: `}
                        </span>
                        {record.contexto
                          .map((code) => resolveContextLabel(code))
                          .join(', ')}
                      </p>
                    )}

                    {episode.includeTextNote && record.notaTexto && (
                      <div className="rounded-xl border border-border-strong bg-surface p-3.5 space-y-1.5 min-w-0">
                        <div className="flex items-center gap-2 text-xs sm:text-sm font-bold text-primary">
                          <FileText
                            className="w-4 h-4 shrink-0"
                            aria-hidden="true"
                          />
                          <span>{t('dossier.doc_episode_text_note_label')}</span>
                        </div>
                        <p className="text-sm sm:text-base text-text leading-relaxed whitespace-pre-wrap break-words">
                          {record.notaTexto.trim()}
                        </p>
                      </div>
                    )}

                    {episode.includeAudioNote && safeAudioUrl && (
                      <div className="rounded-xl border border-border-strong bg-surface p-3.5 space-y-2.5 min-w-0">
                        <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm font-bold text-primary">
                          <Volume2
                            className="w-4 h-4 shrink-0"
                            aria-hidden="true"
                          />
                          <span>
                            {t('dossier.doc_episode_audio_note_label')}
                          </span>
                          {episode.isDemoAudio && (
                            <span className="px-2.5 py-0.5 rounded-full bg-surface-muted border border-border text-text text-xs font-semibold">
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
                            className="min-h-[3rem] px-3.5 py-2 rounded-xl border border-border-strong bg-bg text-text font-semibold text-sm inline-flex items-center gap-2 hover:bg-surface-muted"
                          >
                            <Download
                              className="w-4 h-4 text-primary shrink-0"
                              aria-hidden="true"
                            />
                            <span>{t('dossier.download_single_audio_cta')}</span>
                          </button>
                        </div>
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </section>

        {/* Botão calmo de fechamento no rodapé */}
        <div className="flex justify-end pt-2">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[3rem] px-5 py-2.5 rounded-xl bg-primary text-primary-fg font-bold text-base inline-flex items-center justify-center hover:opacity-95"
          >
            {t('dossier.close_screen_mode_cta')}
          </button>
        </div>
      </div>
    </FocusTrapModal>
  );
};
