import { describe, expect, it } from 'vitest';
import { createAlexDemoSeed } from '../data/alexDemoSeed';
import type { CheckinRecord } from '../entities/AppState';
import { HistoryAnalyzer } from './HistoryAnalyzer';

describe('HistoryAnalyzer', () => {
  const analyzer = new HistoryAnalyzer();

  it('analyzes Alex demo seed over 7d preserving neutral gap day and detecting patterns accurately', () => {
    const refNow = new Date(2026, 11, 14, 14, 0, 0); // Local Dec 14, 2026
    const seed = createAlexDemoSeed(refNow);

    const result = analyzer.analyze(seed.checkins, '7d', refNow);

    expect(result.totalDaysInPeriod).toBe(7);
    expect(result.totalCheckins).toBe(6);
    expect(result.daysWithoutRecords).toBe(1);

    // Day now - 4 days must be a neutral empty bucket (null values, never 0)
    const emptyBuckets = result.dailyBuckets.filter((b) => !b.hasRecords);
    expect(emptyBuckets).toHaveLength(1);
    expect(emptyBuckets[0].avgEnergia).toBeNull();
    expect(emptyBuckets[0].avgCargaSensorial).toBeNull();

    // Top body signals: mandibula_tensa (4) and cabeca_cheia (3), excluding respiracao_calma
    expect(result.topBodySignals[0]).toEqual({ code: 'mandibula_tensa', count: 4 });
    expect(result.topBodySignals[1]).toEqual({ code: 'cabeca_cheia', count: 3 });

    // Co-occurrence requires count >= 2
    expect(result.topCooccurrence).not.toBeNull();
    expect(result.topCooccurrence?.count).toBe(4);
    expect(result.topCooccurrence?.signalCode).toBe('mandibula_tensa');

    // Cumulative wear metrics
    expect(result.highMaskingCount).toBe(3);
    expect(result.maxNoRecoveryStreak).toBe(3);
    expect(result.hasCumulativeWearAlert).toBe(true);
  });

  it('avoids false positives on single-occurrence pairs and widely spaced check-ins (>72h pause)', () => {
    const checkins: CheckinRecord[] = [
      {
        id: '1',
        timestamp: new Date(2026, 11, 14, 18, 0).toISOString(),
        mode: 'energia_masking',
        sinaisCorporais: ['coracao_acelerado', 'nao_identifico'],
        contexto: ['transporte'],
        esforcoMasking: 4,
        recuperacao: 'nao',
        seloPrecisao: 'tempo_real',
      },
      {
        id: '2',
        timestamp: new Date(2026, 11, 8, 18, 0).toISOString(), // 6 days earlier (>72h pause)
        mode: 'energia_masking',
        sinaisCorporais: ['aperto_peito'],
        contexto: ['multidao'],
        esforcoMasking: 4,
        recuperacao: 'nao',
        seloPrecisao: 'tempo_real',
      },
      {
        id: '3',
        timestamp: new Date(2026, 11, 2, 18, 0).toISOString(), // another 6 days earlier
        mode: 'energia_masking',
        sinaisCorporais: ['cansaco_fisico'],
        contexto: ['luz_forte'],
        esforcoMasking: 3,
        recuperacao: 'nao',
        seloPrecisao: 'tempo_real',
      },
    ];

    const result = analyzer.analyze(checkins, 'all', new Date(2026, 11, 14, 20, 0));

    // Each signal+context pair only happened once, so no recurring co-occurrence is claimed
    expect(result.topCooccurrence).toBeNull();
    // 'nao_identifico' is excluded from top warning body signals
    expect(result.topBodySignals.map((s) => s.code)).not.toContain('nao_identifico');
    // 6-day pauses reset consecutive streak -> maxNoRecoveryStreak is 1 and no cumulative wear alert
    expect(result.maxNoRecoveryStreak).toBe(1);
    expect(result.hasCumulativeWearAlert).toBe(false);
  });
});
