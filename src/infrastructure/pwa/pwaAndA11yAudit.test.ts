import { describe, expect, it } from 'vitest';
import manifestRaw from '../../../public/manifest.webmanifest?raw';
import swSource from '../../../public/sw.js?raw';
import appleIconUrl from '../../../public/apple-touch-icon.png?url';
import pwa192Url from '../../../public/pwa-192x192.png?url';
import pwa512Url from '../../../public/pwa-512x512.png?url';
import { defaultLexiconResolver } from '../i18n/LexiconResolver';
import { createAlexDemoSeed } from '../../domain/data/alexDemoSeed';
import { defaultJitaiEngine } from '../../domain/services/JitaiEngine';
import { defaultHistoryAnalyzer } from '../../domain/services/HistoryAnalyzer';
import { defaultSummaryBuilder } from '../../domain/services/SummaryBuilder';
import {
  buildPublicCrisisUrl,
  isPublicCrisisTokenValid,
} from '../../domain/services/CrisisPlanService';

const presentationSources = import.meta.glob<string>('../../presentation/**/*.tsx', {
  query: '?raw',
  import: 'default',
  eager: true,
});

const viewSources = import.meta.glob<string>('../../presentation/views/*View.tsx', {
  query: '?raw',
  import: 'default',
  eager: true,
});

describe('Épico 4 — PWA, Ícones Oficiais, Invariantes WCAG/i18n e Caminho Feliz Alex', () => {
  it('valida manifest.webmanifest, Service Worker offline e presença dos ícones PNG (180/192/512px)', () => {
    expect(appleIconUrl).toContain('apple-touch-icon.png');
    expect(pwa192Url).toContain('pwa-192x192.png');
    expect(pwa512Url).toContain('pwa-512x512.png');

    const manifest = JSON.parse(manifestRaw) as {
      lang: string;
      display: string;
      start_url: string;
      icons: Array<{ src: string; sizes: string; type: string; purpose: string }>;
    };

    expect(manifest.lang).toBe('pt-BR');
    expect(manifest.display).toBe('standalone');
    expect(manifest.start_url).toBe('/');
    expect(manifest.icons.length).toBeGreaterThanOrEqual(5);

    const sizes = manifest.icons.map((icon) => icon.sizes);
    expect(sizes).toContain('180x180');
    expect(sizes).toContain('192x192');
    expect(sizes).toContain('512x512');

    expect(swSource).toContain("self.addEventListener('install'");
    expect(swSource).toContain("self.addEventListener('activate'");
    expect(swSource).toContain("self.addEventListener('fetch'");
    expect(swSource).toContain("request.mode === 'navigate'");
  });

  it('garante zero <div onClick> / <span onClick>, presença de <h1> nas 10 rotas e 100% de cobertura literal em pt-BR.json', () => {
    const tsxEntries = Object.entries(presentationSources);
    expect(tsxEntries.length).toBeGreaterThanOrEqual(18);

    const staticKeyRegex = /\b(?:t|useText)\(\s*'([a-z0-9_.-]+)'/g;

    for (const [filePath, content] of tsxEntries) {
      expect(content, `Proibido <div/span onClick> em ${filePath}`).not.toMatch(
        /<(?:div|span)\b[^>]*\bonClick=/,
      );

      let match: RegExpExecArray | null;
      while ((match = staticKeyRegex.exec(content)) !== null) {
        const key = match[1];
        const resolved = defaultLexiconResolver.resolve(key);
        expect(resolved, `Chave ausente em pt-BR.json: ${key} (${filePath})`).not.toBe(
          key,
        );
        expect(resolved.trim().length).toBeGreaterThan(0);
      }
    }

    const viewEntries = Object.entries(viewSources);
    expect(viewEntries.length).toBe(10);

    for (const [viewPath, viewContent] of viewEntries) {
      expect(viewContent, `${viewPath} deve possuir <h1>`).toMatch(/<h1\b/);
    }
  });

  it('garante isolamento estrito LGPD na rota pública PublicCrisisView (/crise/demo e /crise/:token)', () => {
    const publicViewEntry = Object.entries(viewSources).find(([p]) =>
      p.endsWith('PublicCrisisView.tsx'),
    );
    expect(publicViewEntry).toBeDefined();
    const codeWithoutComments = publicViewEntry![1]
      .replace(/\/\*[\s\S]*?\*\//g, '')
      .replace(/\/\/.*$/gm, '');

    expect(codeWithoutComments).toContain('state.crisisPlan');
    expect(codeWithoutComments).not.toContain('checkins');
    expect(codeWithoutComments).not.toContain('notaTexto');
    expect(codeWithoutComments).not.toContain('notaAudioUrl');
    expect(codeWithoutComments).not.toContain('preferenceCards');
    expect(codeWithoutComments).not.toContain('libraryFeedback');
  });

  it('valida o Caminho Feliz completo da Persona Alex (check-in -> JITAI -> histórico/resumo -> QR público)', () => {
    const alexState = createAlexDemoSeed();
    expect(alexState.checkins.length).toBe(6);
    expect(
      alexState.preferenceCards.filter((c) => c.fixadoNaHome).length,
    ).toBeGreaterThanOrEqual(2);

    const latestCheckin = alexState.checkins[0];
    const jitai = defaultJitaiEngine.evaluate({
      current: latestCheckin,
      allCheckinsIncludingCurrent: alexState.checkins,
      libraryFeedback: alexState.libraryFeedback,
      preferredStyle: alexState.preferences.communicationStyle,
    });
    expect(jitai.recommendations.length).toBeGreaterThan(0);

    const history = defaultHistoryAnalyzer.analyze(
      alexState.checkins,
      '7d',
      new Date(latestCheckin.timestamp),
    );
    expect(history.totalCheckins).toBe(6);
    expect(
      history.dailyBuckets.some((b) => !b.hasRecords && b.avgEnergia === null),
    ).toBe(true);

    const summaryTxt = defaultSummaryBuilder.build({
      analysis: history,
      libraryFeedback: alexState.libraryFeedback,
      resolveText: (key) =>
        defaultLexiconResolver.resolve(key, alexState.lexiconOverrides),
    });
    expect(summaryTxt.split('\n').length).toBe(8);

    expect(isPublicCrisisTokenValid(alexState.crisisPlan, 'demo')).toBe(true);
    expect(
      buildPublicCrisisUrl('https://sinalia.vercel.app', alexState.crisisPlan.publicToken),
    ).toBe('https://sinalia.vercel.app/crise/demo');
  });
});
