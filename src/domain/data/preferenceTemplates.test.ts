import { describe, expect, it } from 'vitest';
import ptBR from '../../infrastructure/i18n/pt-BR.json';
import { PREFERENCE_CARD_TEMPLATES } from './preferenceTemplates';

const dictionary = ptBR as Record<string, string>;

describe('PREFERENCE_CARD_TEMPLATES', () => {
  it('contém exatamente os 7 modelos sugeridos com IDs únicos', () => {
    expect(PREFERENCE_CARD_TEMPLATES).toHaveLength(7);
    const ids = new Set(PREFERENCE_CARD_TEMPLATES.map((tpl) => tpl.id));
    expect(ids.size).toBe(7);
  });

  it('tem todas as chaves i18n presentes e não vazias em pt-BR.json', () => {
    for (const tpl of PREFERENCE_CARD_TEMPLATES) {
      expect(tpl.defaultMencionarAutismo).toBe(false);
      expect(dictionary[tpl.titleKey]?.trim().length).toBeGreaterThan(0);
      expect(dictionary[tpl.summaryKey]?.trim().length).toBeGreaterThan(0);
      expect(dictionary[tpl.baseTextKey]?.trim().length).toBeGreaterThan(0);
      expect(tpl.helpsKeys.length).toBeGreaterThanOrEqual(4);
      expect(tpl.avoidKeys.length).toBeGreaterThanOrEqual(3);

      for (const key of tpl.helpsKeys) {
        expect(dictionary[key]?.trim().length).toBeGreaterThan(0);
      }
      for (const key of tpl.avoidKeys) {
        expect(dictionary[key]?.trim().length).toBeGreaterThan(0);
      }
    }
  });
});
