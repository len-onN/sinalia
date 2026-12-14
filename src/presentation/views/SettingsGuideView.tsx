import React, { useEffect, useId, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Bell,
  BookOpen,
  Download,
  Eye,
  RefreshCw,
  RotateCcw,
  Shield,
  Trash2,
  UserCheck,
} from 'lucide-react';
import type {
  CommunicationStyle,
  FontSizeScale,
  ThemeMode,
} from '../../domain/entities/AppState';
import { FocusTrapModal } from '../components/a11y/FocusTrapModal';
import { useLiveAnnouncer } from '../components/a11y/LiveAnnouncer';
import { SegmentedScale } from '../components/primitives/SegmentedScale';
import { SelectableChip } from '../components/primitives/SelectableChip';
import { useTranslator } from '../hooks/useText';
import { extractPureAppState, useAppStore } from '../store/useAppStore';

export const SettingsGuideView: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const t = useTranslator();
  const { announcePolite } = useLiveAnnouncer();

  const store = useAppStore();
  const { session, preferences } = store;

  const [isEraseModalOpen, setIsEraseModalOpen] = useState(false);
  const guideSectionRef = useRef<HTMLElement | null>(null);
  const guideHeadingRef = useRef<HTMLHeadingElement | null>(null);

  const win1StartId = useId();
  const win1EndId = useId();
  const win2StartId = useId();
  const win2EndId = useId();

  useEffect(() => {
    if (location.hash === '#guia' && guideSectionRef.current) {
      guideSectionRef.current.scrollIntoView({
        behavior: preferences.reducedMotion ? 'auto' : 'smooth',
      });
      guideHeadingRef.current?.focus();
    }
  }, [location.hash, preferences.reducedMotion]);

  const handleFontSizeChange = (value: FontSizeScale) => {
    store.setFontSize(value);
    announcePolite(t('settings.status_updated'));
  };

  const handleThemeChange = (value: ThemeMode) => {
    store.setTheme(value);
    announcePolite(t('settings.status_updated'));
  };

  const handleReducedMotionToggle = () => {
    store.setReducedMotion(!preferences.reducedMotion);
    announcePolite(t('settings.status_updated'));
  };

  const handleCommStyleChange = (value: CommunicationStyle) => {
    store.setCommunicationStyle(value);
    announcePolite(t('settings.status_updated'));
  };

  const handleResetHints = () => {
    store.resetSeenHints();
    announcePolite(t('settings.reset_hints_status'));
  };

  const handleExportJson = () => {
    const pureState = extractPureAppState(store);
    const jsonContent = JSON.stringify(pureState, null, 2);
    const blob = new Blob([jsonContent], { type: 'application/json' });
    const url = URL.createObjectURL(blob);

    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `sinalia-dados-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
    URL.revokeObjectURL(url);

    announcePolite(t('settings.export_json_status'));
  };

  const handleRestoreAlex = () => {
    store.restoreDemoPersona();
    announcePolite(t('settings.restore_alex_status'));
  };

  const handleConfirmEraseAll = () => {
    store.clearAllLocalData();
    setIsEraseModalOpen(false);
    announcePolite(t('settings.erase_done_status'));
  };

  const guideTopics = [
    {
      id: 'topic-1',
      title: t('settings.guide_topic_1_title'),
      body: t('settings.guide_topic_1_body'),
      diagram: t('settings.guide_topic_1_diagram'),
      route: '/checkin',
    },
    {
      id: 'topic-2',
      title: t('settings.guide_topic_2_title'),
      body: t('settings.guide_topic_2_body'),
      diagram: t('settings.guide_topic_2_diagram'),
      route: '/biblioteca',
    },
    {
      id: 'topic-3',
      title: t('settings.guide_topic_3_title'),
      body: t('settings.guide_topic_3_body'),
      diagram: t('settings.guide_topic_3_diagram'),
      route: '/cartoes',
    },
    {
      id: 'topic-4',
      title: t('settings.guide_topic_4_title'),
      body: t('settings.guide_topic_4_body'),
      diagram: t('settings.guide_topic_4_diagram'),
      route: '/crise?aba=montar',
    },
  ];

  const window1 = preferences.safeWindows[0] ?? { start: '12:30', end: '13:00' };
  const window2 = preferences.safeWindows[1] ?? { start: '20:00', end: '21:00' };

  const sessionStatusText =
    session.mode === 'simulated_account'
      ? session.displayName.trim()
        ? t('settings.session_status_simulated', {
            name: session.displayName.trim(),
          })
        : t('settings.session_status_simulated_anon')
      : t('settings.session_status_offline');

  return (
    <div className="space-y-8">
      <header className="space-y-2">
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-text">
          {t('settings.title')}
        </h1>
        <p className="text-base text-text-muted leading-relaxed">
          {t('settings.subtitle')}
        </p>
      </header>

      {/* Seção 1 — Conforto Visual e Acessibilidade */}
      <section
        aria-labelledby="settings-visual-heading"
        className="sinalia-card rounded-2xl border border-border bg-surface p-5 sm:p-6 space-y-6"
      >
        <div className="flex items-center gap-2.5">
          <Eye className="w-6 h-6 text-primary shrink-0" aria-hidden="true" />
          <h2 id="settings-visual-heading" className="text-xl font-bold text-text">
            {t('settings.visual_title')}
          </h2>
        </div>

        <SegmentedScale<FontSizeScale>
          legend={t('settings.font_size_legend')}
          options={[
            { value: 'normal', label: t('settings.font_normal') },
            { value: 'large', label: t('settings.font_large') },
            { value: 'xlarge', label: t('settings.font_xlarge') },
          ]}
          value={preferences.fontSize}
          onChange={handleFontSizeChange}
        />

        <SegmentedScale<ThemeMode>
          legend={t('settings.theme_legend')}
          options={[
            { value: 'soft', label: t('settings.theme_soft') },
            { value: 'high_contrast', label: t('settings.theme_high_contrast') },
            { value: 'calm_dark', label: t('settings.theme_calm_dark') },
          ]}
          value={preferences.theme}
          onChange={handleThemeChange}
        />

        <SelectableChip
          label={t('settings.reduced_motion_label')}
          selected={preferences.reducedMotion}
          onToggle={handleReducedMotionToggle}
          showBadgeText
        />

        <SegmentedScale<CommunicationStyle>
          legend={t('settings.style_legend')}
          options={[
            {
              value: 'direto',
              label: t('settings.style_direto'),
              description: t('onboarding.style_direto_desc'),
            },
            {
              value: 'tecnico',
              label: t('settings.style_tecnico'),
              description: t('onboarding.style_tecnico_desc'),
            },
            {
              value: 'tatil',
              label: t('settings.style_tatil'),
              description: t('onboarding.style_tatil_desc'),
            },
          ]}
          value={preferences.communicationStyle}
          onChange={handleCommStyleChange}
        />

        <details className="rounded-xl border border-border bg-bg p-4">
          <summary className="cursor-pointer font-semibold text-text min-h-[2.5rem] flex items-center">
            {t('settings.lexicon_summary')}
          </summary>
          <div className="mt-3 space-y-2 text-sm sm:text-base text-text-muted">
            <p className="font-semibold text-text">
              {t('settings.lexicon_current')}
            </p>
            <p>{t('settings.lexicon_explanation')}</p>
          </div>
        </details>
      </section>

      {/* Seção 2 — Guia de Uso Multimodal (#guia) */}
      <section
        id="guia"
        ref={guideSectionRef}
        aria-labelledby="settings-guide-heading"
        className="sinalia-card rounded-2xl border-2 border-border-strong bg-surface p-5 sm:p-6 space-y-5 scroll-mt-20"
      >
        <div className="flex items-center gap-2.5">
          <BookOpen className="w-6 h-6 text-primary shrink-0" aria-hidden="true" />
          <h2
            id="settings-guide-heading"
            ref={guideHeadingRef}
            tabIndex={-1}
            className="text-xl font-bold text-text"
          >
            {t('settings.guide_title')}
          </h2>
        </div>

        <p className="text-sm sm:text-base text-text leading-relaxed rounded-xl bg-surface-muted p-4 border border-border">
          {t('settings.guide_notice')}
        </p>

        <div className="space-y-3">
          {guideTopics.map((topic, index) => (
            <details
              key={topic.id}
              open={index === 0 && location.hash === '#guia'}
              className="rounded-xl border border-border bg-bg p-4"
            >
              <summary className="cursor-pointer font-bold text-base sm:text-lg text-text min-h-[2.75rem] flex items-center">
                {topic.title}
              </summary>

              <div className="mt-3 space-y-3 pt-3 border-t border-border">
                <p className="text-sm sm:text-base text-text leading-relaxed">
                  {topic.body}
                </p>

                <div className="rounded-xl border border-border-strong bg-surface p-3.5 text-sm sm:text-base font-semibold text-text">
                  {topic.diagram}
                </div>

                <p className="text-xs sm:text-sm text-text-muted italic">
                  ({t('settings.guide_phase1_badge')})
                </p>

                <div>
                  <button
                    type="button"
                    onClick={() => navigate(topic.route)}
                    className="min-h-[3rem] px-4 py-2.5 rounded-xl bg-primary text-primary-fg font-semibold text-sm sm:text-base inline-flex items-center gap-2"
                  >
                    <span>{t('settings.guide_test_screen_cta')}</span>
                    <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                  </button>
                </div>
              </div>
            </details>
          ))}
        </div>

        <div className="pt-2">
          <button
            type="button"
            onClick={handleResetHints}
            className="min-h-[3rem] px-4 py-2.5 rounded-xl border border-border-strong bg-surface text-text font-semibold inline-flex items-center gap-2 hover:bg-surface-muted"
          >
            <RotateCcw className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{t('settings.reset_hints_button')}</span>
          </button>
        </div>
      </section>

      {/* Seção 3 — Lembretes e Proteção Atencional (Monotropismo) */}
      <section
        aria-labelledby="settings-reminders-heading"
        className="sinalia-card rounded-2xl border border-border bg-surface p-5 sm:p-6 space-y-4"
      >
        <div className="flex items-center gap-2.5">
          <Bell className="w-6 h-6 text-primary shrink-0" aria-hidden="true" />
          <h2
            id="settings-reminders-heading"
            className="text-xl font-bold text-text"
          >
            {t('settings.reminders_title')}
          </h2>
        </div>

        <SelectableChip
          label={t('settings.reminders_toggle')}
          selected={preferences.remindersEnabled}
          onToggle={() => {
            store.setRemindersEnabled(!preferences.remindersEnabled);
            announcePolite(t('settings.status_updated'));
          }}
          showBadgeText
        />

        {preferences.remindersEnabled && (
          <div className="rounded-xl border border-border bg-bg p-4 space-y-4">
            <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
              <fieldset className="min-w-0 border border-border rounded-xl p-3.5 bg-surface space-y-2">
                <legend className="px-1 font-bold text-sm text-text">
                  {t('settings.reminders_window_1')}
                </legend>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="min-w-0">
                    <label
                      htmlFor={win1StartId}
                      className="block text-xs font-semibold text-text-muted mb-1"
                    >
                      {t('settings.reminders_start_label')}
                    </label>
                    <input
                      id={win1StartId}
                      type="time"
                      value={window1.start}
                      onChange={(e) =>
                        store.updateSafeWindow(0, {
                          ...window1,
                          start: e.target.value,
                        })
                      }
                      className="w-full min-h-[3rem] px-3 py-2 rounded-lg border border-border bg-bg text-text"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor={win1EndId}
                      className="block text-xs font-semibold text-text-muted mb-1"
                    >
                      {t('settings.reminders_end_label')}
                    </label>
                    <input
                      id={win1EndId}
                      type="time"
                      value={window1.end}
                      onChange={(e) =>
                        store.updateSafeWindow(0, {
                          ...window1,
                          end: e.target.value,
                        })
                      }
                      className="w-full min-h-[3rem] px-3 py-2 rounded-lg border border-border bg-bg text-text"
                    />
                  </div>
                </div>
              </fieldset>

              <fieldset className="min-w-0 border border-border rounded-xl p-3.5 bg-surface space-y-2">
                <legend className="px-1 font-bold text-sm text-text">
                  {t('settings.reminders_window_2')}
                </legend>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="min-w-0">
                    <label
                      htmlFor={win2StartId}
                      className="block text-xs font-semibold text-text-muted mb-1"
                    >
                      {t('settings.reminders_start_label')}
                    </label>
                    <input
                      id={win2StartId}
                      type="time"
                      value={window2.start}
                      onChange={(e) =>
                        store.updateSafeWindow(1, {
                          ...window2,
                          start: e.target.value,
                        })
                      }
                      className="w-full min-h-[3rem] px-3 py-2 rounded-lg border border-border bg-bg text-text"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor={win2EndId}
                      className="block text-xs font-semibold text-text-muted mb-1"
                    >
                      {t('settings.reminders_end_label')}
                    </label>
                    <input
                      id={win2EndId}
                      type="time"
                      value={window2.end}
                      onChange={(e) =>
                        store.updateSafeWindow(1, {
                          ...window2,
                          end: e.target.value,
                        })
                      }
                      className="w-full min-h-[3rem] px-3 py-2 rounded-lg border border-border bg-bg text-text"
                    />
                  </div>
                </div>
              </fieldset>
            </div>

            <p className="text-sm text-text-muted">
              {t('settings.reminders_note')}
            </p>
          </div>
        )}
      </section>

      {/* Seção 4 — Privacidade, Conta e Dados de Demonstração */}
      <section
        aria-labelledby="settings-privacy-heading"
        className="sinalia-card rounded-2xl border border-border bg-surface p-5 sm:p-6 space-y-5"
      >
        <div className="flex items-center gap-2.5">
          <Shield className="w-6 h-6 text-primary shrink-0" aria-hidden="true" />
          <h2 id="settings-privacy-heading" className="text-xl font-bold text-text">
            {t('settings.privacy_title')}
          </h2>
        </div>

        <div className="rounded-xl border border-border bg-bg p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <UserCheck className="w-5 h-5 text-primary shrink-0" aria-hidden="true" />
            <span className="font-semibold text-text">{sessionStatusText}</span>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => {
                store.toggleSessionModeQuick();
                announcePolite(t('settings.status_updated'));
              }}
              className="min-h-[3rem] px-3.5 py-2 rounded-xl border border-border bg-surface text-text font-semibold text-sm hover:border-border-strong"
            >
              {t('settings.toggle_simulated_session')}
            </button>

            <Link
              to="/entrar"
              className="min-h-[3rem] px-3.5 py-2 rounded-xl border border-border-strong bg-surface text-text font-semibold text-sm inline-flex items-center justify-center hover:bg-surface-muted"
            >
              {t('settings.open_auth_link')}
            </Link>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button
            type="button"
            onClick={handleExportJson}
            className="min-h-[3.25rem] px-4 py-3 rounded-xl border-2 border-border-strong bg-surface text-text font-semibold inline-flex items-center justify-center gap-2 hover:bg-surface-muted"
          >
            <Download className="w-5 h-5 shrink-0" aria-hidden="true" />
            <span>{t('settings.export_json_button')}</span>
          </button>

          <button
            type="button"
            onClick={handleRestoreAlex}
            className="min-h-[3.25rem] px-4 py-3 rounded-xl bg-primary text-primary-fg font-semibold inline-flex items-center justify-center gap-2 hover:opacity-95"
          >
            <RefreshCw className="w-5 h-5 shrink-0" aria-hidden="true" />
            <span>{t('settings.restore_alex_button')}</span>
          </button>
        </div>

        <div className="pt-2 border-t border-border">
          <button
            type="button"
            onClick={() => setIsEraseModalOpen(true)}
            className="min-h-[3.25rem] px-4 py-3 rounded-xl border-2 border-danger text-danger font-bold inline-flex items-center justify-center gap-2 hover:bg-surface-muted"
          >
            <Trash2 className="w-5 h-5 shrink-0" aria-hidden="true" />
            <span>{t('settings.erase_all_button')}</span>
          </button>
        </div>
      </section>

      {/* Modal Seguro de Confirmação para Apagar Dados Locais */}
      <FocusTrapModal
        isOpen={isEraseModalOpen}
        onClose={() => setIsEraseModalOpen(false)}
        title={t('settings.erase_modal_title')}
      >
        <div className="space-y-5">
          <p className="text-base text-text leading-relaxed">
            {t('settings.erase_modal_body')}
          </p>

          <div className="flex flex-col sm:flex-row gap-3">
            {/* Cancelar em destaque primeiro para proteção cognitiva */}
            <button
              type="button"
              onClick={() => setIsEraseModalOpen(false)}
              className="flex-1 min-h-[3.25rem] px-5 py-3 rounded-xl bg-primary text-primary-fg font-bold"
            >
              {t('settings.erase_modal_cancel')}
            </button>

            <button
              type="button"
              onClick={handleConfirmEraseAll}
              className="flex-1 min-h-[3.25rem] px-5 py-3 rounded-xl border-2 border-danger bg-surface text-danger font-bold"
            >
              {t('settings.erase_modal_confirm')}
            </button>
          </div>
        </div>
      </FocusTrapModal>
    </div>
  );
};
