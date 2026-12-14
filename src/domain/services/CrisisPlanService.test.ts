import { describe, expect, it } from 'vitest';
import {
  buildPublicCrisisUrl,
  buildWhatsAppSupportUrl,
  DEFAULT_STEP1_FALLBACK_CARD_IDS,
  formatPhoneDisplay,
  generateShortPublicToken,
  isPublicCrisisTokenValid,
  resolveStep1CardIds,
  sanitizePhoneForTel,
  sanitizePhoneForWhatsApp,
  spellPhoneDigitsInWords,
} from './CrisisPlanService';

const DIGIT_WORDS_PT: Record<string, string> = {
  '0': 'zero',
  '1': 'um',
  '2': 'dois',
  '3': 'três',
  '4': 'quatro',
  '5': 'cinco',
  '6': 'seis',
  '7': 'sete',
  '8': 'oito',
  '9': 'nove',
};

describe('CrisisPlanService', () => {
  it('aplica fallback seguro card-5 e card-4 quando step1CardIds está vazio ou inválido', () => {
    expect(resolveStep1CardIds([])).toEqual([...DEFAULT_STEP1_FALLBACK_CARD_IDS]);
    expect(resolveStep1CardIds(['inexistente'])).toEqual([
      ...DEFAULT_STEP1_FALLBACK_CARD_IDS,
    ]);
  });

  it('deduplica e limita step1CardIds a no máximo 3 cartas válidas', () => {
    expect(
      resolveStep1CardIds(['card-3', 'card-3', 'card-5', 'card-1', 'card-4']),
    ).toEqual(['card-3', 'card-5', 'card-1']);
  });

  it('gera tokens curtos de 6 caracteres sem ambiguidade visual e distintos do anterior', () => {
    const token = generateShortPublicToken('demo');
    expect(token).toHaveLength(6);
    expect(token).not.toBe('demo');
    expect(token).toMatch(/^[abcdefghjkmnpqrstuvwxyz23456789]{6}$/);

    const rotated = generateShortPublicToken(token);
    expect(rotated).not.toBe(token);
  });

  it('valida token público apenas quando tokenActive é true e coincide com publicToken', () => {
    expect(
      isPublicCrisisTokenValid({ publicToken: 'demo', tokenActive: true }, 'demo'),
    ).toBe(true);
    expect(
      isPublicCrisisTokenValid({ publicToken: 'demo', tokenActive: true }, undefined),
    ).toBe(true);
    expect(
      isPublicCrisisTokenValid({ publicToken: 'demo', tokenActive: false }, 'demo'),
    ).toBe(false);
    expect(
      isPublicCrisisTokenValid({ publicToken: 'k7m4p2', tokenActive: true }, 'demo'),
    ).toBe(false);
    expect(
      isPublicCrisisTokenValid({ publicToken: 'k7m4p2', tokenActive: true }, 'k7m4p2'),
    ).toBe(true);
  });

  it('formata e sanitiza números de telefone para tel:, WhatsApp e leitura por extenso', () => {
    expect(sanitizePhoneForTel('+55 (11) 99876-5432')).toBe('+5511998765432');
    expect(sanitizePhoneForWhatsApp('(11) 99876-5432')).toBe('5511998765432');
    expect(formatPhoneDisplay('+5511998765432')).toBe('+55 (11) 99876-5432');
    expect(formatPhoneDisplay('11998765432')).toBe('(11) 99876-5432');

    const waUrl = buildWhatsAppSupportUrl('+5511998765432', 'Preciso de apoio');
    expect(waUrl).toBe('https://wa.me/5511998765432?text=Preciso%20de%20apoio');

    const spelled = spellPhoneDigitsInWords('192', DIGIT_WORDS_PT, 'mais');
    expect(spelled).toBe('um, nove, dois');

    const spelledIntl = spellPhoneDigitsInWords('+5511', DIGIT_WORDS_PT, 'mais');
    expect(spelledIntl).toBe('mais, cinco, cinco, um, um');
  });

  it('constrói URL curta pública sem barras duplicadas', () => {
    expect(buildPublicCrisisUrl('https://sinalia.vercel.app/', 'demo')).toBe(
      'https://sinalia.vercel.app/crise/demo',
    );
  });
});
