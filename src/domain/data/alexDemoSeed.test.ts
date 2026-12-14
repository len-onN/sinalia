import { describe, expect, it } from 'vitest';
import { createAlexDemoSeed, createEmptyAppState } from './alexDemoSeed';
import { defaultLexiconResolver } from '../../infrastructure/i18n/LexiconResolver';

describe('alexDemoSeed & LexiconResolver (Épico 1)', () => {
  it('gera persona Alex com 6 check-ins em 7 dias (lacuna neutra no dia -4) e 3 dias recentes de alta demanda', () => {
    const refDate = new Date('2026-12-14T14:00:00.000Z');
    const state = createAlexDemoSeed(refDate);

    expect(state.version).toBe(1);
    expect(state.session.displayName).toBe('Alex');
    expect(state.session.mode).toBe('offline_local');
    expect(state.onboarding.completed).toBe(true);
    expect(state.onboarding.recommendedCheckinMode).toBe('corpo_ambiente');

    expect(state.checkins).toHaveLength(6);

    const recentThree = state.checkins.slice(0, 3);
    for (const item of recentThree) {
      expect(item.cargaSensorial).toBeGreaterThanOrEqual(4);
      expect(item.esforcoMasking).toBeGreaterThanOrEqual(3);
      expect(item.recuperacao).toBe('nao');
    }

    const mandibulaCount = state.checkins.filter((c) =>
      c.sinaisCorporais.includes('mandibula_tensa'),
    ).length;
    const cabecaCheiaCount = state.checkins.filter((c) =>
      c.sinaisCorporais.includes('cabeca_cheia'),
    ).length;

    expect(mandibulaCount).toBe(4);
    expect(cabecaCheiaCount).toBe(3);

    expect(state.preferenceCards).toHaveLength(3);
    expect(state.preferenceCards.filter((c) => c.fixadoNaHome)).toHaveLength(2);
    expect(state.crisisPlan.publicToken).toBe('demo');
    expect(state.crisisPlan.tokenActive).toBe(true);
  });

  it('gera estado limpo seguro ao apagar dados locais', () => {
    const empty = createEmptyAppState();
    expect(empty.session.displayName).toBe('');
    expect(empty.checkins).toHaveLength(0);
    expect(empty.preferenceCards).toHaveLength(0);
    expect(empty.crisisPlan.tokenActive).toBe(false);
  });

  it('resolve chaves do dicionário pt-BR com interpolação e suporte a lexiconOverrides', () => {
    expect(
      defaultLexiconResolver.resolve('home.greeting_with_name', undefined, {
        name: 'Alex',
      }),
    ).toBe('Olá, Alex');

    expect(
      defaultLexiconResolver.resolve(
        'home.greeting_with_name',
        { 'home.greeting_with_name': 'Oi, {name}!' },
        { name: 'Alex' },
      ),
    ).toBe('Oi, Alex!');
  });
});
