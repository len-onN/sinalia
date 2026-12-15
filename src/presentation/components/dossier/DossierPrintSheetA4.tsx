import React, { useMemo } from 'react';
import { LIBRARY_CARDS_CATALOG } from '../../../domain/data/libraryCardsCatalog';
import type { LibraryFeedbackItem } from '../../../domain/entities/AppState';
import type {
  ConsultationDossierConfig,
  ConsultationDossierPayload,
} from '../../../domain/entities/ConsultationDossier';
import { formatLocalDateTimePtBr } from '../../../domain/services/ConsultationDossierBuilder';
import { defaultDossierStaticSvgBuilder } from '../../../domain/services/DossierStaticSvgBuilder';
import { formatDateKeyPtBr } from '../../../domain/services/HistoryAnalyzer';
import { useTranslator } from '../../hooks/useText';

export interface DossierPrintSheetA4Props {
  payload: ConsultationDossierPayload;
  config: ConsultationDossierConfig;
  libraryFeedback: Record<string, LibraryFeedbackItem>;
}

function formatDateAndTimePartsPtBr(iso: string): { date: string; time: string } {
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) {
    return { date: iso, time: '' };
  }
  const dd = String(parsed.getDate()).padStart(2, '0');
  const mm = String(parsed.getMonth() + 1).padStart(2, '0');
  const yyyy = parsed.getFullYear();
  const hh = String(parsed.getHours()).padStart(2, '0');
  const min = String(parsed.getMinutes()).padStart(2, '0');
  return {
    date: `${dd}/${mm}/${yyyy}`,
    time: `${hh}:${min}`,
  };
}

function formatDecimalPtBr(value: number | null, emptyText: string): string {
  if (value === null || Number.isNaN(value)) {
    return emptyText;
  }
  return value.toFixed(1).replace('.', ',');
}

/**
 * Folha A4 dedicada (.sinalia-print-only) para Impressão Física ou "Salvar como PDF".
 * Mantém fundo #FFFFFF, texto #000000, bordas nítidas, SVG estático de alto contraste
 * (independente do tema sensorial ativo na tela), break-inside: avoid nos episódios
 * e selos documentais explícitos para gravações de voz autorizadas.
 */
export const DossierPrintSheetA4: React.FC<DossierPrintSheetA4Props> = ({
  payload,
  config,
  libraryFeedback,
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

  const staticSvgMarkup = useMemo(
    () =>
      defaultDossierStaticSvgBuilder.build({
        dailyBuckets: payload.subsetAnalysis.dailyBuckets,
        secondaryMetric: config.secondaryChartMetric,
        resolveText: (key, vars) => t(key, vars),
      }),
    [payload.subsetAnalysis.dailyBuckets, config.secondaryChartMetric, t],
  );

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

  const hasAgenda =
    payload.resolvedTopics.length > 0 || payload.customAgendaNotes.length > 0;

  return (
    <div className="sinalia-print-only bg-white text-black space-y-4">
      {/* Cabeçalho Documental A4 */}
      <div className="border-2 border-black rounded-lg p-3.5 bg-white text-black space-y-1.5">
        <h2 className="text-lg font-extrabold text-black leading-snug">
          {t('dossier.doc_title')}
        </h2>
        <p className="text-xs font-semibold text-black">
          {t('dossier.doc_generated_at', { dateTime: generatedAtFormatted })}
          {payload.holderDisplayName
            ? ` · ${t('dossier.doc_holder_label', {
                name: payload.holderDisplayName,
              })}`
            : ''}
        </p>
        <p className="text-xs font-bold text-black border-t border-black pt-1.5 leading-snug">
          {scopeDeclaration}
        </p>
      </div>

      {/* Pauta e Tópicos Prioritários */}
      {hasAgenda && (
        <div
          style={{ breakInside: 'avoid', pageBreakInside: 'avoid' }}
          className="border-2 border-black rounded-lg p-3.5 bg-white text-black space-y-2"
        >
          <h3 className="text-sm font-extrabold uppercase tracking-wide border-b border-black pb-1 text-black">
            {t('dossier.doc_agenda_heading')}
          </h3>
          {payload.resolvedTopics.length > 0 && (
            <ul className="list-disc pl-5 space-y-1 text-xs font-semibold text-black">
              {payload.resolvedTopics.map((topic, idx) => (
                <li key={`${topic}-${idx}`}>{topic}</li>
              ))}
            </ul>
          )}
          {payload.customAgendaNotes.length > 0 && (
            <div className="border border-black rounded p-2.5 bg-white text-black space-y-0.5">
              <p className="text-xs font-extrabold text-black">
                {t('dossier.doc_agenda_notes_heading')}:
              </p>
              <p className="text-xs text-black whitespace-pre-wrap break-words leading-snug">
                {payload.customAgendaNotes}
              </p>
            </div>
          )}
        </div>
      )}

      {/* Resumo Executivo */}
      {config.includeExecutiveSummary &&
        payload.executiveSummaryTxt.length > 0 && (
          <div
            style={{ breakInside: 'avoid', pageBreakInside: 'avoid' }}
            className="border border-black rounded-lg p-3.5 bg-white text-black space-y-2"
          >
            <h3 className="text-sm font-extrabold uppercase tracking-wide border-b border-black pb-1 text-black">
              {t('dossier.doc_summary_heading')}
            </h3>
            <pre className="whitespace-pre-wrap break-words text-xs font-mono text-black leading-relaxed m-0">
              {payload.executiveSummaryTxt}
            </pre>
          </div>
        )}

      {/* Gráfico Vetorial Estático de Alto Contraste (DossierStaticSvgBuilder) */}
      {config.includeVisualChart && (
        <div
          style={{ breakInside: 'avoid', pageBreakInside: 'avoid' }}
          className="border border-black rounded-lg p-3.5 bg-white text-black space-y-2"
        >
          <h3 className="text-sm font-extrabold uppercase tracking-wide border-b border-black pb-1 text-black">
            {t('dossier.doc_chart_heading')}
          </h3>
          <div
            className="w-full bg-white [&_svg]:block [&_svg]:w-full [&_svg]:h-auto"
            dangerouslySetInnerHTML={{ __html: staticSvgMarkup }}
          />
        </div>
      )}

      {/* Tabela Diária de Médias e Pausas */}
      {config.includeMetricTable &&
        payload.subsetAnalysis.dailyBuckets.length > 0 && (
          <div className="border border-black rounded-lg p-3.5 bg-white text-black space-y-2">
            <h3 className="text-sm font-extrabold uppercase tracking-wide border-b border-black pb-1 text-black">
              {t('dossier.doc_table_heading')}
            </h3>
            <table className="w-full border-collapse text-left text-xs text-black">
              <thead>
                <tr className="border-b-2 border-black">
                  <th scope="col" className="py-1.5 pr-2 font-extrabold text-black">
                    {t('dossier.doc_table_col_date')}
                  </th>
                  <th scope="col" className="py-1.5 px-2 font-extrabold text-black">
                    {t('dossier.doc_table_col_count')}
                  </th>
                  <th scope="col" className="py-1.5 px-2 font-extrabold text-black">
                    {t('dossier.doc_table_col_energy')}
                  </th>
                  <th scope="col" className="py-1.5 px-2 font-extrabold text-black">
                    {t('dossier.doc_table_col_sensory')}
                  </th>
                  <th scope="col" className="py-1.5 pl-2 font-extrabold text-black">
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
                        className="border-b border-black last:border-b-0 italic text-black"
                      >
                        <td className="py-1.5 pr-2 font-semibold">{dateLabel}</td>
                        <td colSpan={4} className="py-1.5 pl-2">
                          {t('dossier.doc_table_pause_row')}
                        </td>
                      </tr>
                    );
                  }
                  return (
                    <tr
                      key={bucket.dateKey}
                      className="border-b border-black last:border-b-0 text-black"
                    >
                      <td className="py-1.5 pr-2 font-semibold">{dateLabel}</td>
                      <td className="py-1.5 px-2">{bucket.recordsCount}</td>
                      <td className="py-1.5 px-2">
                        {formatDecimalPtBr(bucket.avgEnergia, emptyCell)} / 5
                      </td>
                      <td className="py-1.5 px-2">
                        {formatDecimalPtBr(bucket.avgCargaSensorial, emptyCell)}{' '}
                        / 5
                      </td>
                      <td className="py-1.5 pl-2">
                        {formatDecimalPtBr(bucket.avgMasking, emptyCell)} / 4
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

      {/* Sinais Frequentes, Contextos e Estratégias que Ajudaram */}
      {config.includePatternsAndLibrary && (
        <div
          style={{ breakInside: 'avoid', pageBreakInside: 'avoid' }}
          className="border border-black rounded-lg p-3.5 bg-white text-black space-y-1.5 text-xs"
        >
          <h3 className="text-sm font-extrabold uppercase tracking-wide border-b border-black pb-1 text-black">
            {t('dossier.doc_patterns_heading')}
          </h3>

          <p className="text-black">
            <span className="font-extrabold">
              {`${t('dossier.doc_patterns_signals')}: `}
            </span>
            {payload.subsetAnalysis.topBodySignals.length > 0
              ? payload.subsetAnalysis.topBodySignals
                  .map(
                    (item) =>
                      `${resolveSignalLabel(item.code)} (${item.count}x)`,
                  )
                  .join(', ')
              : t('dossier.doc_patterns_none')}
          </p>

          <p className="text-black">
            <span className="font-extrabold">
              {`${t('dossier.doc_patterns_contexts')}: `}
            </span>
            {payload.subsetAnalysis.topHighLoadContexts.length > 0
              ? payload.subsetAnalysis.topHighLoadContexts
                  .map(
                    (item) =>
                      `${resolveContextLabel(item.code)} (${item.count}x)`,
                  )
                  .join(', ')
              : t('dossier.doc_patterns_none')}
          </p>

          {payload.subsetAnalysis.topCooccurrence && (
            <p className="text-black">
              <span className="font-extrabold">
                {`${t('dossier.doc_patterns_cooccurrence')}: `}
              </span>
              {`${resolveSignalLabel(
                payload.subsetAnalysis.topCooccurrence.signalCode,
              )} + ${resolveContextLabel(
                payload.subsetAnalysis.topCooccurrence.contextCode,
              )} (${payload.subsetAnalysis.topCooccurrence.count}x)`}
            </p>
          )}

          <p className="text-black">
            <span className="font-extrabold">
              {`${t('dossier.doc_patterns_wear')}: `}
            </span>
            {t('dossier.doc_patterns_wear_value', {
              highMasking: payload.subsetAnalysis.highMaskingCount,
              noRecoveryStreak: payload.subsetAnalysis.maxNoRecoveryStreak,
            })}
          </p>

          {payload.subsetAnalysis.hasCumulativeWearAlert && (
            <p className="font-bold text-black">
              {t('dossier.doc_patterns_wear_alert')}
            </p>
          )}

          <p className="text-black">
            <span className="font-extrabold">
              {`${t('dossier.doc_patterns_helpful_cards')}: `}
            </span>
            {helpfulCards.length > 0
              ? helpfulCards.join(', ')
              : t('dossier.doc_patterns_none')}
          </p>
        </div>
      )}

      {/* Registros Episódicos Selecionados */}
      <div className="border border-black rounded-lg p-3.5 bg-white text-black space-y-2.5">
        <h3 className="text-sm font-extrabold uppercase tracking-wide border-b border-black pb-1 text-black">
          {t('dossier.doc_episodes_heading', {
            count: payload.curatedEpisodes.length,
          })}
        </h3>

        {payload.curatedEpisodes.length === 0 ? (
          <p className="text-xs text-black">{t('dossier.doc_patterns_none')}</p>
        ) : (
          <div className="space-y-2.5">
            {payload.curatedEpisodes.map((episode) => {
              const { record } = episode;
              const parts = formatDateAndTimePartsPtBr(record.timestamp);
              const dateTimeHeader = parts.time
                ? `${parts.date} ${parts.time}`
                : parts.date;

              const metricsLine: string[] = [];
              if (record.energia !== undefined) {
                metricsLine.push(
                  `${t('dossier.doc_episode_energy_label')}: ${record.energia}/5`,
                );
              }
              if (record.cargaSensorial !== undefined) {
                metricsLine.push(
                  `${t('dossier.doc_episode_sensory_label')}: ${record.cargaSensorial}/5`,
                );
              }
              if (record.esforcoMasking !== undefined) {
                metricsLine.push(
                  `${t('dossier.doc_episode_masking_label')}: ${record.esforcoMasking}/4`,
                );
              }
              if (record.estadoResposta) {
                metricsLine.push(
                  `${t('dossier.doc_episode_response_label')}: ${t(`checkin.reaction_${record.estadoResposta}`)}`,
                );
              }
              if (record.recuperacao) {
                metricsLine.push(
                  `${t('dossier.doc_episode_recovery_label')}: ${t(`checkin.recovery_${record.recuperacao}`)}`,
                );
              }

              return (
                <div
                  key={record.id}
                  style={{ breakInside: 'avoid', pageBreakInside: 'avoid' }}
                  className="border border-black rounded p-2.5 bg-white text-black space-y-1 text-xs"
                >
                  <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-black pb-1">
                    <p className="font-extrabold text-black">{dateTimeHeader}</p>
                    <p className="font-semibold text-black">
                      {`${t('dossier.doc_episode_mode_label')}: ${t(`history.timeline_mode_${record.mode}`)} · ${t('dossier.doc_episode_stamp_label')}: ${t(`checkin.precision.${record.seloPrecisao}`)}`}
                    </p>
                  </div>

                  {metricsLine.length > 0 && (
                    <p className="font-semibold text-black">
                      {metricsLine.join(' | ')}
                    </p>
                  )}

                  {record.sinaisCorporais.length > 0 && (
                    <p className="text-black">
                      <span className="font-bold">
                        {`${t('dossier.doc_episode_signals_label')}: `}
                      </span>
                      {record.sinaisCorporais
                        .map((code) => resolveSignalLabel(code))
                        .join(', ')}
                    </p>
                  )}

                  {record.contexto.length > 0 && (
                    <p className="text-black">
                      <span className="font-bold">
                        {`${t('dossier.doc_episode_contexts_label')}: `}
                      </span>
                      {record.contexto
                        .map((code) => resolveContextLabel(code))
                        .join(', ')}
                    </p>
                  )}

                  {episode.includeTextNote && record.notaTexto && (
                    <div className="border border-black rounded p-2 mt-1 bg-white text-black space-y-0.5">
                      <p className="font-extrabold text-black">
                        {t('dossier.doc_episode_text_note_label')}:
                      </p>
                      <p className="whitespace-pre-wrap break-words text-black leading-snug">
                        {record.notaTexto.trim()}
                      </p>
                    </div>
                  )}

                  {episode.includeAudioNote && record.notaAudioUrl && (
                    <p className="font-bold text-black border border-dashed border-black rounded p-1.5 mt-1">
                      {t('dossier.print_audio_documentary_stamp', {
                        date: parts.date,
                        time: parts.time,
                      })}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Rodapé Ético e Regulatório Fixo */}
      <div className="border-t-2 border-black pt-2 text-xs font-semibold text-black leading-snug">
        {t('dossier.regulatory_disclaimer')}
      </div>
    </div>
  );
};
