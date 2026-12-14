import { describe, expect, it } from 'vitest';
import { defaultLexiconResolver } from '../../infrastructure/i18n/LexiconResolver';
import { getLibraryCardById, LIBRARY_CARDS_CATALOG } from './libraryCardsCatalog';

describe('libraryCardsCatalog & Epic 2 i18n integrity', () => {
  it('defines all 8 cards with valid parallel state targets and safety metadata', () => {
    expect(LIBRARY_CARDS_CATALOG).toHaveLength(8);

    for (const card of LIBRARY_CARDS_CATALOG) {
      expect(card.parallelStates).toHaveLength(2);
      for (const link of card.parallelStates) {
        expect(getLibraryCardById(link.targetCardId)).toBeDefined();
      }
    }

    expect(getLibraryCardById('card-2')?.requiresSink).toBe(true);
    expect(getLibraryCardById('card-3')?.requiresMotorEffort).toBe(true);
    expect(getLibraryCardById('card-6')?.requiresMotorEffort).toBe(true);
  });

  it('resolves every single library card key in pt-BR.json without falling back to raw key', () => {
    const universalKeys = [
      'library.universal_worsened_title',
      'library.universal_worsened_body',
    ];

    for (const key of universalKeys) {
      expect(defaultLexiconResolver.resolve(key)).not.toBe(key);
    }

    for (const card of LIBRARY_CARDS_CATALOG) {
      const keysToCheck = [
        card.titleKey,
        card.durationKey,
        card.styleKeys.direto,
        card.styleKeys.tecnico,
        card.styleKeys.tatil,
        card.whenHelpsKey,
        card.contraindicationsKey,
        card.parallelStates[0].questionKey,
        card.parallelStates[1].questionKey,
      ];

      for (const key of keysToCheck) {
        const resolved = defaultLexiconResolver.resolve(key);
        expect(resolved, `Missing i18n key: ${key}`).not.toBe(key);
        expect(resolved.length).toBeGreaterThan(3);
      }
    }
  });
});
