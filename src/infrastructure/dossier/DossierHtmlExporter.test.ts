import { describe, expect, it } from 'vitest';
import type { CheckinRecord } from '../../domain/entities/AppState';
import { createDefaultConsultationDossierConfig } from '../../domain/entities/ConsultationDossier';
import { ConsultationDossierBuilder } from '../../domain/services/ConsultationDossierBuilder';
import { createDemoVoiceNoteDataUrl } from '../audio/AudioRecorderAdapter';
import { defaultLexiconResolver } from '../i18n/LexiconResolver';
import {
  dataUrlToAudioBlob,
  extractAudioExtensionAndMime,
  sanitizeSafeAudioDataUrl,
} from './DossierFileDownloader';
import { DossierHtmlExporter, escapeHtml } from './DossierHtmlExporter';

describe('Épico 5A — DossierHtmlExporter & DossierFileDownloader (Offline, Anti-XSS & LGPD)', () => {
  const builder = new ConsultationDossierBuilder();
  const exporter = new DossierHtmlExporter();
  const demoWavUrl = createDemoVoiceNoteDataUrl();
  const validWebmUrl =
    'data:audio/webm;codecs=opus;base64,GkXfo59ChoEBQveBAULygQRC';

  it('bloqueia payloads XSS em nome, pauta livre, anotações escritas e overrides léxicos', () => {
    const refNow = new Date(2026, 11, 14, 19, 0, 0);
    const xssCheckins: CheckinRecord[] = [
      {
        id: 'xss-1',
        timestamp: new Date(2026, 11, 14, 15, 45, 0).toISOString(),
        mode: 'corpo_ambiente',
        energia: 2,
        cargaSensorial: 4,
        sinaisCorporais: ['mandibula_tensa'],
        contexto: ['trabalho_estudo'],
        notaTexto: '<script>alert("xss-nota")</script><img src=x onerror="alert(1)">',
        notaAudioUrl: 'javascript:alert("xss-audio")',
        seloPrecisao: 'tempo_real',
      },
    ];

    const config = {
      ...createDefaultConsultationDossierConfig(['xss-1'], '7d'),
      selectedTextNoteIds: ['xss-1'],
      selectedAudioNoteIds: ['xss-1'], // Even when authorized, malicious audio URL must be dropped!
      customAgendaNotes: '"><svg onload="alert(2)"></svg>',
    };

    const payload = builder.buildPayload({
      allCheckins: xssCheckins,
      config,
      libraryFeedback: {},
      holderDisplayName: 'Alex <script>window.pwn=1</script>',
      resolveText: (k, vars) => defaultLexiconResolver.resolve(k, undefined, vars),
      referenceNow: refNow,
    });

    const html = exporter.exportHtml({
      payload,
      config,
      resolveText: (k, vars) => defaultLexiconResolver.resolve(k, undefined, vars),
    });

    expect(html.startsWith('<!doctype html>\n<html lang="pt-BR">')).toBe(true);
    expect(html).not.toContain('<script>');
    expect(html).not.toContain('<img src=x');
    expect(html).not.toContain('onerror="alert(1)"');
    expect(html).not.toContain('<svg onload=');
    expect(html).not.toContain('javascript:alert');
    expect(html).not.toContain('<audio');

    expect(html).toContain('&lt;script&gt;alert(&quot;xss-nota&quot;)&lt;/script&gt;');
    expect(html).toContain('Alex &lt;script&gt;window.pwn=1&lt;/script&gt;');
    expect(escapeHtml(`&<>"'`)).toBe('&amp;&lt;&gt;&quot;&#39;');
  });

  it('respeita Opt-In LGPD e modos de áudio (embed_playable vs metadata_only) em pacote HTML 100% offline', () => {
    const refNow = new Date(2026, 11, 14, 19, 0, 0);
    const checkins: CheckinRecord[] = [
      {
        id: 'rec-webm',
        timestamp: new Date(2026, 11, 14, 18, 5, 0).toISOString(),
        mode: 'energia_masking',
        energia: 2,
        cargaSensorial: 4,
        esforcoMasking: 3,
        sinaisCorporais: ['cabeca_cheia'],
        contexto: ['ruido_continuo'],
        notaTexto: 'Anotação autorizada para o médico.',
        notaAudioUrl: validWebmUrl,
        seloPrecisao: 'tempo_real',
      },
      {
        id: 'rec-private',
        timestamp: new Date(2026, 11, 13, 11, 20, 0).toISOString(),
        mode: 'corpo_ambiente',
        energia: 3,
        cargaSensorial: 2,
        sinaisCorporais: ['respiracao_calma'],
        contexto: ['em_casa'],
        notaTexto: 'DIARIO_SECRETO_NAO_AUTORIZADO',
        notaAudioUrl: demoWavUrl,
        seloPrecisao: 'tempo_real',
      },
    ];

    // Authorize ONLY rec-webm text & audio; keep rec-private unchecked
    const embedConfig = {
      ...createDefaultConsultationDossierConfig(['rec-webm', 'rec-private'], '7d'),
      selectedTextNoteIds: ['rec-webm'],
      selectedAudioNoteIds: ['rec-webm'],
      audioExportMode: 'embed_playable' as const,
    };

    const payload = builder.buildPayload({
      allCheckins: checkins,
      config: embedConfig,
      libraryFeedback: {},
      holderDisplayName: 'Alex',
      resolveText: (k, vars) => defaultLexiconResolver.resolve(k, undefined, vars),
      referenceNow: refNow,
    });

    const htmlEmbed = exporter.exportHtml({
      payload,
      config: embedConfig,
      resolveText: (k, vars) => defaultLexiconResolver.resolve(k, undefined, vars),
    });

    // Self-contained offline check: zero external https:// or http:// URLs (except W3C SVG xmlns)
    const strippedSvgXmlns = htmlEmbed.replace(
      /http:\/\/www\.w3\.org\/2000\/svg/g,
      '',
    );
    expect(strippedSvgXmlns).not.toMatch(/https?:\/\//i);

    // Native print button & landmarks present
    expect(htmlEmbed).toContain('onclick="window.print()"');
    expect(htmlEmbed).toContain('<main id="conteudo-principal">');
    expect(htmlEmbed).toContain('<svg ');

    // Authorized note and embedded playable <audio> + download link present
    expect(htmlEmbed).toContain('Anotação autorizada para o médico.');
    expect(htmlEmbed).toContain(
      `<audio class="no-print" controls preload="metadata" src="${validWebmUrl}"></audio>`,
    );
    expect(htmlEmbed).toContain('download="sinalia-audio-2026-12-14-1805.webm"');

    // Unchecked private diary text and unchecked WAV audio MUST NOT appear
    expect(htmlEmbed).not.toContain('DIARIO_SECRETO_NAO_AUTORIZADO');
    expect(htmlEmbed).not.toContain('data:audio/wav;base64,');

    // Switch to metadata_only mode: zero data:audio payload embedded
    const metadataConfig = {
      ...embedConfig,
      audioExportMode: 'metadata_only' as const,
    };
    const htmlMetadataOnly = exporter.exportHtml({
      payload,
      config: metadataConfig,
      resolveText: (k, vars) => defaultLexiconResolver.resolve(k, undefined, vars),
    });
    expect(htmlMetadataOnly).not.toContain('<audio');
    expect(htmlMetadataOnly).not.toContain('data:audio/');
    expect(htmlMetadataOnly).toContain('14/12 18:05');
  });

  it('valida estritamente prefixos data:audio/... e converte Data URL seguro em Blob binário', () => {
    expect(sanitizeSafeAudioDataUrl(validWebmUrl)).toBe(validWebmUrl);
    expect(sanitizeSafeAudioDataUrl(demoWavUrl)).toBe(demoWavUrl);
    expect(
      sanitizeSafeAudioDataUrl('data:audio/mp4;codecs=mp4a.40.2;base64,AAAAFGZ0eXA='),
    ).not.toBeNull();

    // Reject unsafe schemes, non-audio MIMEs, and attribute injection attempts
    expect(sanitizeSafeAudioDataUrl('javascript:alert(1)')).toBeNull();
    expect(
      sanitizeSafeAudioDataUrl('data:text/html;base64,PHNjcmlwdD5hbGVydCgxKTwvc2NyaXB0Pg=='),
    ).toBeNull();
    expect(
      sanitizeSafeAudioDataUrl('data:audio/webm;codecs=" onload="alert(1);base64,AAAA'),
    ).toBeNull();
    expect(sanitizeSafeAudioDataUrl('https://example.com/audio.webm')).toBeNull();

    expect(extractAudioExtensionAndMime(validWebmUrl)).toEqual({
      mimeType: 'audio/webm',
      extension: 'webm',
    });
    expect(extractAudioExtensionAndMime(demoWavUrl)).toEqual({
      mimeType: 'audio/wav',
      extension: 'wav',
    });
    expect(
      extractAudioExtensionAndMime('data:audio/ogg;codecs=opus;base64,T2dnUwAC'),
    ).toEqual({
      mimeType: 'audio/ogg',
      extension: 'ogg',
    });

    const converted = dataUrlToAudioBlob(demoWavUrl);
    expect(converted).not.toBeNull();
    expect(converted!.extension).toBe('wav');
    expect(converted!.mimeType).toBe('audio/wav');
    expect(converted!.blob.size).toBeGreaterThan(44);
  });
});
