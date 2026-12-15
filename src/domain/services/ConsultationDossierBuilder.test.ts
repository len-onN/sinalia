import { describe, expect, it } from 'vitest';
import { defaultLexiconResolver } from '../../infrastructure/i18n/LexiconResolver';
import { createAlexDemoSeed } from '../data/alexDemoSeed';
import type { CheckinRecord } from '../entities/AppState';
import {
  CONSULTATION_TOPIC_CHIP_IDS,
  createDefaultConsultationDossierConfig,
} from '../entities/ConsultationDossier';
import { ConsultationDossierBuilder } from './ConsultationDossierBuilder';
import { DossierStaticSvgBuilder } from './DossierStaticSvgBuilder';

describe('Épico 5A — ConsultationDossierBuilder, DossierStaticSvgBuilder & Chaves i18n', () => {
  const builder = new ConsultationDossierBuilder();
  const svgBuilder = new DossierStaticSvgBuilder();

  const sampleCheckins: CheckinRecord[] = [
    {
      id: 'chk-dec14',
      timestamp: new Date(2026, 11, 14, 18, 30, 0).toISOString(),
      mode: 'energia_masking',
      energia: 2,
      cargaSensorial: 5,
      esforcoMasking: 4,
      estadoResposta: 'desligando',
      recuperacao: 'nao',
      sinaisCorporais: ['mandibula_tensa', 'cabeca_cheia'],
      contexto: ['trabalho_estudo', 'ruido_continuo'],
      notaTexto: 'Segredo privado dia 14: reunião longa sem pausa causou bloqueio.',
      notaAudioUrl: 'data:audio/webm;codecs=opus;base64,GkXfo59ChoEBQveBAULygQRC',
      seloPrecisao: 'tempo_real',
    },
    {
      id: 'chk-dec12',
      timestamp: new Date(2026, 11, 12, 14, 15, 0).toISOString(),
      mode: 'corpo_ambiente',
      energia: 4,
      cargaSensorial: 2,
      esforcoMasking: 1,
      estadoResposta: 'estavel',
      recuperacao: 'sim',
      sinaisCorporais: ['respiracao_calma'],
      contexto: ['em_casa'],
      notaTexto: 'Nota privada dia 12 que NÃO deve vazar sem opt-in.',
      seloPrecisao: 'tempo_real',
    },
    {
      id: 'chk-dec09',
      timestamp: new Date(2026, 11, 9, 19, 0, 0).toISOString(),
      mode: 'energia_masking',
      energia: 1,
      cargaSensorial: 4,
      esforcoMasking: 3,
      recuperacao: 'nao',
      sinaisCorporais: ['mandibula_tensa', 'coracao_acelerado'],
      contexto: ['transporte', 'multidao'],
      notaAudioUrl: 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10',
      seloPrecisao: 'memoria',
    },
    {
      id: 'chk-nov25',
      timestamp: new Date(2026, 10, 25, 10, 0, 0).toISOString(),
      mode: 'relampago',
      energia: 3,
      cargaSensorial: 3,
      sinaisCorporais: ['cansaco_fisico'],
      contexto: ['trabalho_estudo'],
      seloPrecisao: 'estimativa',
    },
  ];

  it('filtra candidatos por período base e por intervalo customizado (invertendo datas se start > end)', () => {
    const refNow = new Date(2026, 11, 14, 20, 0, 0);

    const in7d = builder.filterWindowCandidates(
      sampleCheckins,
      '7d',
      undefined,
      undefined,
      refNow,
    );
    expect(in7d.map((r) => r.id)).toEqual(['chk-dec14', 'chk-dec12', 'chk-dec09']);

    // Custom dates reversed (start > end) must auto-swap and include closed interval [2026-12-09, 2026-12-12]
    const customInverted = builder.filterWindowCandidates(
      sampleCheckins,
      '7d',
      '2026-12-12',
      '2026-12-09',
      refNow,
    );
    expect(customInverted.map((r) => r.id)).toEqual(['chk-dec12', 'chk-dec09']);

    // Invalid custom date falls back safely to basePeriod
    const invalidCustom = builder.filterWindowCandidates(
      sampleCheckins,
      'all',
      '2026-02-31',
      '2026-12-14',
      refNow,
    );
    expect(invalidCustom).toHaveLength(4);

    const grouped = builder.groupCandidatesByDay(in7d);
    expect(grouped).toHaveLength(3);
    expect(grouped[0].dateKey).toBe('2026-12-14');
    expect(grouped[0].hasHighDemand).toBe(true);
    expect(grouped[0].textNotesCount).toBe(1);
    expect(grouped[0].audioNotesCount).toBe(1);
    expect(grouped[1].dateKey).toBe('2026-12-12');
    expect(grouped[1].hasHighDemand).toBe(false);
  });

  it('aplica presets rápidos sem JAMAIS preencher selectedTextNoteIds ou selectedAudioNoteIds (Opt-In LGPD)', () => {
    const refNow = new Date(2026, 11, 14, 20, 0, 0);
    const candidates = builder.filterWindowCandidates(
      sampleCheckins,
      '7d',
      undefined,
      undefined,
      refNow,
    );

    expect(builder.applyQuickPreset(candidates, 'all_in_window')).toEqual([
      'chk-dec14',
      'chk-dec12',
      'chk-dec09',
    ]);
    expect(builder.applyQuickPreset(candidates, 'high_demand_days')).toEqual([
      'chk-dec14',
      'chk-dec09',
    ]);
    expect(builder.applyQuickPreset(candidates, 'with_diary_or_audio')).toEqual([
      'chk-dec14',
      'chk-dec12',
      'chk-dec09',
    ]);

    const initialConfig = createDefaultConsultationDossierConfig([], '7d');
    expect(initialConfig.selectedTextNoteIds).toEqual([]);
    expect(initialConfig.selectedAudioNoteIds).toEqual([]);

    const afterPreset = builder.applyPresetToConfig(
      initialConfig,
      candidates,
      'with_diary_or_audio',
    );
    expect(afterPreset.selectedCheckinIds).toHaveLength(3);
    expect(afterPreset.selectedTextNoteIds).toEqual([]);
    expect(afterPreset.selectedAudioNoteIds).toEqual([]);

    // Payload with default Opt-In [] must exclude ALL diary notes and ALL audio mentions
    const payload = builder.buildPayload({
      allCheckins: sampleCheckins,
      config: afterPreset,
      libraryFeedback: {},
      holderDisplayName: 'Alex',
      resolveText: (k, vars) => defaultLexiconResolver.resolve(k, undefined, vars),
      referenceNow: refNow,
    });

    expect(payload.includedTextNotesCount).toBe(0);
    expect(payload.includedAudioNotesCount).toBe(0);
    expect(payload.curatedEpisodes.every((e) => !e.includeTextNote)).toBe(true);
    expect(payload.curatedEpisodes.every((e) => !e.includeAudioNote)).toBe(true);
    expect(payload.detailedPlainText).not.toContain('Segredo privado dia 14');
    expect(payload.detailedPlainText).not.toContain('Nota privada dia 12');
    expect(payload.detailedPlainText).not.toContain('[Áudio anexado no Dossiê Digital');
    expect(payload.isCuratedSubset).toBe(false);
    expect(payload.detailedPlainText).toContain('Recorte integral do período:');
  });

  it('inclui apenas notas e áudios explicitamente autorizados e declara transparência de recorte curado com lacunas neutras', () => {
    const refNow = new Date(2026, 11, 14, 20, 0, 0);
    const config = {
      ...createDefaultConsultationDossierConfig(['chk-dec14', 'chk-dec09'], '7d'),
      selectedTextNoteIds: ['chk-dec14'], // Only dec14 text authorized; dec12 not even selected
      selectedAudioNoteIds: ['chk-dec09'], // Only dec09 demo WAV audio authorized; dec14 audio NOT authorized
      selectedTopicChips: ['masking_exhaustion', 'work_study_accommodations'] as const,
      customAgendaNotes: 'Discutir pausas sensoriais após reuniões.',
    };

    const payload = builder.buildPayload({
      allCheckins: sampleCheckins,
      config: {
        ...config,
        selectedTopicChips: [...config.selectedTopicChips],
      },
      libraryFeedback: {
        'card-5': {
          rating: 'ajudou',
          helpfulCount: 3,
          contextsHelpful: ['trabalho'],
          savedInCrisis: true,
        },
      },
      holderDisplayName: 'Alex',
      resolveText: (k, vars) => defaultLexiconResolver.resolve(k, undefined, vars),
      referenceNow: refNow,
    });

    expect(payload.isCuratedSubset).toBe(true);
    expect(payload.candidateRecordsCount).toBe(3);
    expect(payload.selectedRecordsCount).toBe(2);
    expect(payload.selectedDaysCount).toBe(2);
    expect(payload.includedTextNotesCount).toBe(1);
    expect(payload.includedAudioNotesCount).toBe(1);

    // Verify neutral gaps between 2026-12-09 and 2026-12-14 (10, 11, 12, 13 are empty neutral gaps)
    const buckets = payload.subsetAnalysis.dailyBuckets;
    expect(buckets[0].dateKey).toBe('2026-12-09');
    expect(buckets[buckets.length - 1].dateKey).toBe('2026-12-14');
    const emptyBuckets = buckets.filter((b) => !b.hasRecords);
    expect(emptyBuckets).toHaveLength(4);
    for (const empty of emptyBuckets) {
      expect(empty.avgEnergia).toBeNull();
      expect(empty.avgCargaSensorial).toBeNull();
      expect(empty.avgMasking).toBeNull();
    }

    // Verify Episode flags
    const ep14 = payload.curatedEpisodes.find((e) => e.record.id === 'chk-dec14')!;
    const ep09 = payload.curatedEpisodes.find((e) => e.record.id === 'chk-dec09')!;
    expect(ep14.includeTextNote).toBe(true);
    expect(ep14.includeAudioNote).toBe(false);
    expect(ep09.includeTextNote).toBe(false);
    expect(ep09.includeAudioNote).toBe(true);
    expect(ep09.isDemoAudio).toBe(true);

    // Verify detailedPlainText transparency, authorized content, and non-leakage
    expect(payload.detailedPlainText).toContain(
      'Recorte selecionado pelo titular: 2 de 3 registros',
    );
    expect(payload.detailedPlainText).toContain('Segredo privado dia 14');
    expect(payload.detailedPlainText).not.toContain('Nota privada dia 12');
    // Audio stamp only for 09/12 19:00, NOT for 14/12 18:30
    expect(payload.detailedPlainText).toContain(
      '[Áudio anexado no Dossiê Digital — gravado em 09/12 19:00]',
    );
    expect(payload.detailedPlainText).not.toContain('14/12 18:30]');
    expect(payload.detailedPlainText).toContain(
      'Discutir pausas sensoriais após reuniões.',
    );
    expect(payload.detailedPlainText).toContain('Pausa Curta de Redução Sensorial');
    expect(payload.detailedPlainText).toContain(
      'Não constitui laudo, prontuário médico ou avaliação diagnóstica.',
    );
  });

  it('gera SVG estático de alto contraste com quebra real do <path> nas lacunas neutras (jamais caindo a zero)', () => {
    const refNow = new Date(2026, 11, 14, 14, 0, 0);
    const alex = createAlexDemoSeed(refNow);
    const analysis = builder.buildPayload({
      allCheckins: alex.checkins,
      config: createDefaultConsultationDossierConfig(
        alex.checkins.map((c) => c.id),
        '7d',
      ),
      libraryFeedback: alex.libraryFeedback,
      referenceNow: refNow,
    }).subsetAnalysis;

    const svg = svgBuilder.build({
      dailyBuckets: analysis.dailyBuckets,
      secondaryMetric: 'sensory',
      resolveText: (k, vars) => defaultLexiconResolver.resolve(k, undefined, vars),
    });

    expect(svg).toContain('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 680 260"');
    expect(svg).toContain('fill="#FFFFFF"');
    expect(svg).toContain('stroke="#1B5E5A"');
    expect(svg).toContain('stroke="#B4651E"');
    expect(svg).toContain('data-neutral-gap=');

    // Extract the energy <path d="..."> and confirm there are 2 separate M segments due to the 1 empty day in Alex's 7d seed
    const pathMatch = /<path d="([^"]+)"/.exec(svg);
    expect(pathMatch).not.toBeNull();
    const dAttr = pathMatch![1];
    const moveCommands = dAttr.match(/\bM\s/g) ?? [];
    expect(moveCommands.length).toBe(2);

    // Baseline y=178 corresponds to value 0; no point in the energy path may drop to y=178
    expect(dAttr).not.toMatch(/\b178(?:\.0+)?\b/);
  });

  it('resolve 100% das chaves obrigatórias do namespace dossier.* em pt-BR.json', () => {
    const mandatoryKeys = [
      'dossier.mode_legend',
      'dossier.mode_quick_label',
      'dossier.mode_quick_desc',
      'dossier.mode_detailed_label',
      'dossier.mode_detailed_desc',
      'dossier.step1_title',
      'dossier.step2_title',
      'dossier.step3_title',
      'dossier.step4_title',
      'dossier.start_date_label',
      'dossier.end_date_label',
      'dossier.weekday.sun',
      'dossier.weekday.mon',
      'dossier.weekday.sat',
      'dossier.selection_status',
      'dossier.agenda_notes_label',
      'dossier.agenda_notes_placeholder',
      'dossier.privacy_optin_notice',
      'dossier.include_text_note_chip',
      'dossier.include_audio_note_chip',
      'dossier.audio_mode_legend',
      'dossier.audio_mode_embed',
      'dossier.audio_mode_metadata',
      'dossier.download_single_audio_cta',
      'dossier.no_diary_in_selection',
      'dossier.scope_full_window',
      'dossier.scope_curated_subset',
      'dossier.shared_device_download_warning',
      'dossier.regulatory_disclaimer',
      ...CONSULTATION_TOPIC_CHIP_IDS.map((id) => `dossier.topics.${id}`),
    ];

    for (const key of mandatoryKeys) {
      const resolved = defaultLexiconResolver.resolve(key);
      expect(resolved, `Chave ausente em pt-BR.json: ${key}`).not.toBe(key);
      expect(resolved.trim().length).toBeGreaterThan(0);
    }
  });
});
