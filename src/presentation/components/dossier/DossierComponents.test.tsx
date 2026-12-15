import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { createAlexDemoSeed } from '../../../domain/data/alexDemoSeed';
import { createDefaultConsultationDossierConfig } from '../../../domain/entities/ConsultationDossier';
import { defaultConsultationDossierBuilder } from '../../../domain/services/ConsultationDossierBuilder';
import { createDemoVoiceNoteDataUrl } from '../../../infrastructure/audio/AudioRecorderAdapter';
import ptBrDictionary from '../../../infrastructure/i18n/pt-BR.json';
import { DossierBuilderPanel } from './DossierBuilderPanel';
import { DossierPrintSheetA4 } from './DossierPrintSheetA4';
import { DossierScreenModal } from './DossierScreenModal';

const noop = () => {};

describe('Épico 5B — Dossier UI, Screen Modal, Print A4 & WCAG/i18n Invariants', () => {
  it('renders DossierBuilderPanel with strict <h3> step hierarchy, live status, sharedDevice warning, Opt-In privacy and zero unresolved i18n keys', () => {
    const refNow = new Date('2026-12-14T19:00:00-03:00');
    const seed = createAlexDemoSeed(refNow);
    const demoVoiceUrl = createDemoVoiceNoteDataUrl();
    const checkinsWithAudio = seed.checkins.map((rec, idx) =>
      idx === 0 ? { ...rec, notaAudioUrl: demoVoiceUrl } : rec,
    );

    const candidates = defaultConsultationDossierBuilder.filterWindowCandidates(
      checkinsWithAudio,
      '7d',
      undefined,
      undefined,
      refNow,
    );
    const dayGroups =
      defaultConsultationDossierBuilder.groupCandidatesByDay(candidates);
    const config = createDefaultConsultationDossierConfig(
      candidates.map((r) => r.id),
      '7d',
    );
    const payload = defaultConsultationDossierBuilder.buildPayload({
      allCheckins: checkinsWithAudio,
      config,
      libraryFeedback: seed.libraryFeedback,
      holderDisplayName: 'Alex',
      referenceNow: refNow,
    });

    const html = renderToStaticMarkup(
      <DossierBuilderPanel
        config={config}
        dayGroups={dayGroups}
        payload={payload}
        sharedDevice={true}
        copiedDetailedTxt={false}
        onApplyPreset={noop}
        onClearSelection={noop}
        onChangeCustomDate={noop}
        onClearCustomDates={noop}
        onToggleDayGroup={noop}
        onToggleSingleRecord={noop}
        onToggleTopicChip={noop}
        onChangeAgendaNotes={noop}
        onToggleSection={noop}
        onChangeSecondaryChartMetric={noop}
        onToggleTextNote={noop}
        onToggleAudioNote={noop}
        onClearAllOptIn={noop}
        onChangeAudioExportMode={noop}
        onDownloadSingleAudio={noop}
        onOpenScreenMode={noop}
        onDownloadHtml={noop}
        onPrintA4={noop}
        onCopyDetailedTxt={noop}
        onDownloadDetailedTxt={noop}
      />,
    );

    // Zero unresolved lexicon keys in rendered markup
    expect(html).not.toMatch(/\b(dossier|history|checkin|a11y)\.[a-z0-9_.]+\b/i);

    // Must only use <h3> headings inside the export <h2> section (zero <h1>, <h2>, <h4>)
    expect(html).not.toMatch(/<h[12456]\b/i);
    const h3Matches = html.match(/<h3\b/gi) ?? [];
    expect(h3Matches.length).toBe(4);

    // Live status counter, preview audio player, and shared device warning present
    expect(html).toContain('role="status"');
    expect(html).toContain('<audio');
    expect(html).toContain(
      (ptBrDictionary as Record<string, string>)[
        'dossier.shared_device_download_warning'
      ],
    );

    // Strict LGPD Opt-In: zero notes/audios authorized initially
    expect(payload.includedTextNotesCount).toBe(0);
    expect(payload.includedAudioNotesCount).toBe(0);
  });

  it('renders DossierScreenModal and DossierPrintSheetA4 preserving single-<h1> route invariant, static SVG and documentary audio stamp', () => {
    const refNow = new Date('2026-12-14T19:00:00-03:00');
    const seed = createAlexDemoSeed(refNow);
    const demoVoiceUrl = createDemoVoiceNoteDataUrl();
    const checkinsWithAudio = seed.checkins.map((rec, idx) =>
      idx === 0 ? { ...rec, notaAudioUrl: demoVoiceUrl } : rec,
    );

    const candidates = defaultConsultationDossierBuilder.filterWindowCandidates(
      checkinsWithAudio,
      '7d',
      undefined,
      undefined,
      refNow,
    );
    const baseConfig = createDefaultConsultationDossierConfig(
      candidates.map((r) => r.id),
      '7d',
    );
    const firstId = candidates[0].id;

    // First verify unauthorized notes/audios do NOT leak into print sheet
    const payloadDefault = defaultConsultationDossierBuilder.buildPayload({
      allCheckins: checkinsWithAudio,
      config: baseConfig,
      libraryFeedback: seed.libraryFeedback,
      holderDisplayName: 'Alex',
      referenceNow: refNow,
    });

    const printDefaultHtml = renderToStaticMarkup(
      <DossierPrintSheetA4
        payload={payloadDefault}
        config={baseConfig}
        libraryFeedback={seed.libraryFeedback}
      />,
    );

    expect(printDefaultHtml).not.toMatch(
      /\b(dossier|history|checkin|a11y)\.[a-z0-9_.]+\b/i,
    );
    expect(printDefaultHtml).toContain('sinalia-print-only');
    expect(printDefaultHtml).not.toMatch(/<h1\b/i);
    expect(printDefaultHtml).toContain('<svg');
    expect(printDefaultHtml).toContain('data-neutral-gap=');
    expect(printDefaultHtml).not.toContain('luz fluorescente no escritório');
    expect(printDefaultHtml).not.toContain('Registro de voz gravado em');

    // Now authorize first episode text + audio + priority topic
    const authorizedConfig = {
      ...baseConfig,
      selectedTopicChips: ['masking_exhaustion' as const],
      customAgendaNotes: 'Conversar sobre pausas entre reuniões.',
      selectedTextNoteIds: [firstId],
      selectedAudioNoteIds: [firstId],
    };

    const payloadAuthorized = defaultConsultationDossierBuilder.buildPayload({
      allCheckins: checkinsWithAudio,
      config: authorizedConfig,
      libraryFeedback: seed.libraryFeedback,
      holderDisplayName: 'Alex',
      referenceNow: refNow,
    });

    const printAuthorizedHtml = renderToStaticMarkup(
      <DossierPrintSheetA4
        payload={payloadAuthorized}
        config={authorizedConfig}
        libraryFeedback={seed.libraryFeedback}
      />,
    );

    expect(printAuthorizedHtml).not.toMatch(
      /\b(dossier|history|checkin|a11y)\.[a-z0-9_.]+\b/i,
    );
    expect(printAuthorizedHtml).toContain('luz fluorescente no escritório');
    expect(printAuthorizedHtml).toContain('[Registro de voz gravado em');
    expect(printAuthorizedHtml).toContain(
      'Conversar sobre pausas entre reuniões.',
    );

    const modalHtml = renderToStaticMarkup(
      <DossierScreenModal
        isOpen={true}
        onClose={noop}
        payload={payloadAuthorized}
        config={authorizedConfig}
        libraryFeedback={seed.libraryFeedback}
        onDownloadSingleAudio={noop}
        onPrintA4={noop}
      />,
    );

    expect(modalHtml).not.toMatch(
      /\b(dossier|history|checkin|a11y)\.[a-z0-9_.]+\b/i,
    );
    expect(modalHtml).toContain('role="dialog"');
    expect(modalHtml).not.toMatch(/<h1\b/i);
    expect(modalHtml).toContain(
      (ptBrDictionary as Record<string, string>)[
        'dossier.screen_agenda_highlight_title'
      ],
    );
    expect(modalHtml).toContain('<audio');
  });
});
