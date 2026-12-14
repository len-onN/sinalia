import { describe, expect, it } from 'vitest';
import {
  LOCK_SCREEN_HEIGHT,
  LOCK_SCREEN_WIDTH,
  wrapTextByChars,
} from './LockScreenCanvasExporter';

describe('LockScreenCanvasExporter', () => {
  it('mantém dimensões verticais padrão 1080x1920 para tela de bloqueio', () => {
    expect(LOCK_SCREEN_WIDTH).toBe(1080);
    expect(LOCK_SCREEN_HEIGHT).toBe(1920);
  });

  it('quebra linhas longas preservando palavras e trunca com reticências ao exceder maxLines', () => {
    expect(wrapTextByChars('   ', 30)).toEqual([]);

    const lines = wrapTextByChars(
      'Fale devagar, em tom baixo e com frases curtas para facilitar a leitura.',
      28,
      4,
    );
    expect(lines.length).toBeLessThanOrEqual(4);
    for (const line of lines) {
      expect(line.length).toBeLessThanOrEqual(29);
    }

    const truncated = wrapTextByChars(
      'Um texto muito extenso que ultrapassa duas linhas curtas no cartão vertical da tela de bloqueio.',
      24,
      2,
    );
    expect(truncated).toHaveLength(2);
    expect(truncated[1].endsWith('…')).toBe(true);
  });
});
