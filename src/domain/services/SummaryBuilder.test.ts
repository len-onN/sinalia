import { describe, expect, it } from 'vitest';
import { createAlexDemoSeed } from '../data/alexDemoSeed';
import { HistoryAnalyzer } from './HistoryAnalyzer';
import { SummaryBuilder } from './SummaryBuilder';

describe('SummaryBuilder', () => {
  const analyzer = new HistoryAnalyzer();
  const builder = new SummaryBuilder();

  it('builds the exact 8-line clinical consultation summary structure for Alex', () => {
    const refNow = new Date(2026, 11, 14, 14, 0, 0);
    const seed = createAlexDemoSeed(refNow);
    const analysis = analyzer.analyze(seed.checkins, '7d', refNow);

    const summary = builder.build({
      analysis,
      libraryFeedback: seed.libraryFeedback,
    });

    const lines = summary.split('\n');
    expect(lines).toHaveLength(8);
    expect(lines[0]).toBe(
      'RESUMO DE AUTOPERCEPÇÃO — PERÍODO: 08/12/2026 a 14/12/2026',
    );
    expect(lines[1]).toBe(
      'Registros realizados: 6 check-ins (1 dia(s) sem registro — pausa normal)',
    );
    expect(lines[2]).toBe(
      'Média de bateria percebida: 2,7 / 5 | Média de carga ambiental: 3,5 / 5',
    );
    expect(lines[3]).toContain(
      'Sinais corporais mais frequentes: Mandíbula ou ombros tensos (4x), Cabeça "cheia" ou nebulosa (3x)',
    );
    expect(lines[4]).toContain('Contextos mais associados a carga alta (>= 4):');
    expect(lines[5]).toBe(
      'Esforço social (masking) alto/exaustivo: 3 registros | Dias sem descompressão: 3 seguidos',
    );
    expect(lines[6]).toBe(
      'Estratégias da biblioteca marcadas como "Ajudou": Força Suave na Parede ou nas Mãos (Alívio de Tensão), Pausa Curta de Redução Sensorial',
    );
    expect(lines[7]).toBe(
      'Nota: Relato pessoal de apoio à conversa clínica. Não constitui avaliação diagnóstica.',
    );
  });
});
