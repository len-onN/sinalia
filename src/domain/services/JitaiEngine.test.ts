import { describe, expect, it } from 'vitest';
import type { CheckinRecord, LibraryFeedbackItem } from '../entities/AppState';
import { JitaiEngine } from './JitaiEngine';

function makeCheckin(overrides: Partial<CheckinRecord> = {}): CheckinRecord {
  return {
    id: overrides.id ?? 'chk-test',
    timestamp: overrides.timestamp ?? '2026-12-14T15:00:00.000Z',
    mode: overrides.mode ?? 'corpo_ambiente',
    sinaisCorporais: overrides.sinaisCorporais ?? [],
    contexto: overrides.contexto ?? [],
    seloPrecisao: overrides.seloPrecisao ?? 'tempo_real',
    ...overrides,
  };
}

describe('JitaiEngine', () => {
  const engine = new JitaiEngine();

  it('Class 1 + sink lock: hides card-2 when in transport or without private space', () => {
    const current = makeCheckin({
      energia: 4,
      cargaSensorial: 2,
      sinaisCorporais: ['coracao_acelerado', 'mandibula_tensa'],
      contexto: ['transporte'],
      estadoResposta: 'agitado',
    });

    const result = engine.evaluate({
      current,
      allCheckinsIncludingCurrent: [current],
      libraryFeedback: {},
      preferredStyle: 'tecnico',
    });

    expect(result.matchedClasses).toContain('hiperativacao_alerta');
    const recommendedIds = result.recommendations.map((r) => r.cardId);
    expect(recommendedIds).not.toContain('card-2');
    expect(recommendedIds).toEqual(['card-1', 'card-3']);
    expect(result.effectiveStyle).toBe('tecnico');
  });

  it('Class 2: forces direct style when cargaSensorial >= 4 and adds single-point adaptation on card-4', () => {
    const current = makeCheckin({
      energia: 4,
      cargaSensorial: 5,
      contexto: ['multidao', 'sem_espaco_privado'],
    });

    const result = engine.evaluate({
      current,
      allCheckinsIncludingCurrent: [current],
      libraryFeedback: {},
      preferredStyle: 'tecnico',
    });

    expect(result.matchedClasses).toContain('sobrecarga_sensorial');
    expect(result.forcedDirectStyle).toBe(true);
    expect(result.effectiveStyle).toBe('direto');

    // card-2 locked out due to sem_espaco_privado, leaving card-5 and card-4
    expect(result.recommendations.map((r) => r.cardId)).toEqual(['card-5', 'card-4']);
    const card4 = result.recommendations.find((r) => r.cardId === 'card-4');
    expect(card4?.adaptationNoteKey).toBe('checkin.jitai.adapt_card4_single_point');
  });

  it('Class 3: triggers exploratory alexithymia suggestions (card-7, card-4)', () => {
    const current = makeCheckin({
      energia: 3,
      cargaSensorial: 2,
      sinaisCorporais: ['nao_identifico'],
    });

    const result = engine.evaluate({
      current,
      allCheckinsIncludingCurrent: [current],
      libraryFeedback: {},
      preferredStyle: 'tatil',
    });

    expect(result.matchedClasses).toEqual(['neblina_alexitimia']);
    expect(result.exploratoryTone).toBe(true);
    expect(result.recommendations.map((r) => r.cardId)).toEqual(['card-7', 'card-4']);
  });

  it('Class 4: triggers rumination discharge (card-6, card-3) when energy >= 3 and blocks card-5', () => {
    const current = makeCheckin({
      energia: 4,
      cargaSensorial: 4, // triggers Class 2 (#5, #2, #4) as well
      sinaisCorporais: ['inquietacao_fisica'],
      contexto: ['em_casa'],
      rotuloOpcional: ['inquieto_repetitivo'],
    });

    const result = engine.evaluate({
      current,
      allCheckinsIncludingCurrent: [current],
      libraryFeedback: {},
      preferredStyle: 'direto',
    });

    expect(result.matchedClasses).toContain('inquietacao_ruminacao');
    const ids = result.recommendations.map((r) => r.cardId);
    expect(ids).not.toContain('card-5');
  });

  it('Class 5: critical battery hides motor-effort techniques (card-3, card-6) and forces direct style', () => {
    const current = makeCheckin({
      energia: 1,
      cargaSensorial: 2,
      sinaisCorporais: ['mandibula_tensa', 'inquietacao_fisica'], // Class 1 would want card-3
      estadoResposta: 'desligando',
    });

    const feedback: Record<string, LibraryFeedbackItem> = {
      'card-3': {
        rating: 'ajudou',
        helpfulCount: 3,
        contextsHelpful: ['trabalho'],
        savedInCrisis: true,
      },
    };

    const result = engine.evaluate({
      current,
      allCheckinsIncludingCurrent: [current],
      libraryFeedback: feedback,
      preferredStyle: 'tatil',
    });

    expect(result.matchedClasses).toContain('bateria_critica');
    expect(result.effectiveStyle).toBe('direto');
    const ids = result.recommendations.map((r) => r.cardId);
    expect(ids).not.toContain('card-3');
    expect(ids).not.toContain('card-6');
  });

  it('Class 6 & feedback ordering: detects 3 consecutive high-wear check-ins and prioritizes helpful cards', () => {
    const c1 = makeCheckin({
      id: 'c1',
      timestamp: '2026-12-14T19:00:00.000Z',
      esforcoMasking: 3,
      recuperacao: 'pouco',
    });
    const c2 = makeCheckin({
      id: 'c2',
      timestamp: '2026-12-13T19:00:00.000Z',
      esforcoMasking: 2,
      recuperacao: 'nao',
    });
    const c3 = makeCheckin({
      id: 'c3',
      timestamp: '2026-12-12T19:00:00.000Z',
      esforcoMasking: 4,
      recuperacao: 'nao',
    });

    const feedback: Record<string, LibraryFeedbackItem> = {
      'card-7': {
        rating: 'ajudou',
        helpfulCount: 1,
        contextsHelpful: ['em_casa'],
        savedInCrisis: false,
      },
    };

    const result = engine.evaluate({
      current: c1,
      allCheckinsIncludingCurrent: [c1, c2, c3],
      libraryFeedback: feedback,
      preferredStyle: 'direto',
    });

    expect(result.matchedClasses).toContain('desgaste_acumulado');
    expect(result.showCumulativeWearNote).toBe(true);
    // Class 6 candidates are ['#8', '#7'], but '#7' was rated 'ajudou' so it moves first
    expect(result.recommendations[0]).toMatchObject({
      cardId: 'card-7',
      markedHelpfulBefore: true,
    });
    expect(result.recommendations[1]).toMatchObject({
      cardId: 'card-8',
      markedHelpfulBefore: false,
    });
  });

  it('returns 0 recommendations calmly when check-in has no distress triggers', () => {
    const calm = makeCheckin({
      energia: 5,
      cargaSensorial: 1,
      contexto: ['em_casa'],
      estadoResposta: 'estavel',
      recuperacao: 'sim',
    });

    const result = engine.evaluate({
      current: calm,
      allCheckinsIncludingCurrent: [calm],
      libraryFeedback: {},
      preferredStyle: 'direto',
    });

    expect(result.matchedClasses).toEqual([]);
    expect(result.recommendations).toEqual([]);
  });
});
