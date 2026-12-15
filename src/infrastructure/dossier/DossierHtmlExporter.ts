import { LIBRARY_CARDS_CATALOG } from '../../domain/data/libraryCardsCatalog';
import type {
  BodyResponseState,
  CheckinMode,
  LibraryFeedbackItem,
  PrecisionStamp,
  RecoveryStatus,
} from '../../domain/entities/AppState';
import type {
  ConsultationDossierConfig,
  ConsultationDossierPayload,
} from '../../domain/entities/ConsultationDossier';
import {
  formatLocalDateTimePtBr,
  formatShortLocalDateTimePtBr,
} from '../../domain/services/ConsultationDossierBuilder';
import { DossierStaticSvgBuilder } from '../../domain/services/DossierStaticSvgBuilder';
import { formatDateKeyPtBr } from '../../domain/services/HistoryAnalyzer';
import {
  extractAudioExtensionAndMime,
  formatDossierAudioFilename,
  sanitizeSafeAudioDataUrl,
} from './DossierFileDownloader';

export interface ExportDossierHtmlParams {
  payload: ConsultationDossierPayload;
  config: ConsultationDossierConfig;
  libraryFeedback?: Record<string, LibraryFeedbackItem>;
  resolveText?: (key: string, params?: Record<string, string | number>) => string;
}

/**
 * Mandatory strict HTML entity escaping for every user-supplied or localized string
 * interpolated into the offline HTML5 consultation dossier.
 */
export function escapeHtml(raw: string): string {
  return String(raw)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function interpolateVars(
  template: string,
  vars?: Record<string, string | number>,
): string {
  if (!vars) {
    return template;
  }
  return template.replace(/\{(\w+)\}/g, (_, token: string) => {
    const v = vars[token];
    return v !== undefined ? String(v) : `{${token}}`;
  });
}

function formatDecimalOrDash(val: number | null): string {
  if (val === null || Number.isNaN(val)) {
    return '—';
  }
  return val.toFixed(1).replace('.', ',');
}

const FALLBACK_TEXTS: Record<string, string> = {
  'a11y.skip_to_main': 'Pular para o conteúdo principal',
  'dossier.doc_title': 'Dossiê Seletivo de Autopercepção para Consulta — Sinalia',
  'dossier.doc_generated_at': 'Gerado em: {dateTime}',
  'dossier.doc_holder_label': 'Titular: {name}',
  'dossier.doc_scope_heading': 'Transparência do Recorte',
  'dossier.scope_full_window':
    'Recorte integral do período: todos os {selected} registros entre {start} e {end} ({emptyDays} dia(s) sem registro — pausa normal)',
  'dossier.scope_curated_subset':
    'Recorte selecionado pelo titular: {selected} de {totalInWindow} registros entre {start} e {end} (dias/episódios específicos escolhidos para esta consulta)',
  'dossier.doc_agenda_heading': 'Pauta e Tópicos Prioritários para a Consulta',
  'dossier.doc_agenda_notes_heading': 'Observações e perguntas do titular',
  'dossier.doc_summary_heading': 'Resumo Executivo do Recorte',
  'dossier.doc_chart_heading': 'Evolução Longitudinal no Recorte',
  'dossier.doc_table_heading': 'Tabela Diária de Médias e Pausas',
  'dossier.doc_table_col_date': 'Data',
  'dossier.doc_table_col_count': 'Check-ins',
  'dossier.doc_table_col_energy': 'Energia média',
  'dossier.doc_table_col_sensory': 'Carga sensorial média',
  'dossier.doc_table_col_masking': 'Esforço social médio',
  'dossier.doc_table_pause_row': 'Sem registro (pausa normal — lacuna neutra)',
  'dossier.doc_patterns_heading':
    'Sinais Frequentes, Contextos e Estratégias que Ajudaram',
  'dossier.doc_patterns_signals': 'Sinais corporais mais frequentes',
  'dossier.doc_patterns_contexts': 'Contextos associados a carga alta (>= 4)',
  'dossier.doc_patterns_cooccurrence': 'Co-ocorrência recorrente observada',
  'dossier.doc_patterns_wear': 'Indicadores de desgaste e recuperação',
  'dossier.doc_patterns_wear_value':
    '{highMasking} registro(s) com masking alto (>= 3) | Maior sequência sem recuperação: {noRecoveryStreak}',
  'dossier.doc_patterns_wear_alert':
    'Observação: houve 3 ou mais registros seguidos de esforço alto ou ausência de recuperação no recorte.',
  'dossier.doc_patterns_helpful_cards':
    'Estratégias da biblioteca marcadas como "Ajudou"',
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
  'dossier.doc_episode_audio_note_label': 'Nota de voz autorizada pelo titular',
  'dossier.doc_episode_audio_metadata_stamp':
    'Gravação de voz disponível no dispositivo do titular (registrada em {dateTime}).',
  'dossier.doc_episode_audio_download_link': 'Baixar áudio ({ext})',
  'dossier.doc_print_button': 'Imprimir / Salvar PDF',
  'dossier.regulatory_disclaimer':
    'Relato pessoal estruturado pelo titular para apoio à comunicação em consulta. Não constitui laudo, prontuário médico ou avaliação diagnóstica.',
};

const FALLBACK_MODES: Record<CheckinMode, string> = {
  relampago: 'Modo Relâmpago',
  corpo_ambiente: 'Corpo & Ambiente',
  energia_masking: 'Energia & Masking',
};

const FALLBACK_STAMPS: Record<PrecisionStamp, string> = {
  tempo_real: 'Em tempo real',
  memoria: 'De memória recente',
  estimativa: 'Estimativa aproximada',
  ajustado: 'Ajustado depois',
};

const FALLBACK_RESPONSES: Record<BodyResponseState, string> = {
  estavel: 'Estável / regulado',
  agitado: 'Agitado / alerta alto',
  desligando: 'Desligando / travando',
};

const FALLBACK_RECOVERIES: Record<RecoveryStatus, string> = {
  sim: 'Sim, consegui descansar',
  pouco: 'Um pouco / parcial',
  nao: 'Não consegui descomprimir',
};

const FALLBACK_SIGNALS: Record<string, string> = {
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

const FALLBACK_CONTEXTS: Record<string, string> = {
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

const FALLBACK_CARDS: Record<string, string> = {
  'card-1': 'Soltar o Ar Mais Devagar (Respiração em 2 Tempos)',
  'card-2': 'Água Fria nos Pulsos ou na Nuca',
  'card-3': 'Força Suave na Parede ou nas Mãos (Alívio de Tensão)',
  'card-4': 'Focar em 1 Objeto ou Ponto Parado',
  'card-5': 'Pausa Curta de Redução Sensorial',
  'card-6': 'Movimento Repetitivo Seguro (Descarregar Inquietação)',
  'card-7': 'Checagem Básica do Corpo (Água, Fome e Conforto)',
  'card-8': 'Tempo Sem Exigência Social (Recarregar Bateria)',
};

export class DossierHtmlExporter {
  private readonly svgBuilder: DossierStaticSvgBuilder;

  constructor(svgBuilder: DossierStaticSvgBuilder = new DossierStaticSvgBuilder()) {
    this.svgBuilder = svgBuilder;
  }

  exportHtml(params: ExportDossierHtmlParams): string {
    const { payload, config, libraryFeedback = {}, resolveText } = params;

    const t = (key: string, vars?: Record<string, string | number>): string => {
      if (resolveText) {
        const resolved = resolveText(key, vars);
        if (resolved !== key) {
          return interpolateVars(resolved, vars);
        }
      }
      const fallback = FALLBACK_TEXTS[key] ?? key;
      return interpolateVars(fallback, vars);
    };

    const lookupCode = (
      key: string,
      fallbackMap: Record<string, string>,
      code: string,
    ): string => {
      if (resolveText) {
        const out = resolveText(key);
        if (out !== key) {
          return out;
        }
      }
      return fallbackMap[code] ?? code;
    };

    const generatedDate = new Date(payload.generatedAtIso);
    const generatedAtText = Number.isNaN(generatedDate.getTime())
      ? payload.generatedAtIso
      : formatLocalDateTimePtBr(generatedDate);

    const scopeText = payload.isCuratedSubset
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

    const docTitle = t('dossier.doc_title');
    const printButtonText = t('dossier.doc_print_button');

    // 1. Agenda / Topics Section
    let agendaHtml = '';
    if (payload.resolvedTopics.length > 0 || payload.customAgendaNotes.length > 0) {
      const topicsListHtml =
        payload.resolvedTopics.length > 0
          ? `<ul class="topic-list">${payload.resolvedTopics
              .map((topic) => `<li>${escapeHtml(topic)}</li>`)
              .join('')}</ul>`
          : '';
      const notesHtml =
        payload.customAgendaNotes.length > 0
          ? `<div class="agenda-notes"><strong>${escapeHtml(
              t('dossier.doc_agenda_notes_heading'),
            )}:</strong><p class="pre-wrap">${escapeHtml(
              payload.customAgendaNotes,
            )}</p></div>`
          : '';

      agendaHtml = `
      <section class="card-section" aria-labelledby="sec-agenda">
        <h2 id="sec-agenda">${escapeHtml(t('dossier.doc_agenda_heading'))}</h2>
        ${topicsListHtml}
        ${notesHtml}
      </section>`;
    }

    // 2. Executive Summary Section
    let summaryHtml = '';
    if (config.includeExecutiveSummary && payload.executiveSummaryTxt.length > 0) {
      summaryHtml = `
      <section class="card-section" aria-labelledby="sec-summary">
        <h2 id="sec-summary">${escapeHtml(t('dossier.doc_summary_heading'))}</h2>
        <pre class="summary-pre">${escapeHtml(payload.executiveSummaryTxt)}</pre>
      </section>`;
    }

    // 3. Static High-Contrast Vector SVG Chart Section
    let chartHtml = '';
    if (config.includeVisualChart) {
      const svgMarkup = this.svgBuilder.build({
        dailyBuckets: payload.subsetAnalysis.dailyBuckets,
        secondaryMetric: config.secondaryChartMetric,
        resolveText,
      });
      chartHtml = `
      <section class="card-section avoid-break" aria-labelledby="sec-chart">
        <h2 id="sec-chart">${escapeHtml(t('dossier.doc_chart_heading'))}</h2>
        <div class="svg-container">${svgMarkup}</div>
      </section>`;
    }

    // 4. Accessible Daily Metric Table Section
    let tableHtml = '';
    if (
      config.includeMetricTable &&
      payload.subsetAnalysis.dailyBuckets.length > 0
    ) {
      const rowsHtml = payload.subsetAnalysis.dailyBuckets
        .map((bucket) => {
          const fullDate = formatDateKeyPtBr(bucket.dateKey);
          if (!bucket.hasRecords) {
            return `<tr class="pause-row">
              <td>${escapeHtml(fullDate)}</td>
              <td colspan="4">${escapeHtml(t('dossier.doc_table_pause_row'))}</td>
            </tr>`;
          }
          return `<tr>
            <td>${escapeHtml(fullDate)}</td>
            <td>${bucket.recordsCount}</td>
            <td>${escapeHtml(formatDecimalOrDash(bucket.avgEnergia))} / 5</td>
            <td>${escapeHtml(formatDecimalOrDash(bucket.avgCargaSensorial))} / 5</td>
            <td>${escapeHtml(formatDecimalOrDash(bucket.avgMasking))} / 4</td>
          </tr>`;
        })
        .join('\n');

      tableHtml = `
      <section class="card-section" aria-labelledby="sec-table">
        <h2 id="sec-table">${escapeHtml(t('dossier.doc_table_heading'))}</h2>
        <div class="table-wrap">
          <table>
            <caption class="sr-only">${escapeHtml(t('dossier.doc_table_heading'))}</caption>
            <thead>
              <tr>
                <th scope="col">${escapeHtml(t('dossier.doc_table_col_date'))}</th>
                <th scope="col">${escapeHtml(t('dossier.doc_table_col_count'))}</th>
                <th scope="col">${escapeHtml(t('dossier.doc_table_col_energy'))}</th>
                <th scope="col">${escapeHtml(t('dossier.doc_table_col_sensory'))}</th>
                <th scope="col">${escapeHtml(t('dossier.doc_table_col_masking'))}</th>
              </tr>
            </thead>
            <tbody>
              ${rowsHtml}
            </tbody>
          </table>
        </div>
      </section>`;
    }

    // 5. Patterns & Helpful Library Strategies Section
    let patternsHtml = '';
    if (config.includePatternsAndLibrary) {
      const { subsetAnalysis } = payload;
      const lookupSig = (code: string) =>
        lookupCode(`checkin.signals.${code}`, FALLBACK_SIGNALS, code);
      const lookupCtx = (code: string) =>
        lookupCode(`checkin.contexts.${code}`, FALLBACK_CONTEXTS, code);

      const signalsStr =
        subsetAnalysis.topBodySignals.length > 0
          ? subsetAnalysis.topBodySignals
              .map((s) => `${lookupSig(s.code)} (${s.count}x)`)
              .join(', ')
          : t('dossier.doc_patterns_none');

      const contextsStr =
        subsetAnalysis.topHighLoadContexts.length > 0
          ? subsetAnalysis.topHighLoadContexts
              .map((c) => `${lookupCtx(c.code)} (${c.count}x)`)
              .join(', ')
          : t('dossier.doc_patterns_none');

      const helpfulCards = LIBRARY_CARDS_CATALOG.filter(
        (card) => libraryFeedback[card.id]?.rating === 'ajudou',
      ).map((card) => lookupCode(card.titleKey, FALLBACK_CARDS, card.id));

      const cooccurrenceHtml = subsetAnalysis.topCooccurrence
        ? `<div class="dl-row">
            <dt>${escapeHtml(t('dossier.doc_patterns_cooccurrence'))}</dt>
            <dd>${escapeHtml(
              `${lookupSig(subsetAnalysis.topCooccurrence.signalCode)} + ${lookupCtx(
                subsetAnalysis.topCooccurrence.contextCode,
              )} (${subsetAnalysis.topCooccurrence.count}x)`,
            )}</dd>
          </div>`
        : '';

      const wearAlertHtml = subsetAnalysis.hasCumulativeWearAlert
        ? `<p class="wear-alert">${escapeHtml(t('dossier.doc_patterns_wear_alert'))}</p>`
        : '';

      patternsHtml = `
      <section class="card-section" aria-labelledby="sec-patterns">
        <h2 id="sec-patterns">${escapeHtml(t('dossier.doc_patterns_heading'))}</h2>
        <dl class="patterns-dl">
          <div class="dl-row">
            <dt>${escapeHtml(t('dossier.doc_patterns_signals'))}</dt>
            <dd>${escapeHtml(signalsStr)}</dd>
          </div>
          <div class="dl-row">
            <dt>${escapeHtml(t('dossier.doc_patterns_contexts'))}</dt>
            <dd>${escapeHtml(contextsStr)}</dd>
          </div>
          ${cooccurrenceHtml}
          <div class="dl-row">
            <dt>${escapeHtml(t('dossier.doc_patterns_wear'))}</dt>
            <dd>${escapeHtml(
              t('dossier.doc_patterns_wear_value', {
                highMasking: subsetAnalysis.highMaskingCount,
                noRecoveryStreak: subsetAnalysis.maxNoRecoveryStreak,
              }),
            )}${wearAlertHtml}</dd>
          </div>
          <div class="dl-row">
            <dt>${escapeHtml(t('dossier.doc_patterns_helpful_cards'))}</dt>
            <dd>${escapeHtml(
              helpfulCards.length > 0
                ? helpfulCards.join(', ')
                : t('dossier.doc_patterns_none'),
            )}</dd>
          </div>
        </dl>
      </section>`;
    }

    // 6. Curated Episodes Section (Strict LGPD Opt-In + Strict Audio Data URL Validation)
    const episodesItemsHtml =
      payload.curatedEpisodes.length === 0
        ? `<p>${escapeHtml(t('dossier.doc_patterns_none'))}</p>`
        : payload.curatedEpisodes
            .map((episode) => {
              const { record } = episode;
              const recDate = new Date(record.timestamp);
              const fullDateTime = Number.isNaN(recDate.getTime())
                ? record.timestamp
                : formatLocalDateTimePtBr(recDate);
              const shortDateTime = Number.isNaN(recDate.getTime())
                ? record.timestamp
                : formatShortLocalDateTimePtBr(recDate);

              const modeLabel = lookupCode(
                `checkin.mode_${record.mode}_title`,
                FALLBACK_MODES,
                record.mode,
              );
              const stampLabel = lookupCode(
                `checkin.stamp_${record.seloPrecisao}`,
                FALLBACK_STAMPS,
                record.seloPrecisao,
              );

              const pills: string[] = [];
              if (record.energia !== undefined) {
                pills.push(
                  `<span class="metric-pill"><strong>${escapeHtml(
                    t('dossier.doc_episode_energy_label'),
                  )}:</strong> ${record.energia}/5</span>`,
                );
              }
              if (record.cargaSensorial !== undefined) {
                pills.push(
                  `<span class="metric-pill"><strong>${escapeHtml(
                    t('dossier.doc_episode_sensory_label'),
                  )}:</strong> ${record.cargaSensorial}/5</span>`,
                );
              }
              if (record.esforcoMasking !== undefined) {
                pills.push(
                  `<span class="metric-pill"><strong>${escapeHtml(
                    t('dossier.doc_episode_masking_label'),
                  )}:</strong> ${record.esforcoMasking}/4</span>`,
                );
              }
              if (record.estadoResposta !== undefined) {
                const respLabel = lookupCode(
                  `checkin.body_response_${record.estadoResposta}`,
                  FALLBACK_RESPONSES,
                  record.estadoResposta,
                );
                pills.push(
                  `<span class="metric-pill"><strong>${escapeHtml(
                    t('dossier.doc_episode_response_label'),
                  )}:</strong> ${escapeHtml(respLabel)}</span>`,
                );
              }
              if (record.recuperacao !== undefined) {
                const recLabel = lookupCode(
                  `checkin.recovery_${record.recuperacao}`,
                  FALLBACK_RECOVERIES,
                  record.recuperacao,
                );
                pills.push(
                  `<span class="metric-pill"><strong>${escapeHtml(
                    t('dossier.doc_episode_recovery_label'),
                  )}:</strong> ${escapeHtml(recLabel)}</span>`,
                );
              }

              const signalsBlock =
                record.sinaisCorporais.length > 0
                  ? `<p class="episode-tags"><strong>${escapeHtml(
                      t('dossier.doc_episode_signals_label'),
                    )}:</strong> ${escapeHtml(
                      record.sinaisCorporais
                        .map((c) => lookupCode(`checkin.signals.${c}`, FALLBACK_SIGNALS, c))
                        .join(', '),
                    )}</p>`
                  : '';

              const contextsBlock =
                record.contexto.length > 0
                  ? `<p class="episode-tags"><strong>${escapeHtml(
                      t('dossier.doc_episode_contexts_label'),
                    )}:</strong> ${escapeHtml(
                      record.contexto
                        .map((c) =>
                          lookupCode(`checkin.contexts.${c}`, FALLBACK_CONTEXTS, c),
                        )
                        .join(', '),
                    )}</p>`
                  : '';

              let textNoteHtml = '';
              if (episode.includeTextNote && record.notaTexto) {
                textNoteHtml = `<div class="note-box">
                  <p class="note-title">${escapeHtml(
                    t('dossier.doc_episode_text_note_label'),
                  )}</p>
                  <p class="pre-wrap">${escapeHtml(record.notaTexto.trim())}</p>
                </div>`;
              }

              let audioNoteHtml = '';
              if (episode.includeAudioNote && record.notaAudioUrl) {
                if (config.audioExportMode === 'metadata_only') {
                  audioNoteHtml = `<div class="audio-box">
                    <p class="note-title">${escapeHtml(
                      t('dossier.doc_episode_audio_note_label'),
                    )}</p>
                    <p>${escapeHtml(
                      t('dossier.doc_episode_audio_metadata_stamp', {
                        dateTime: shortDateTime,
                      }),
                    )}</p>
                  </div>`;
                } else {
                  const safeAudioUrl = sanitizeSafeAudioDataUrl(record.notaAudioUrl);
                  const audioMeta = safeAudioUrl
                    ? extractAudioExtensionAndMime(safeAudioUrl)
                    : null;

                  if (safeAudioUrl && audioMeta) {
                    const audioFilename = formatDossierAudioFilename(
                      record.timestamp,
                      audioMeta.extension,
                    );
                    const downloadLabel = t('dossier.doc_episode_audio_download_link', {
                      ext: `.${audioMeta.extension}`,
                    });

                    audioNoteHtml = `<div class="audio-box">
                      <p class="note-title">${escapeHtml(
                        t('dossier.doc_episode_audio_note_label'),
                      )}</p>
                      <audio class="no-print" controls preload="metadata" src="${escapeHtml(
                        safeAudioUrl,
                      )}"></audio>
                      <p class="audio-actions no-print">
                        <a class="audio-download-link" download="${escapeHtml(
                          audioFilename,
                        )}" href="${escapeHtml(safeAudioUrl)}">${escapeHtml(
                          downloadLabel,
                        )}</a>
                      </p>
                      <p class="print-only">${escapeHtml(
                        t('dossier.doc_episode_audio_metadata_stamp', {
                          dateTime: shortDateTime,
                        }),
                      )}</p>
                    </div>`;
                  }
                }
              }

              return `<article class="episode-card avoid-break">
                <div class="episode-header">
                  <h3>${escapeHtml(fullDateTime)}</h3>
                  <span class="episode-meta">${escapeHtml(
                    `${t('dossier.doc_episode_mode_label')}: ${modeLabel} • ${t(
                      'dossier.doc_episode_stamp_label',
                    )}: ${stampLabel}`,
                  )}</span>
                </div>
                ${
                  pills.length > 0
                    ? `<div class="metric-pills">${pills.join('')}</div>`
                    : ''
                }
                ${signalsBlock}
                ${contextsBlock}
                ${textNoteHtml}
                ${audioNoteHtml}
              </article>`;
            })
            .join('\n');

    const episodesHtml = `
      <section class="card-section" aria-labelledby="sec-episodes">
        <h2 id="sec-episodes">${escapeHtml(
          t('dossier.doc_episodes_heading', {
            count: payload.curatedEpisodes.length,
          }),
        )}</h2>
        <div class="episodes-stack">
          ${episodesItemsHtml}
        </div>
      </section>`;

    const holderMetaHtml = payload.holderDisplayName
      ? `<span> • <strong>${escapeHtml(
          t('dossier.doc_holder_label', { name: payload.holderDisplayName }),
        )}</strong></span>`
      : '';

    return `<!doctype html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${escapeHtml(docTitle)}</title>
  <style>
    :root {
      color-scheme: light;
    }
    * {
      box-sizing: border-box;
    }
    body {
      margin: 0;
      padding: 1.5rem 1rem 3rem;
      background: #F4F7F6;
      color: #1C2423;
      font-family: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
      font-size: 1rem;
      line-height: 1.6;
    }
    .skip-link {
      position: absolute;
      left: -9999px;
      top: 0.5rem;
      background: #1B5E5A;
      color: #FFFFFF;
      padding: 0.625rem 1rem;
      border-radius: 0.5rem;
      font-weight: 700;
      text-decoration: none;
      z-index: 100;
    }
    .skip-link:focus {
      left: 1rem;
    }
    button:focus-visible,
    a:focus-visible,
    audio:focus-visible {
      outline: 3px solid #1B5E5A;
      outline-offset: 2px;
    }
    .shell {
      max-width: 54rem;
      margin: 0 auto;
    }
    .doc-header {
      background: #FFFFFF;
      border: 2px solid #1B5E5A;
      border-radius: 0.75rem;
      padding: 1.25rem 1.5rem;
      margin-bottom: 1.25rem;
    }
    .header-top {
      display: flex;
      flex-wrap: wrap;
      align-items: flex-start;
      justify-content: space-between;
      gap: 1rem;
    }
    h1 {
      margin: 0;
      font-size: 1.45rem;
      line-height: 1.3;
      color: #134643;
    }
    h2 {
      margin: 0 0 0.875rem;
      font-size: 1.15rem;
      line-height: 1.35;
      color: #134643;
      border-bottom: 1px solid #D3DCDA;
      padding-bottom: 0.45rem;
    }
    h3 {
      margin: 0;
      font-size: 1rem;
      color: #1C2423;
    }
    .print-btn {
      min-height: 3rem;
      padding: 0.625rem 1.125rem;
      background: #1B5E5A;
      color: #FFFFFF;
      border: 2px solid #134643;
      border-radius: 0.5rem;
      font-size: 0.95rem;
      font-weight: 700;
      cursor: pointer;
    }
    .print-btn:hover {
      background: #134643;
    }
    .doc-meta {
      margin: 0.65rem 0 0;
      font-size: 0.925rem;
      color: #364543;
    }
    .scope-banner {
      margin-top: 0.875rem;
      padding: 0.75rem 1rem;
      background: #EDF4F3;
      border-left: 4px solid #1B5E5A;
      border-radius: 0.375rem;
      font-size: 0.925rem;
    }
    .scope-banner.curated {
      background: #FCF3EA;
      border-left-color: #B4651E;
    }
    .card-section {
      background: #FFFFFF;
      border: 1px solid #C8D4D2;
      border-radius: 0.75rem;
      padding: 1.25rem 1.5rem;
      margin-bottom: 1.25rem;
    }
    .topic-list {
      margin: 0 0 0.75rem;
      padding-left: 1.25rem;
    }
    .topic-list li {
      margin-bottom: 0.35rem;
      font-weight: 600;
    }
    .agenda-notes {
      background: #F7FAF9;
      border: 1px solid #D3DCDA;
      border-radius: 0.5rem;
      padding: 0.75rem 1rem;
    }
    .pre-wrap {
      margin: 0.35rem 0 0;
      white-space: pre-wrap;
      word-break: break-word;
    }
    .summary-pre {
      margin: 0;
      padding: 0.875rem 1rem;
      background: #F7FAF9;
      border: 1px solid #D3DCDA;
      border-radius: 0.5rem;
      font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
      font-size: 0.875rem;
      white-space: pre-wrap;
      word-break: break-word;
    }
    .svg-container svg {
      display: block;
      width: 100%;
      height: auto;
    }
    .table-wrap {
      overflow-x: auto;
    }
    table {
      width: 100%;
      border-collapse: collapse;
      font-size: 0.925rem;
    }
    th, td {
      text-align: left;
      padding: 0.55rem 0.65rem;
      border-bottom: 1px solid #D3DCDA;
    }
    th {
      background: #EDF4F3;
      color: #134643;
      font-weight: 700;
    }
    .pause-row td {
      color: #4D5E5C;
      font-style: italic;
      background: #FAFBFB;
    }
    .patterns-dl {
      margin: 0;
    }
    .dl-row {
      padding: 0.5rem 0;
      border-bottom: 1px solid #E6ECEB;
    }
    .dl-row:last-child {
      border-bottom: none;
    }
    dt {
      font-weight: 700;
      color: #134643;
    }
    dd {
      margin: 0.2rem 0 0;
    }
    .wear-alert {
      margin: 0.35rem 0 0;
      padding: 0.4rem 0.65rem;
      background: #FCF3EA;
      border-left: 3px solid #B4651E;
      font-weight: 600;
    }
    .episodes-stack {
      display: flex;
      flex-direction: column;
      gap: 0.875rem;
    }
    .episode-card {
      border: 1px solid #C8D4D2;
      border-radius: 0.625rem;
      padding: 1rem 1.125rem;
      background: #FCFDFD;
    }
    .episode-header {
      display: flex;
      flex-wrap: wrap;
      justify-content: space-between;
      align-items: baseline;
      gap: 0.5rem;
      margin-bottom: 0.6rem;
    }
    .episode-meta {
      font-size: 0.85rem;
      color: #455654;
    }
    .metric-pills {
      display: flex;
      flex-wrap: wrap;
      gap: 0.45rem;
      margin-bottom: 0.55rem;
    }
    .metric-pill {
      display: inline-block;
      padding: 0.2rem 0.55rem;
      background: #EDF4F3;
      border: 1px solid #B9CECB;
      border-radius: 999px;
      font-size: 0.85rem;
    }
    .episode-tags {
      margin: 0.35rem 0;
      font-size: 0.9rem;
    }
    .note-box, .audio-box {
      margin-top: 0.65rem;
      padding: 0.75rem 0.9rem;
      border-radius: 0.5rem;
      background: #F5F8F7;
      border-left: 4px solid #1B5E5A;
    }
    .audio-box {
      background: #FCF7F2;
      border-left-color: #B4651E;
    }
    .note-title {
      margin: 0 0 0.35rem;
      font-weight: 700;
      font-size: 0.875rem;
      color: #134643;
    }
    audio {
      display: block;
      width: 100%;
      max-width: 26rem;
      margin-top: 0.4rem;
    }
    .audio-actions {
      margin: 0.45rem 0 0;
    }
    .audio-download-link {
      display: inline-block;
      padding: 0.35rem 0.7rem;
      background: #FFFFFF;
      color: #134643;
      border: 1.5px solid #1B5E5A;
      border-radius: 0.375rem;
      font-size: 0.85rem;
      font-weight: 700;
      text-decoration: none;
    }
    .audio-download-link:hover {
      background: #EDF4F3;
    }
    .doc-footer {
      margin-top: 1.5rem;
      padding: 1rem 1.25rem;
      background: #FFFFFF;
      border: 1px solid #C8D4D2;
      border-radius: 0.625rem;
      font-size: 0.875rem;
      color: #364543;
    }
    .sr-only {
      position: absolute;
      width: 1px;
      height: 1px;
      padding: 0;
      margin: -1px;
      overflow: hidden;
      clip: rect(0, 0, 0, 0);
      white-space: nowrap;
      border: 0;
    }
    .print-only {
      display: none;
    }
    @media print {
      body {
        background: #FFFFFF;
        color: #000000;
        padding: 0;
      }
      .no-print {
        display: none !important;
      }
      .print-only {
        display: block;
      }
      .doc-header, .card-section, .episode-card, .doc-footer {
        border-color: #666666;
        box-shadow: none;
      }
      .avoid-break {
        break-inside: avoid;
        page-break-inside: avoid;
      }
    }
  </style>
</head>
<body>
  <a class="skip-link no-print" href="#conteudo-principal">${escapeHtml(
    t('a11y.skip_to_main'),
  )}</a>
  <div class="shell">
    <header class="doc-header">
      <div class="header-top">
        <h1>${escapeHtml(docTitle)}</h1>
        <button type="button" class="print-btn no-print" onclick="window.print()">${escapeHtml(
          printButtonText,
        )}</button>
      </div>
      <p class="doc-meta">
        <span>${escapeHtml(
          t('dossier.doc_generated_at', { dateTime: generatedAtText }),
        )}</span>${holderMetaHtml}
      </p>
      <div class="scope-banner${payload.isCuratedSubset ? ' curated' : ''}">
        <strong>${escapeHtml(t('dossier.doc_scope_heading'))}:</strong> ${escapeHtml(
          scopeText,
        )}
      </div>
    </header>

    <main id="conteudo-principal">
      ${agendaHtml}
      ${summaryHtml}
      ${chartHtml}
      ${tableHtml}
      ${patternsHtml}
      ${episodesHtml}
    </main>

    <footer class="doc-footer">
      <p style="margin:0;">${escapeHtml(t('dossier.regulatory_disclaimer'))}</p>
    </footer>
  </div>
</body>
</html>`;
  }
}

export const defaultDossierHtmlExporter = new DossierHtmlExporter();
