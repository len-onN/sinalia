import type { CheckinRecord } from '../entities/AppState';

export type HistoryPeriod = '7d' | '14d' | 'all';

export interface DailyLongitudinalBucket {
  dateKey: string; // YYYY-MM-DD in local calendar time
  shortLabel: string; // DD/MM
  hasRecords: boolean;
  recordsCount: number;
  avgEnergia: number | null;
  avgCargaSensorial: number | null;
  avgMasking: number | null;
}

export interface FrequencyItem {
  code: string;
  count: number;
}

export interface SignalContextCooccurrence {
  signalCode: string;
  contextCode: string;
  count: number;
}

export interface HistoryAnalysisResult {
  period: HistoryPeriod;
  startDateKey: string;
  endDateKey: string;
  startDateFormatted: string; // DD/MM/YYYY
  endDateFormatted: string; // DD/MM/YYYY
  filteredRecords: CheckinRecord[]; // Sorted newest first
  dailyBuckets: DailyLongitudinalBucket[]; // Sorted oldest -> newest for longitudinal chart
  totalCheckins: number;
  totalDaysInPeriod: number;
  daysWithoutRecords: number;
  avgEnergia: number | null;
  avgAmbiente: number | null;
  topBodySignals: FrequencyItem[]; // Top 3 meaningful signals
  topHighLoadContexts: FrequencyItem[]; // Contexts when cargaSensorial >= 4
  topCooccurrence: SignalContextCooccurrence | null; // Requires count >= 2 to avoid false positives
  highMaskingCount: number; // esforcoMasking >= 3
  maxNoRecoveryStreak: number; // Max consecutive records with recuperacao === 'nao' (within 72h gap)
  hasCumulativeWearAlert: boolean; // 3+ consecutive records with esforcoMasking >= 3 or recuperacao === 'nao'
}

const NON_WARNING_SIGNALS: ReadonlySet<string> = new Set([
  'nao_identifico',
  'respiracao_calma',
]);

const MAX_CONSECUTIVE_GAP_MS = 72 * 60 * 60 * 1000;

export function toLocalDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function parseLocalDateKey(dateKey: string): Date {
  const [y, m, d] = dateKey.split('-').map(Number);
  return new Date(y, (m ?? 1) - 1, d ?? 1, 0, 0, 0, 0);
}

export function formatDateKeyPtBr(dateKey: string): string {
  const [y, m, d] = dateKey.split('-');
  return `${d}/${m}/${y}`;
}

export function formatShortDateKeyPtBr(dateKey: string): string {
  const [, m, d] = dateKey.split('-');
  return `${d}/${m}`;
}

function enumerateDateKeysInclusive(startKey: string, endKey: string): string[] {
  const start = parseLocalDateKey(startKey);
  const end = parseLocalDateKey(endKey);
  if (start.getTime() > end.getTime()) {
    return [startKey];
  }

  const keys: string[] = [];
  const cursor = new Date(start.getTime());
  // Cap at 3660 days (10 years) safety bound
  while (cursor.getTime() <= end.getTime() && keys.length < 3660) {
    keys.push(toLocalDateKey(cursor));
    cursor.setDate(cursor.getDate() + 1);
  }
  return keys;
}

function averageOrNull(values: number[]): number | null {
  if (values.length === 0) {
    return null;
  }
  const sum = values.reduce((acc, v) => acc + v, 0);
  return Math.round((sum / values.length) * 10) / 10;
}

export class HistoryAnalyzer {
  analyze(
    checkins: readonly CheckinRecord[],
    period: HistoryPeriod = '7d',
    referenceNow: Date = new Date(),
  ): HistoryAnalysisResult {
    const validCheckins = checkins.filter(
      (c) => !Number.isNaN(new Date(c.timestamp).getTime()),
    );

    const sortedDesc = [...validCheckins].sort(
      (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime(),
    );

    const todayLocal = new Date(
      referenceNow.getFullYear(),
      referenceNow.getMonth(),
      referenceNow.getDate(),
      0,
      0,
      0,
      0,
    );
    const todayKey = toLocalDateKey(todayLocal);

    let startDateKey = todayKey;
    let endDateKey = todayKey;

    if (period === '7d') {
      const start = new Date(todayLocal.getTime());
      start.setDate(start.getDate() - 6);
      startDateKey = toLocalDateKey(start);
      endDateKey = todayKey;
    } else if (period === '14d') {
      const start = new Date(todayLocal.getTime());
      start.setDate(start.getDate() - 13);
      startDateKey = toLocalDateKey(start);
      endDateKey = todayKey;
    } else if (sortedDesc.length > 0) {
      const recordKeys = sortedDesc.map((c) => toLocalDateKey(new Date(c.timestamp)));
      const minKey = recordKeys.reduce((min, k) => (k < min ? k : min), recordKeys[0]);
      const maxKey = recordKeys.reduce((max, k) => (k > max ? k : max), recordKeys[0]);
      startDateKey = minKey;
      endDateKey = maxKey > todayKey ? maxKey : todayKey;
    }

    const filteredRecords = sortedDesc.filter((record) => {
      const key = toLocalDateKey(new Date(record.timestamp));
      if (period === 'all') {
        return true;
      }
      return key >= startDateKey && key <= endDateKey;
    });

    const dateKeys =
      period === 'all' && filteredRecords.length === 0
        ? []
        : enumerateDateKeysInclusive(startDateKey, endDateKey);

    const recordsByDate = new Map<string, CheckinRecord[]>();
    for (const record of filteredRecords) {
      const key = toLocalDateKey(new Date(record.timestamp));
      const existing = recordsByDate.get(key);
      if (existing) {
        existing.push(record);
      } else {
        recordsByDate.set(key, [record]);
      }
    }

    const dailyBuckets: DailyLongitudinalBucket[] = dateKeys.map((dateKey) => {
      const dayRecords = recordsByDate.get(dateKey) ?? [];
      const energias = dayRecords
        .map((r) => r.energia)
        .filter((v): v is 1 | 2 | 3 | 4 | 5 => v !== undefined);
      const cargas = dayRecords
        .map((r) => r.cargaSensorial)
        .filter((v): v is 1 | 2 | 3 | 4 | 5 => v !== undefined);
      const maskings = dayRecords
        .map((r) => r.esforcoMasking)
        .filter((v): v is 0 | 1 | 2 | 3 | 4 => v !== undefined);

      return {
        dateKey,
        shortLabel: formatShortDateKeyPtBr(dateKey),
        hasRecords: dayRecords.length > 0,
        recordsCount: dayRecords.length,
        avgEnergia: averageOrNull(energias),
        avgCargaSensorial: averageOrNull(cargas),
        avgMasking: averageOrNull(maskings),
      };
    });

    const totalDaysInPeriod = dailyBuckets.length;
    const daysWithRecords = dailyBuckets.filter((b) => b.hasRecords).length;
    const daysWithoutRecords = Math.max(0, totalDaysInPeriod - daysWithRecords);

    const allEnergias = filteredRecords
      .map((r) => r.energia)
      .filter((v): v is 1 | 2 | 3 | 4 | 5 => v !== undefined);
    const allCargas = filteredRecords
      .map((r) => r.cargaSensorial)
      .filter((v): v is 1 | 2 | 3 | 4 | 5 => v !== undefined);

    // Body signal frequencies (excluding alexithymia meta-flag & calm neutral tag)
    const signalCounts = new Map<string, number>();
    const highLoadContextCounts = new Map<string, number>();
    const cooccurrenceCounts = new Map<string, { signalCode: string; contextCode: string; count: number }>();

    for (const record of filteredRecords) {
      const meaningfulSignals = record.sinaisCorporais.filter(
        (s) => !NON_WARNING_SIGNALS.has(s),
      );

      for (const signal of meaningfulSignals) {
        signalCounts.set(signal, (signalCounts.get(signal) ?? 0) + 1);
      }

      if (record.cargaSensorial !== undefined && record.cargaSensorial >= 4) {
        for (const ctx of record.contexto) {
          highLoadContextCounts.set(ctx, (highLoadContextCounts.get(ctx) ?? 0) + 1);
        }
      }

      for (const signal of meaningfulSignals) {
        for (const ctx of record.contexto) {
          const pairKey = `${signal}::${ctx}`;
          const prev = cooccurrenceCounts.get(pairKey);
          if (prev) {
            prev.count += 1;
          } else {
            cooccurrenceCounts.set(pairKey, {
              signalCode: signal,
              contextCode: ctx,
              count: 1,
            });
          }
        }
      }
    }

    const topBodySignals: FrequencyItem[] = [...signalCounts.entries()]
      .map(([code, count]) => ({ code, count }))
      .sort((a, b) => b.count - a.count || a.code.localeCompare(b.code))
      .slice(0, 3);

    const topHighLoadContexts: FrequencyItem[] = [...highLoadContextCounts.entries()]
      .map(([code, count]) => ({ code, count }))
      .sort((a, b) => b.count - a.count || a.code.localeCompare(b.code))
      .slice(0, 3);

    const sortedPairs = [...cooccurrenceCounts.values()].sort(
      (a, b) =>
        b.count - a.count ||
        a.signalCode.localeCompare(b.signalCode) ||
        a.contextCode.localeCompare(b.contextCode),
    );

    const topCooccurrence =
      sortedPairs.length > 0 && sortedPairs[0].count >= 2 ? sortedPairs[0] : null;

    const highMaskingCount = filteredRecords.filter(
      (r) => r.esforcoMasking !== undefined && r.esforcoMasking >= 3,
    ).length;

    // Chronological ascending evaluation for max streaks without false positives across > 72h pauses
    const chronologicalAsc = [...filteredRecords].reverse();
    let currentNoRecoveryStreak = 0;
    let maxNoRecoveryStreak = 0;
    let currentWearStreak = 0;
    let maxWearStreak = 0;

    for (let i = 0; i < chronologicalAsc.length; i += 1) {
      const rec = chronologicalAsc[i];
      const gapTooLarge =
        i > 0 &&
        new Date(rec.timestamp).getTime() -
          new Date(chronologicalAsc[i - 1].timestamp).getTime() >
          MAX_CONSECUTIVE_GAP_MS;

      if (gapTooLarge) {
        currentNoRecoveryStreak = 0;
        currentWearStreak = 0;
      }

      if (rec.recuperacao === 'nao') {
        currentNoRecoveryStreak += 1;
        if (currentNoRecoveryStreak > maxNoRecoveryStreak) {
          maxNoRecoveryStreak = currentNoRecoveryStreak;
        }
      } else {
        currentNoRecoveryStreak = 0;
      }

      const isHighWear =
        (rec.esforcoMasking !== undefined && rec.esforcoMasking >= 3) ||
        rec.recuperacao === 'nao';

      if (isHighWear) {
        currentWearStreak += 1;
        if (currentWearStreak > maxWearStreak) {
          maxWearStreak = currentWearStreak;
        }
      } else {
        currentWearStreak = 0;
      }
    }

    return {
      period,
      startDateKey,
      endDateKey,
      startDateFormatted: formatDateKeyPtBr(startDateKey),
      endDateFormatted: formatDateKeyPtBr(endDateKey),
      filteredRecords,
      dailyBuckets,
      totalCheckins: filteredRecords.length,
      totalDaysInPeriod,
      daysWithoutRecords,
      avgEnergia: averageOrNull(allEnergias),
      avgAmbiente: averageOrNull(allCargas),
      topBodySignals,
      topHighLoadContexts,
      topCooccurrence,
      highMaskingCount,
      maxNoRecoveryStreak,
      hasCumulativeWearAlert: maxWearStreak >= 3,
    };
  }
}

export const defaultHistoryAnalyzer = new HistoryAnalyzer();
