import React, { useId } from 'react';
import type { DailyLongitudinalBucket } from '../../../domain/services/HistoryAnalyzer';
import { useTranslator } from '../../hooks/useText';

interface LongitudinalSvgChartProps {
  buckets: DailyLongitudinalBucket[];
  secondarySeries: 'sensory' | 'masking';
  ariaSummary: string;
}

/**
 * Accessible SVG longitudinal chart (WCAG 2.2 / W3C COGA):
 * - Series 1: Solid continuous line + circular markers for Battery/Energy (1..5),
 *   breaking cleanly across empty pause days (never dropping to 0 or red).
 * - Series 2: Dashed & hatched bars for Environmental Load (1..5) or Masking (0..4).
 * - Empty days: Neutral blank space with calm '—' tick (anti-punitive design).
 */
export const LongitudinalSvgChart: React.FC<LongitudinalSvgChartProps> = ({
  buckets,
  secondarySeries,
  ariaSummary,
}) => {
  const t = useTranslator();
  const patternId = useId().replace(/:/g, '');

  // Limit displayed buckets to most recent 21 days if 'all' spans many weeks, keeping SVG crisp
  const displayBuckets =
    buckets.length > 21 ? buckets.slice(buckets.length - 21) : buckets;

  const count = Math.max(1, displayBuckets.length);
  const slotWidth = count <= 8 ? 72 : count <= 14 ? 48 : 36;
  const paddingLeft = 42;
  const paddingRight = 20;
  const paddingTop = 24;
  const paddingBottom = 46;
  const plotHeight = 180;
  const plotWidth = count * slotWidth;
  const svgWidth = paddingLeft + plotWidth + paddingRight;
  const svgHeight = paddingTop + plotHeight + paddingBottom;

  // Map 0..5 to vertical Y coordinate (top = 5, bottom = 0 baseline)
  const yForValue = (val: number): number => {
    const clamped = Math.max(0, Math.min(5, val));
    return paddingTop + plotHeight - (clamped / 5) * plotHeight;
  };

  const xCenterForIndex = (idx: number): number =>
    paddingLeft + idx * slotWidth + slotWidth / 2;

  // Build broken SVG path segments for Energy so empty days leave a neutral gap
  const energySegments: string[] = [];
  let activeSegment: string[] = [];

  displayBuckets.forEach((bucket, idx) => {
    if (bucket.hasRecords && bucket.avgEnergia !== null) {
      const x = xCenterForIndex(idx).toFixed(1);
      const y = yForValue(bucket.avgEnergia).toFixed(1);
      if (activeSegment.length === 0) {
        activeSegment.push(`M ${x} ${y}`);
      } else {
        activeSegment.push(`L ${x} ${y}`);
      }
    } else if (activeSegment.length > 0) {
      energySegments.push(activeSegment.join(' '));
      activeSegment = [];
    }
  });
  if (activeSegment.length > 0) {
    energySegments.push(activeSegment.join(' '));
  }

  const showEveryNthLabel = count > 14 ? 2 : 1;

  return (
    <div className="space-y-4">
      <div className="w-full overflow-x-auto pb-2">
        <svg
          role="img"
          aria-label={ariaSummary}
          viewBox={`0 0 ${svgWidth} ${svgHeight}`}
          className="w-full min-w-[280px] h-auto select-none"
        >
          <defs>
            <pattern
              id={`hatch-${patternId}`}
              width="6"
              height="6"
              patternTransform="rotate(45 0 0)"
              patternUnits="userSpaceOnUse"
            >
              <line
                x1="0"
                y1="0"
                x2="0"
                y2="6"
                stroke="var(--color-accent)"
                strokeWidth="1.5"
                strokeOpacity="0.45"
              />
            </pattern>
          </defs>

          {/* Horizontal Y gridlines (1 to 5) */}
          {[1, 2, 3, 4, 5].map((tick) => {
            const y = yForValue(tick);
            return (
              <g key={tick}>
                <line
                  x1={paddingLeft}
                  y1={y}
                  x2={paddingLeft + plotWidth}
                  y2={y}
                  stroke="var(--color-border)"
                  strokeWidth="1"
                  strokeDasharray="3 3"
                />
                <text
                  x={paddingLeft - 10}
                  y={y + 4}
                  textAnchor="end"
                  fill="var(--color-text-muted)"
                  fontSize="12"
                  fontWeight="600"
                >
                  {tick}
                </text>
              </g>
            );
          })}

          {/* Baseline (0) */}
          <line
            x1={paddingLeft}
            y1={yForValue(0)}
            x2={paddingLeft + plotWidth}
            y2={yForValue(0)}
            stroke="var(--color-border-strong)"
            strokeWidth="1.5"
          />

          {/* Series 2: Dashed + hatched bars (Sensory Load 1..5 or Masking 0..4) */}
          {displayBuckets.map((bucket, idx) => {
            const centerX = xCenterForIndex(idx);
            const rawBarVal =
              secondarySeries === 'sensory'
                ? bucket.avgCargaSensorial
                : bucket.avgMasking;
            const barWidth = Math.min(28, slotWidth * 0.52);

            const showDateLabel =
              idx % showEveryNthLabel === 0 || idx === displayBuckets.length - 1;

            return (
              <g key={bucket.dateKey}>
                {bucket.hasRecords && rawBarVal !== null && rawBarVal > 0 && (
                  <rect
                    x={centerX - barWidth / 2}
                    y={yForValue(rawBarVal)}
                    width={barWidth}
                    height={Math.max(2, yForValue(0) - yForValue(rawBarVal))}
                    rx="4"
                    fill={`url(#hatch-${patternId})`}
                    stroke="var(--color-accent)"
                    strokeWidth="1.75"
                    strokeDasharray="4 3"
                  />
                )}

                {/* X-axis label + neutral empty day indicator */}
                {showDateLabel && (
                  <text
                    x={centerX}
                    y={paddingTop + plotHeight + 18}
                    textAnchor="middle"
                    fill="var(--color-text)"
                    fontSize="11"
                    fontWeight={bucket.hasRecords ? '600' : '400'}
                  >
                    {bucket.shortLabel}
                  </text>
                )}

                {!bucket.hasRecords && (
                  <text
                    x={centerX}
                    y={paddingTop + plotHeight + 34}
                    textAnchor="middle"
                    fill="var(--color-text-muted)"
                    fontSize="10"
                  >
                    —
                  </text>
                )}
              </g>
            );
          })}

          {/* Series 1: Continuous line segments for Battery/Energy (1..5) */}
          {energySegments.map((d, idx) => (
            <path
              key={idx}
              d={d}
              fill="none"
              stroke="var(--color-primary)"
              strokeWidth="3"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          ))}

          {/* Series 1: Circular markers on recorded days */}
          {displayBuckets.map((bucket, idx) => {
            if (!bucket.hasRecords || bucket.avgEnergia === null) {
              return null;
            }
            const cx = xCenterForIndex(idx);
            const cy = yForValue(bucket.avgEnergia);
            return (
              <g key={`pt-${bucket.dateKey}`}>
                <circle
                  cx={cx}
                  cy={cy}
                  r="6"
                  fill="var(--color-surface)"
                  stroke="var(--color-primary)"
                  strokeWidth="3"
                />
                <circle cx={cx} cy={cy} r="2.2" fill="var(--color-primary)" />
              </g>
            );
          })}
        </svg>
      </div>

      {/* Non-color-only visual legend */}
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs sm:text-sm text-text-muted pt-1 border-t border-border">
        <span className="inline-flex items-center gap-2">
          <span
            aria-hidden="true"
            className="inline-block w-4 h-4 rounded-full border-2 border-primary bg-surface"
          />
          <span>{t('history.chart_legend_energy')}</span>
        </span>

        <span className="inline-flex items-center gap-2">
          <span
            aria-hidden="true"
            className="inline-block w-4 h-4 rounded border-2 border-dashed border-accent bg-surface-muted"
          />
          <span>
            {secondarySeries === 'sensory'
              ? t('history.chart_legend_sensory')
              : t('history.chart_legend_masking')}
          </span>
        </span>

        <span className="inline-flex items-center gap-1.5">
          <span aria-hidden="true" className="font-bold text-text">
            —
          </span>
          <span>{t('history.chart_legend_gap')}</span>
        </span>
      </div>
    </div>
  );
};
