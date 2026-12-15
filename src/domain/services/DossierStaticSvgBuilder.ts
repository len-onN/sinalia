import type { DailyLongitudinalBucket } from './HistoryAnalyzer';

export interface DossierSvgLabels {
  ariaLabel?: string;
  energyLegend?: string;
  secondaryLegend?: string;
  gapLegend?: string;
  emptyMessage?: string;
}

export interface BuildDossierStaticSvgParams {
  dailyBuckets: readonly DailyLongitudinalBucket[];
  secondaryMetric?: 'sensory' | 'masking';
  labels?: DossierSvgLabels;
  resolveText?: (key: string, params?: Record<string, string | number>) => string;
}

const COLOR_BG = '#FFFFFF';
const COLOR_ENERGY = '#1B5E5A';
const COLOR_SECONDARY = '#B4651E';
const COLOR_SECONDARY_FILL = '#F6E7D8';
const COLOR_TEXT = '#1C2423';
const COLOR_GRID = '#D3DCDA';
const COLOR_GAP_MARKER = '#7B8A88';

function escapeXml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatNum(value: number): string {
  return (Math.round(value * 100) / 100).toString();
}

export class DossierStaticSvgBuilder {
  /**
   * Pure deterministic SVG generator (zero React/DOM, zero external CSS variables).
   * Guarantees real <path> breaks on days without records (hasRecords === false),
   * never dropping missing days to zero.
   */
  build(params: BuildDossierStaticSvgParams): string {
    const {
      dailyBuckets,
      secondaryMetric = 'sensory',
      labels,
      resolveText,
    } = params;

    const isMasking = secondaryMetric === 'masking';

    const defaultSecondaryLegend = isMasking
      ? 'Esforço social / masking (0–4, barras tracejadas)'
      : 'Carga sensorial (1–5, barras tracejadas)';

    const resolve = (
      key: string,
      fallback: string,
      vars?: Record<string, string | number>,
    ): string => {
      if (resolveText) {
        const out = resolveText(key, vars);
        if (out !== key) {
          return out;
        }
      }
      return fallback;
    };

    const energyLegend =
      labels?.energyLegend ??
      resolve('dossier.svg_legend_energy', 'Energia / Bateria (1–5, linha sólida)');

    const secondaryLegend =
      labels?.secondaryLegend ??
      resolve(
        isMasking ? 'dossier.svg_legend_masking' : 'dossier.svg_legend_sensory',
        defaultSecondaryLegend,
      );

    const gapLegend =
      labels?.gapLegend ??
      resolve('dossier.svg_legend_gap', 'Lacuna neutra (dia sem registro)');

    const ariaLabel =
      labels?.ariaLabel ??
      resolve(
        'dossier.svg_aria_label',
        `Gráfico longitudinal do dossiê mostrando energia percebida e ${secondaryLegend}, preservando lacunas neutras nos dias sem registro.`,
        { secondaryLabel: secondaryLegend },
      );

    const emptyMessage =
      labels?.emptyMessage ??
      resolve(
        'dossier.svg_empty_message',
        'Sem dados suficientes para exibir o gráfico neste recorte.',
      );

    const width = 680;
    const height = 260;

    if (dailyBuckets.length === 0) {
      return [
        `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" role="img" aria-label="${escapeXml(ariaLabel)}">`,
        `  <rect x="0" y="0" width="${width}" height="${height}" fill="${COLOR_BG}" stroke="${COLOR_GRID}" stroke-width="1" rx="8" />`,
        `  <text x="${width / 2}" y="${height / 2}" text-anchor="middle" fill="${COLOR_TEXT}" font-family="system-ui, -apple-system, Segoe UI, sans-serif" font-size="14">${escapeXml(emptyMessage)}</text>`,
        '</svg>',
      ].join('\n');
    }

    const plotLeft = 48;
    const plotRight = 644;
    const plotTop = 24;
    const plotBottom = 178;
    const plotWidth = plotRight - plotLeft;
    const plotHeight = plotBottom - plotTop;

    // Primary scale: Energia 1..5 mapped across plotTop..plotBottom (value 5 -> plotTop, value 1 -> plotBottom - 10% padding above baseline)
    // Using 0..5 axis grid so bars have a clear visual base at 0 while missing days NEVER render a bar or point at 0.
    const yForZeroToFive = (val: number): number => {
      const clamped = Math.max(0, Math.min(5, val));
      return plotBottom - (clamped / 5) * plotHeight;
    };

    // Secondary scale: Sensory 1..5 (on 0..5) or Masking 0..4 (mapped proportionally onto 0..4 max height)
    const secondaryMax = isMasking ? 4 : 5;
    const yForSecondary = (val: number): number => {
      const clamped = Math.max(0, Math.min(secondaryMax, val));
      return plotBottom - (clamped / secondaryMax) * plotHeight;
    };

    const count = dailyBuckets.length;
    const slotWidth = plotWidth / count;
    const barWidth = Math.max(6, Math.min(28, slotWidth * 0.48));
    const xCenterForIndex = (idx: number): number =>
      plotLeft + slotWidth * idx + slotWidth / 2;

    // Horizontal grid lines (1..5)
    const gridElements: string[] = [];
    for (let level = 0; level <= 5; level += 1) {
      const y = yForZeroToFive(level);
      gridElements.push(
        `  <line x1="${plotLeft}" y1="${formatNum(y)}" x2="${plotRight}" y2="${formatNum(y)}" stroke="${level === 0 ? COLOR_TEXT : COLOR_GRID}" stroke-width="${level === 0 ? '1.5' : '1'}" ${level > 0 ? 'stroke-dasharray="2 3"' : ''} />`,
      );
      if (level >= 1) {
        gridElements.push(
          `  <text x="${plotLeft - 10}" y="${formatNum(y + 4)}" text-anchor="end" fill="${COLOR_TEXT}" font-family="system-ui, -apple-system, Segoe UI, sans-serif" font-size="11" font-weight="600">${level}</text>`,
        );
      }
    }

    // Secondary bars, primary energy path with real M-breaks on gaps, energy circles, and X labels
    const barElements: string[] = [];
    const circleElements: string[] = [];
    const gapElements: string[] = [];
    const xAxisLabels: string[] = [];
    const pathCommands: string[] = [];

    let isContinuingEnergySegment = false;
    const labelStep = Math.max(1, Math.ceil(count / 14));

    for (let i = 0; i < count; i += 1) {
      const bucket = dailyBuckets[i];
      const cx = xCenterForIndex(i);

      if (i % labelStep === 0 || i === count - 1) {
        xAxisLabels.push(
          `  <text x="${formatNum(cx)}" y="${plotBottom + 18}" text-anchor="middle" fill="${COLOR_TEXT}" font-family="system-ui, -apple-system, Segoe UI, sans-serif" font-size="11">${escapeXml(bucket.shortLabel)}</text>`,
        );
      }

      if (!bucket.hasRecords) {
        // Neutral gap invariant: break the energy <path> and render a subtle neutral pause dash (never 0)
        isContinuingEnergySegment = false;
        gapElements.push(
          `  <line x1="${formatNum(cx - 5)}" y1="${formatNum(plotBottom - 4)}" x2="${formatNum(cx + 5)}" y2="${formatNum(plotBottom - 4)}" stroke="${COLOR_GAP_MARKER}" stroke-width="2" stroke-linecap="round" data-neutral-gap="${escapeXml(bucket.dateKey)}" />`,
        );
        continue;
      }

      // Secondary metric dashed bar
      const secValue = isMasking ? bucket.avgMasking : bucket.avgCargaSensorial;
      if (secValue !== null && secValue !== undefined) {
        const barTop = yForSecondary(secValue);
        const rawHeight = Math.max(4, plotBottom - barTop);
        const adjustedTop = plotBottom - rawHeight;
        const barX = cx - barWidth / 2;

        barElements.push(
          `  <rect x="${formatNum(barX)}" y="${formatNum(adjustedTop)}" width="${formatNum(barWidth)}" height="${formatNum(rawHeight)}" fill="${COLOR_SECONDARY_FILL}" stroke="${COLOR_SECONDARY}" stroke-width="1.75" stroke-dasharray="4 2" rx="2" />`,
        );
      }

      // Primary metric: Energia 1..5 solid path + high-contrast circle
      if (bucket.avgEnergia !== null && bucket.avgEnergia !== undefined) {
        const ey = yForZeroToFive(bucket.avgEnergia);
        const cmd = isContinuingEnergySegment ? 'L' : 'M';
        pathCommands.push(`${cmd} ${formatNum(cx)} ${formatNum(ey)}`);
        isContinuingEnergySegment = true;

        circleElements.push(
          `  <circle cx="${formatNum(cx)}" cy="${formatNum(ey)}" r="4.5" fill="${COLOR_ENERGY}" stroke="${COLOR_BG}" stroke-width="1.5" />`,
        );
      } else {
        isContinuingEnergySegment = false;
      }
    }

    const energyPathElement =
      pathCommands.length > 0
        ? `  <path d="${pathCommands.join(' ')}" fill="none" stroke="${COLOR_ENERGY}" stroke-width="2.75" stroke-linecap="round" stroke-linejoin="round" />`
        : '';

    // Embedded visual legend in footer (y: 218..250)
    const legendY1 = 224;
    const legendY2 = 244;
    const legendElements = [
      `  <line x1="${plotLeft}" y1="${legendY1 - 4}" x2="${plotLeft + 20}" y2="${legendY1 - 4}" stroke="${COLOR_ENERGY}" stroke-width="2.75" stroke-linecap="round" />`,
      `  <circle cx="${plotLeft + 10}" cy="${legendY1 - 4}" r="4" fill="${COLOR_ENERGY}" />`,
      `  <text x="${plotLeft + 28}" y="${legendY1}" fill="${COLOR_TEXT}" font-family="system-ui, -apple-system, Segoe UI, sans-serif" font-size="11.5" font-weight="600">${escapeXml(energyLegend)}</text>`,

      `  <rect x="${plotLeft + 280}" y="${legendY1 - 11}" width="16" height="12" fill="${COLOR_SECONDARY_FILL}" stroke="${COLOR_SECONDARY}" stroke-width="1.5" stroke-dasharray="3 2" rx="2" />`,
      `  <text x="${plotLeft + 304}" y="${legendY1}" fill="${COLOR_TEXT}" font-family="system-ui, -apple-system, Segoe UI, sans-serif" font-size="11.5" font-weight="600">${escapeXml(secondaryLegend)}</text>`,

      `  <line x1="${plotLeft + 3}" y1="${legendY2 - 4}" x2="${plotLeft + 15}" y2="${legendY2 - 4}" stroke="${COLOR_GAP_MARKER}" stroke-width="2" stroke-linecap="round" />`,
      `  <text x="${plotLeft + 28}" y="${legendY2}" fill="${COLOR_TEXT}" font-family="system-ui, -apple-system, Segoe UI, sans-serif" font-size="11">${escapeXml(gapLegend)}</text>`,
    ];

    return [
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" role="img" aria-label="${escapeXml(ariaLabel)}">`,
      `  <rect x="0" y="0" width="${width}" height="${height}" fill="${COLOR_BG}" />`,
      ...gridElements,
      ...barElements,
      ...gapElements,
      ...(energyPathElement ? [energyPathElement] : []),
      ...circleElements,
      ...xAxisLabels,
      ...legendElements,
      '</svg>',
    ].join('\n');
  }
}

export const defaultDossierStaticSvgBuilder = new DossierStaticSvgBuilder();

export function buildDossierStaticSvg(params: BuildDossierStaticSvgParams): string {
  return defaultDossierStaticSvgBuilder.build(params);
}
