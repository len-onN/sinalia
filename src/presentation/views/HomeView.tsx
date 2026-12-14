import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  BatteryLow,
  BookOpen,
  Check,
  ClipboardCheck,
  Copy,
  CreditCard,
  History,
  Maximize2,
  PauseCircle,
  Phone,
  PlayCircle,
  ShieldAlert,
  Sparkles,
  X,
} from 'lucide-react';
import type { CheckinMode, PreferenceCard } from '../../domain/entities/AppState';
import { FocusTrapModal } from '../components/a11y/FocusTrapModal';
import { useLiveAnnouncer } from '../components/a11y/LiveAnnouncer';
import { useTranslator } from '../hooks/useText';
import { useAppStore } from '../store/useAppStore';

export const HomeView: React.FC = () => {
  const navigate = useNavigate();
  const t = useTranslator();
  const { announcePolite, announceAssertive } = useLiveAnnouncer();

  const session = useAppStore((state) => state.session);
  const preferences = useAppStore((state) => state.preferences);
  const onboarding = useAppStore((state) => state.onboarding);
  const preferenceCards = useAppStore((state) => state.preferenceCards);
  const crisisPlan = useAppStore((state) => state.crisisPlan);
  const setPauseMode = useAppStore((state) => state.setPauseMode);
  const dismissTransitionNotice = useAppStore(
    (state) => state.dismissTransitionNotice,
  );

  const [copiedCardId, setCopiedCardId] = useState<string | null>(null);
  const [counterModalCard, setCounterModalCard] = useState<PreferenceCard | null>(
    null,
  );
  const [isCrisisCardOpen, setIsCrisisCardOpen] = useState(false);
  const [crisisSignalBanner, setCrisisSignalBanner] = useState<string>('');

  const trimmedName = session.displayName.trim();
  const greeting = trimmedName
    ? t('home.greeting_with_name', { name: trimmedName })
    : t('home.greeting_anonymous');

  const prioritizeCrisisAndCards =
    onboarding.selectedNeeds.includes('crisis_cards');

  const pinnedCards = preferenceCards
    .filter((card) => card.fixadoNaHome)
    .slice(0, 2);

  const getModeLabel = (mode: CheckinMode): string => {
    if (mode === 'relampago') return t('home.checkin_mode_relampago');
    if (mode === 'energia_masking') return t('home.checkin_mode_energia_masking');
    return t('home.checkin_mode_corpo_ambiente');
  };

  const handleCopyCard = async (card: PreferenceCard) => {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(card.mensagemFinalEditada);
      } else {
        throw new Error('Clipboard unavailable');
      }
      setCopiedCardId(card.id);
      announcePolite(t('home.card_copied_status'));
      window.setTimeout(() => {
        setCopiedCardId((current) => (current === card.id ? null : current));
      }, 3000);
    } catch {
      announcePolite(t('home.card_copy_error'));
    }
  };

  const handleCrisisQuickReply = (replyType: 'yes' | 'no' | 'leave') => {
    const messageKey =
      replyType === 'yes'
        ? 'home.crisis_modal_said_yes'
        : replyType === 'no'
          ? 'home.crisis_modal_said_no'
          : 'home.crisis_modal_said_leave';
    const message = t(messageKey);
    setCrisisSignalBanner(message);
    announceAssertive(message);
  };

  const safeWindowsFormatted = preferences.safeWindows
    .map((w) => `${w.start}–${w.end}`)
    .join(' · ');

  const crisisBlock = (
    <section
      key="crisis-block"
      aria-labelledby="home-crisis-heading"
      className="sinalia-card rounded-2xl border-2 border-border-strong bg-surface p-5 sm:p-6 space-y-4 shadow-sm"
    >
      <div className="flex items-center gap-2.5">
        <ShieldAlert className="w-6 h-6 text-primary shrink-0" aria-hidden="true" />
        <h2 id="home-crisis-heading" className="text-xl font-bold text-text">
          {t('home.crisis_section_title')}
        </h2>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <button
          type="button"
          onClick={() => navigate('/crise')}
          className="min-h-[3.5rem] px-5 py-3.5 rounded-xl bg-primary text-primary-fg font-bold text-base inline-flex items-center justify-center gap-2.5 shadow-sm hover:opacity-95"
        >
          <ShieldAlert className="w-5 h-5 shrink-0" aria-hidden="true" />
          <span>{t('home.crisis_now_cta')}</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setCrisisSignalBanner('');
            setIsCrisisCardOpen(true);
          }}
          className="min-h-[3.5rem] px-5 py-3.5 rounded-xl border-2 border-border-strong bg-surface text-text font-bold text-base inline-flex items-center justify-center gap-2.5 hover:bg-surface-muted"
        >
          <Maximize2 className="w-5 h-5 shrink-0" aria-hidden="true" />
          <span>{t('home.crisis_card_cta')}</span>
        </button>
      </div>
    </section>
  );

  const attentionBlock = (
    <section
      key="attention-block"
      aria-labelledby="home-attention-heading"
      className="sinalia-card rounded-2xl border border-border bg-surface p-5 sm:p-6 space-y-3"
    >
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 id="home-attention-heading" className="text-lg font-bold text-text">
            {t('home.attention_title')}
          </h2>
          {!preferences.pauseModeActive && (
            <p className="text-sm text-text-muted mt-0.5">
              {preferences.remindersEnabled
                ? `${t('home.reminders_windows')} (${safeWindowsFormatted})`
                : t('home.reminders_off')}
            </p>
          )}
        </div>

        <button
          type="button"
          aria-pressed={preferences.pauseModeActive}
          onClick={() => setPauseMode(!preferences.pauseModeActive)}
          className={`min-h-[3rem] px-4 py-2.5 rounded-xl font-semibold inline-flex items-center justify-center gap-2 transition-colors ${
            preferences.pauseModeActive
              ? 'border-2 border-border-strong bg-primary text-primary-fg'
              : 'border border-border bg-surface-muted text-text hover:border-border-strong'
          }`}
        >
          <PauseCircle className="w-5 h-5 shrink-0" aria-hidden="true" />
          <span>{t('home.pause_toggle')}</span>
          {preferences.pauseModeActive && (
            <span aria-hidden="true" className="font-bold">
              ✓
            </span>
          )}
        </button>
      </div>

      {preferences.pauseModeActive && (
        <div
          role="status"
          className="rounded-xl border border-border-strong bg-surface-muted p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
        >
          <p className="text-sm sm:text-base font-medium text-text">
            {t('home.pause_active_banner')}
          </p>
          <button
            type="button"
            onClick={() => setPauseMode(false)}
            className="min-h-[3rem] px-4 py-2 rounded-xl border border-border-strong bg-surface text-text font-semibold inline-flex items-center justify-center gap-2 shrink-0 hover:bg-bg"
          >
            <PlayCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{t('home.pause_deactivate')}</span>
          </button>
        </div>
      )}
    </section>
  );

  const checkinBlock = (
    <section
      key="checkin-block"
      aria-labelledby="home-checkin-heading"
      className="sinalia-card rounded-2xl border border-border bg-surface p-5 sm:p-6 space-y-4"
    >
      <div className="space-y-1">
        <h2 id="home-checkin-heading" className="text-xl font-bold text-text">
          {t('home.checkin_section_title')}
        </h2>
        <p className="text-sm sm:text-base text-text-muted">
          <span className="font-semibold text-text">
            {t('home.checkin_suggested_prefix')}
          </span>{' '}
          {getModeLabel(onboarding.recommendedCheckinMode)}
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <Link
          to="/checkin"
          className="min-h-[3.25rem] px-5 py-3 rounded-xl bg-primary text-primary-fg font-bold text-base inline-flex items-center justify-center gap-2.5 shadow-sm hover:opacity-95"
        >
          <ClipboardCheck className="w-5 h-5 shrink-0" aria-hidden="true" />
          <span>{t('home.checkin_primary_cta')}</span>
        </Link>

        <Link
          to="/checkin?modo=relampago"
          className="min-h-[3.25rem] px-5 py-3 rounded-xl border border-border-strong bg-surface text-text font-semibold text-base inline-flex items-center justify-center gap-2.5 hover:bg-surface-muted"
        >
          <BatteryLow className="w-5 h-5 shrink-0 text-primary" aria-hidden="true" />
          <span>{t('home.checkin_low_battery_cta')}</span>
        </Link>
      </div>

      <div>
        <Link
          to="/historico"
          className="inline-flex items-center gap-2 min-h-[2.75rem] px-2 py-1 rounded-lg text-primary font-semibold underline underline-offset-4"
        >
          <History className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{t('home.checkin_history_link')}</span>
        </Link>
      </div>
    </section>
  );

  const cardsBlock = (
    <section
      key="cards-block"
      aria-labelledby="home-cards-heading"
      className="sinalia-card rounded-2xl border border-border bg-surface p-5 sm:p-6 space-y-4"
    >
      <div className="flex items-center gap-2.5">
        <CreditCard className="w-5 h-5 text-primary shrink-0" aria-hidden="true" />
        <h2 id="home-cards-heading" className="text-xl font-bold text-text">
          {t('home.cards_section_title')}
        </h2>
      </div>

      {pinnedCards.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {pinnedCards.map((card) => {
            const isCopied = copiedCardId === card.id;
            return (
              <article
                key={card.id}
                className="rounded-xl border border-border bg-bg p-4 flex flex-col justify-between gap-4"
              >
                <div className="space-y-2">
                  <h3 className="text-base font-bold text-text">{card.titulo}</h3>
                  <p className="text-sm text-text-muted line-clamp-3 leading-relaxed">
                    {card.mensagemFinalEditada}
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => void handleCopyCard(card)}
                    className={`min-h-[3rem] px-3.5 py-2.5 rounded-xl font-semibold text-sm inline-flex items-center justify-center gap-2 ${
                      isCopied
                        ? 'border-2 border-border-strong bg-primary text-primary-fg'
                        : 'border border-border bg-surface text-text hover:border-border-strong'
                    }`}
                  >
                    {isCopied ? (
                      <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
                    ) : (
                      <Copy className="w-4 h-4 shrink-0" aria-hidden="true" />
                    )}
                    <span>
                      {isCopied
                        ? t('home.card_copied_status')
                        : t('home.card_copy_cta')}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setCounterModalCard(card)}
                    className="min-h-[3rem] px-3.5 py-2.5 rounded-xl border border-border-strong bg-surface text-text font-semibold text-sm inline-flex items-center justify-center gap-2 hover:bg-surface-muted"
                  >
                    <Maximize2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>{t('home.card_show_cta')}</span>
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="rounded-xl border border-border bg-bg p-4 space-y-3">
          <p className="text-base text-text-muted">{t('home.cards_empty')}</p>
          <Link
            to="/cartoes"
            className="min-h-[3rem] px-4 py-2.5 rounded-xl bg-primary text-primary-fg font-semibold inline-flex items-center gap-2"
          >
            <CreditCard className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{t('home.cards_empty_cta')}</span>
          </Link>
        </div>
      )}

      <div>
        <Link
          to="/cartoes"
          className="inline-flex items-center gap-2 min-h-[2.75rem] px-2 py-1 rounded-lg text-primary font-semibold underline underline-offset-4"
        >
          <span>{t('home.cards_view_all_link')}</span>
        </Link>
      </div>
    </section>
  );

  const orderedBlocks = prioritizeCrisisAndCards
    ? [crisisBlock, cardsBlock, attentionBlock, checkinBlock]
    : [attentionBlock, crisisBlock, checkinBlock, cardsBlock];

  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-text">
          {greeting}
        </h1>
        <p className="text-base text-text-muted leading-relaxed">
          {t('home.subtitle')}
        </p>
      </header>

      {/* Faixa explicativa pós-mapeamento (dispensável) */}
      {onboarding.transitionNotice && (
        <div
          role="status"
          className="sinalia-card rounded-2xl border border-border-strong bg-surface-muted p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
        >
          <div className="flex items-start gap-2.5">
            <Sparkles
              className="w-5 h-5 text-primary shrink-0 mt-0.5"
              aria-hidden="true"
            />
            <p className="text-sm sm:text-base text-text leading-relaxed">
              {onboarding.transitionNotice}
            </p>
          </div>
          <button
            type="button"
            onClick={dismissTransitionNotice}
            className="min-h-[3rem] px-3.5 py-2 rounded-xl border border-border bg-surface text-text font-semibold text-sm inline-flex items-center justify-center gap-1.5 shrink-0 hover:border-border-strong"
          >
            <X className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{t('home.dismiss_notice')}</span>
          </button>
        </div>
      )}

      {orderedBlocks}

      {/* Bloco 5 — Biblioteca Segura e Rodapé de Apoio */}
      <section
        aria-labelledby="home-library-heading"
        className="sinalia-card rounded-2xl border border-border bg-surface p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4"
      >
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-primary shrink-0" aria-hidden="true" />
            <h2 id="home-library-heading" className="text-xl font-bold text-text">
              {t('home.library_card_title')}
            </h2>
          </div>
          <p className="text-sm sm:text-base text-text-muted">
            {t('home.library_card_desc')}
          </p>
        </div>

        <Link
          to="/biblioteca"
          className="min-h-[3rem] px-5 py-3 rounded-xl border-2 border-border-strong bg-surface text-text font-bold inline-flex items-center justify-center gap-2 shrink-0 hover:bg-surface-muted"
        >
          <span>{t('home.library_card_cta')}</span>
        </Link>
      </section>

      <footer className="pt-2 border-t border-border flex flex-wrap items-center justify-between gap-3 text-sm text-text-muted">
        <div className="flex flex-wrap items-center gap-4">
          <Link
            to="/inicio"
            className="min-h-[2.75rem] inline-flex items-center font-semibold text-text underline underline-offset-4"
          >
            {t('home.footer_redo_onboarding')}
          </Link>
          <Link
            to="/ajustes#guia"
            className="min-h-[2.75rem] inline-flex items-center font-semibold text-text underline underline-offset-4"
          >
            {t('home.footer_open_guide')}
          </Link>
        </div>

        <span className="px-3 py-1.5 rounded-full border border-border bg-surface text-xs font-semibold text-text">
          {session.mode === 'simulated_account'
            ? t('home.session_badge_simulated')
            : t('home.session_badge_offline')}
        </span>
      </footer>

      {/* Modal Modo Balcão (Cartão de Preferências em Tela Cheia >= 7:1) */}
      <FocusTrapModal
        isOpen={counterModalCard !== null}
        onClose={() => setCounterModalCard(null)}
        title={counterModalCard?.titulo ?? t('home.counter_modal_title')}
        fullscreen
        highContrast
      >
        {counterModalCard && (
          <div className="space-y-6">
            <p className="text-sm text-neutral-300">{t('home.counter_modal_hint')}</p>

            <div className="rounded-2xl border-2 border-white bg-neutral-950 p-6 sm:p-8">
              <p className="text-xl sm:text-2xl font-semibold leading-relaxed text-white whitespace-pre-line">
                {counterModalCard.mensagemFinalEditada}
              </p>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 pt-2">
              <button
                type="button"
                onClick={() => void handleCopyCard(counterModalCard)}
                className="min-h-[3.5rem] px-5 py-3 rounded-xl border-2 border-[#FFD60A] bg-[#FFD60A] text-black font-bold text-base inline-flex items-center justify-center gap-2"
              >
                <Copy className="w-5 h-5 shrink-0" aria-hidden="true" />
                <span>{t('home.card_copy_cta')}</span>
              </button>

              <button
                type="button"
                onClick={() => setCounterModalCard(null)}
                className="min-h-[3.5rem] px-5 py-3 rounded-xl border-2 border-white bg-neutral-900 text-white font-bold text-base inline-flex items-center justify-center gap-2"
              >
                <span>{t('home.counter_modal_close')}</span>
              </button>
            </div>
          </div>
        )}
      </FocusTrapModal>

      {/* Modal Cartão Digital de Crise em Tela Cheia Offline (1 toque, zero cliques intermediários) */}
      <FocusTrapModal
        isOpen={isCrisisCardOpen}
        onClose={() => setIsCrisisCardOpen(false)}
        title={t('home.crisis_modal_title')}
        fullscreen
        highContrast
      >
        <div className="space-y-6">
          <p className="text-base text-neutral-200">
            {t('home.crisis_modal_subtitle')}
          </p>

          {crisisPlan.supportMessage ? (
            <div className="rounded-2xl border-2 border-[#FFD60A] bg-neutral-950 p-5 sm:p-6 space-y-2">
              {crisisPlan.displayName && (
                <p className="text-sm font-bold uppercase tracking-wide text-[#FFD60A]">
                  {crisisPlan.displayName}
                  {crisisPlan.pronouns ? ` (${crisisPlan.pronouns})` : ''}
                </p>
              )}
              <p className="text-xl sm:text-2xl font-bold leading-relaxed text-white">
                {crisisPlan.supportMessage}
              </p>
            </div>
          ) : (
            <p className="text-base text-neutral-200">
              {t('home.crisis_modal_empty_plan')}
            </p>
          )}

          {/* Botões interativos de comunicação sem fala (aria-live="assertive") */}
          <div className="space-y-3">
            <p className="text-sm font-bold uppercase tracking-wide text-neutral-300">
              {t('home.crisis_modal_speak_label')}
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <button
                type="button"
                onClick={() => handleCrisisQuickReply('yes')}
                className="min-h-[3.75rem] px-4 py-3.5 rounded-xl border-2 border-white bg-neutral-900 text-white font-extrabold text-lg hover:border-[#FFD60A]"
              >
                {t('home.crisis_modal_btn_yes')}
              </button>
              <button
                type="button"
                onClick={() => handleCrisisQuickReply('no')}
                className="min-h-[3.75rem] px-4 py-3.5 rounded-xl border-2 border-white bg-neutral-900 text-white font-extrabold text-lg hover:border-[#FFD60A]"
              >
                {t('home.crisis_modal_btn_no')}
              </button>
              <button
                type="button"
                onClick={() => handleCrisisQuickReply('leave')}
                className="min-h-[3.75rem] px-4 py-3.5 rounded-xl border-2 border-[#FFD60A] bg-[#FFD60A] text-black font-extrabold text-lg"
              >
                {t('home.crisis_modal_btn_leave')}
              </button>
            </div>

            {crisisSignalBanner && (
              <div
                role="alert"
                className="rounded-xl border-2 border-[#FFD60A] bg-neutral-900 p-4 text-lg font-extrabold text-[#FFD60A]"
              >
                {crisisSignalBanner}
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {crisisPlan.whatHelps.length > 0 && (
              <div className="rounded-xl border border-white/70 bg-neutral-950 p-4 space-y-2">
                <h3 className="text-base font-bold text-[#FFD60A]">
                  {t('home.crisis_modal_helps_title')}
                </h3>
                <ul className="list-disc pl-5 space-y-1.5 text-sm sm:text-base text-white">
                  {crisisPlan.whatHelps.map((item, idx) => (
                    <li key={idx}>{item}</li>
                  ))}
                </ul>
              </div>
            )}

            {crisisPlan.whatToAvoid.length > 0 && (
              <div className="rounded-xl border border-white/70 bg-neutral-950 p-4 space-y-2">
                <h3 className="text-base font-bold text-[#FFD60A]">
                  {t('home.crisis_modal_avoid_title')}
                </h3>
                <ul className="list-disc pl-5 space-y-1.5 text-sm sm:text-base text-white">
                  {crisisPlan.whatToAvoid.map((item, idx) => (
                    <li key={idx}>{item}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          {crisisPlan.trustedContacts.length > 0 && (
            <div className="rounded-xl border border-white/70 bg-neutral-950 p-4 space-y-2">
              <h3 className="text-base font-bold text-[#FFD60A]">
                {t('home.crisis_modal_contact_title')}
              </h3>
              {crisisPlan.trustedContacts.map((contact, idx) => (
                <div
                  key={idx}
                  className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2"
                >
                  <span className="text-base font-semibold text-white">
                    {contact.name} ({contact.relation}) — {contact.phone}
                  </span>
                  <a
                    href={`tel:${contact.phone}`}
                    className="min-h-[3.5rem] px-4 py-2.5 rounded-xl border-2 border-[#FFD60A] bg-[#FFD60A] text-black font-bold inline-flex items-center justify-center gap-2"
                  >
                    <Phone className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>{contact.phone}</span>
                  </a>
                </div>
              ))}
            </div>
          )}

          {crisisPlan.medicalAlerts && (
            <div className="rounded-xl border border-white/70 bg-neutral-950 p-4 space-y-1">
              <h3 className="text-base font-bold text-[#FFD60A]">
                {t('home.crisis_modal_medical_title')}
              </h3>
              <p className="text-sm sm:text-base text-white">
                {crisisPlan.medicalAlerts}
              </p>
            </div>
          )}

          <div className="flex flex-col sm:flex-row gap-3 pt-2">
            <Link
              to="/crise"
              onClick={() => setIsCrisisCardOpen(false)}
              className="min-h-[3.5rem] px-5 py-3 rounded-xl border-2 border-[#FFD60A] bg-neutral-900 text-[#FFD60A] font-bold inline-flex items-center justify-center"
            >
              {t('home.crisis_modal_open_full')}
            </Link>
            <button
              type="button"
              onClick={() => setIsCrisisCardOpen(false)}
              className="min-h-[3.5rem] px-5 py-3 rounded-xl border-2 border-white bg-neutral-900 text-white font-bold inline-flex items-center justify-center"
            >
              {t('home.crisis_modal_close')}
            </button>
          </div>
        </div>
      </FocusTrapModal>
    </div>
  );
};
