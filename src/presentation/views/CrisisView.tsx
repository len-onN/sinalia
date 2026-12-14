import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  Copy,
  Download,
  ExternalLink,
  Eye,
  HeartHandshake,
  MapPin,
  Maximize2,
  MessageCircle,
  Phone,
  Plus,
  Printer,
  RefreshCw,
  Send,
  Share2,
  ShieldAlert,
  ShieldOff,
  Trash2,
} from 'lucide-react';
import { LIBRARY_CARDS_CATALOG, getLibraryCardById } from '../../domain/data/libraryCardsCatalog';
import type { TrustedContact } from '../../domain/entities/AppState';
import {
  buildPublicCrisisUrl,
  buildWhatsAppSupportUrl,
  MAX_STEP1_CRISIS_CARDS,
  resolveStep1CardIds,
} from '../../domain/services/CrisisPlanService';
import { defaultHistoryAnalyzer } from '../../domain/services/HistoryAnalyzer';
import { exportLockScreenPng } from '../../infrastructure/canvas/LockScreenCanvasExporter';
import { FocusTrapModal } from '../components/a11y/FocusTrapModal';
import { useLiveAnnouncer } from '../components/a11y/LiveAnnouncer';
import { CalmVisualTimer } from '../components/crisis/CalmVisualTimer';
import { CrisisPrintSheetA4 } from '../components/crisis/CrisisPrintSheetA4';
import { OfflineCrisisFullscreen } from '../components/crisis/OfflineCrisisFullscreen';
import { SelectableChip } from '../components/primitives/SelectableChip';
import { usePhoneFormatter } from '../hooks/usePhoneFormatter';
import { useTranslator } from '../hooks/useText';
import { useAppStore } from '../store/useAppStore';

type CrisisTab = 'agora' | 'montar';

const PRESET_WARNING_SIGNAL_KEYS = [
  'checkin.signals.mandibula_tensa',
  'checkin.signals.cabeca_cheia',
  'crisis.setup.default_sign_speech',
  'checkin.signals.fadiga_ocular',
  'checkin.signals.coracao_acelerado',
  'checkin.signals.inquietacao_fisica',
  'checkin.contexts.luz_forte',
  'checkin.contexts.local_barulhento',
] as const;

export const CrisisView: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab: CrisisTab =
    searchParams.get('aba') === 'montar' ? 'montar' : 'agora';

  const t = useTranslator();
  const { announcePolite } = useLiveAnnouncer();
  const formatPhone = usePhoneFormatter();

  const crisisPlan = useAppStore((state) => state.crisisPlan);
  const checkins = useAppStore((state) => state.checkins);
  const libraryFeedback = useAppStore((state) => state.libraryFeedback);
  const reducedMotion = useAppStore((state) => state.preferences.reducedMotion);
  const updateCrisisPlan = useAppStore((state) => state.updateCrisisPlan);
  const rotateCrisisPublicToken = useAppStore(
    (state) => state.rotateCrisisPublicToken,
  );
  const setCrisisTokenActive = useAppStore((state) => state.setCrisisTokenActive);
  const restoreDemoCrisisToken = useAppStore(
    (state) => state.restoreDemoCrisisToken,
  );

  const tabNowRef = useRef<HTMLButtonElement | null>(null);
  const tabSetupRef = useRef<HTMLButtonElement | null>(null);
  const step3HeadingRef = useRef<HTMLHeadingElement | null>(null);

  const [isOfflineCardOpen, setIsOfflineCardOpen] = useState(false);
  const [isRevokeModalOpen, setIsRevokeModalOpen] = useState(false);
  const [showPrintPreview, setShowPrintPreview] = useState(false);
  const [step1LimitWarning, setStep1LimitWarning] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [lastRevokedToken, setLastRevokedToken] = useState<string>('');
  const [savedSectionBadge, setSavedSectionBadge] = useState<
    'block3' | 'block4' | null
  >(null);

  // Rascunhos modulares para os campos de digitação (Blocos 1, 3 e 4)
  const [customWarningInput, setCustomWarningInput] = useState('');
  const [draftContacts, setDraftContacts] = useState<TrustedContact[]>(() =>
    crisisPlan.trustedContacts.length > 0
      ? crisisPlan.trustedContacts.slice(0, 2)
      : [{ name: '', relation: '', phone: '' }],
  );
  const [draftSupportMessage, setDraftSupportMessage] = useState(
    crisisPlan.supportMessage,
  );
  const [draftDisplayName, setDraftDisplayName] = useState(
    crisisPlan.displayName ?? '',
  );
  const [draftPronouns, setDraftPronouns] = useState(crisisPlan.pronouns ?? '');
  const [customHelpInput, setCustomHelpInput] = useState('');
  const [customAvoidInput, setCustomAvoidInput] = useState('');
  const [draftMedicalAlerts, setDraftMedicalAlerts] = useState(
    crisisPlan.medicalAlerts ?? '',
  );

  // Ressincroniza rascunhos caso a persona Alex seja restaurada ou limpa externamente
  useEffect(() => {
    setDraftContacts(
      crisisPlan.trustedContacts.length > 0
        ? crisisPlan.trustedContacts.slice(0, 2)
        : [{ name: '', relation: '', phone: '' }],
    );
    setDraftSupportMessage(crisisPlan.supportMessage);
    setDraftDisplayName(crisisPlan.displayName ?? '');
    setDraftPronouns(crisisPlan.pronouns ?? '');
    setDraftMedicalAlerts(crisisPlan.medicalAlerts ?? '');
  }, [crisisPlan.updatedAt]);

  const origin =
    typeof window !== 'undefined' && window.location?.origin
      ? window.location.origin
      : 'https://sinalia.vercel.app';

  const publicUrl = buildPublicCrisisUrl(origin, crisisPlan.publicToken);

  const defaultHelps = useMemo(
    () => [
      t('public_crisis.helps_default_1'),
      t('public_crisis.helps_default_2'),
      t('public_crisis.helps_default_3'),
      t('public_crisis.helps_default_4'),
    ],
    [t],
  );

  const defaultAvoid = useMemo(
    () => [
      t('public_crisis.avoid_default_1'),
      t('public_crisis.avoid_default_2'),
      t('public_crisis.avoid_default_3'),
    ],
    [t],
  );

  // Sugestões automáticas de sinais de alerta extraídas dos check-ins + predefinições
  const warningSignOptions = useMemo(() => {
    const analysis = defaultHistoryAnalyzer.analyze(checkins, 'all');
    const seen = new Set<string>();
    const result: string[] = [];

    const pushUnique = (label: string) => {
      const trimmed = label.trim();
      if (trimmed && !seen.has(trimmed)) {
        seen.add(trimmed);
        result.push(trimmed);
      }
    };

    for (const item of analysis.topBodySignals) {
      const key = `checkin.signals.${item.code}`;
      const translated = t(key);
      if (translated !== key) {
        pushUnique(translated);
      }
    }

    for (const ctx of analysis.topHighLoadContexts) {
      const key = `checkin.contexts.${ctx.code}`;
      const translated = t(key);
      if (translated !== key) {
        pushUnique(translated);
      }
    }

    for (const existing of crisisPlan.warningSigns) {
      pushUnique(existing);
    }

    for (const presetKey of PRESET_WARNING_SIGNAL_KEYS) {
      pushUnique(t(presetKey));
    }

    return result;
  }, [checkins, crisisPlan.warningSigns, t]);

  const helpsChipOptions = useMemo(() => {
    const set = new Set<string>([...defaultHelps, ...crisisPlan.whatHelps]);
    return Array.from(set);
  }, [defaultHelps, crisisPlan.whatHelps]);

  const avoidChipOptions = useMemo(() => {
    const set = new Set<string>([...defaultAvoid, ...crisisPlan.whatToAvoid]);
    return Array.from(set);
  }, [defaultAvoid, crisisPlan.whatToAvoid]);

  // Cartas resolvidas para o Degrau 1 (forçadas para estilo direto e curto)
  const resolvedStep1Ids = resolveStep1CardIds(crisisPlan.step1CardIds);
  const usingFallbackStep1 = crisisPlan.step1CardIds.length === 0;
  const resolvedStep1Cards = resolvedStep1Ids
    .map((id) => getLibraryCardById(id))
    .filter((c): c is NonNullable<typeof c> => Boolean(c));

  const validTrustedContacts = crisisPlan.trustedContacts.filter(
    (c) => c.name.trim() || c.phone.trim(),
  );

  const switchTab = (nextTab: CrisisTab) => {
    if (nextTab === 'montar') {
      setSearchParams({ aba: 'montar' });
    } else {
      setSearchParams({});
    }
  };

  const handleTabKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>) => {
    if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
      event.preventDefault();
      const nextTab: CrisisTab = activeTab === 'agora' ? 'montar' : 'agora';
      switchTab(nextTab);
      if (nextTab === 'agora') {
        tabNowRef.current?.focus();
      } else {
        tabSetupRef.current?.focus();
      }
    } else if (event.key === 'Home') {
      event.preventDefault();
      switchTab('agora');
      tabNowRef.current?.focus();
    } else if (event.key === 'End') {
      event.preventDefault();
      switchTab('montar');
      tabSetupRef.current?.focus();
    }
  };

  const handleJumpToEmergency = () => {
    const target = step3HeadingRef.current;
    if (!target) return;
    target.scrollIntoView({
      behavior: reducedMotion ? 'auto' : 'smooth',
      block: 'start',
    });
    target.focus();
    announcePolite(t('crisis.topbar.jumped_emergency_status'));
  };

  const handleShareSupportMessage = async () => {
    const textToShare =
      crisisPlan.supportMessage.trim() || t('crisis.offline.context_default');

    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({ text: textToShare });
        return;
      } catch {
        // Fallback silencioso para área de transferência
      }
    }

    if (
      typeof navigator !== 'undefined' &&
      navigator.clipboard &&
      typeof navigator.clipboard.writeText === 'function'
    ) {
      try {
        await navigator.clipboard.writeText(textToShare);
        announcePolite(t('crisis.step2.message_copied_fallback'));
      } catch {
        // Sem bloqueio
      }
    }
  };

  // --- Handlers Modulares da Aba 2 (Montar na Calma) ---
  const handleToggleWarningSign = (label: string) => {
    const exists = crisisPlan.warningSigns.includes(label);
    const next = exists
      ? crisisPlan.warningSigns.filter((item) => item !== label)
      : [...crisisPlan.warningSigns, label];
    updateCrisisPlan({ warningSigns: next });
    announcePolite(t('crisis.setup.saved_status'));
  };

  const handleAddCustomWarningSign = (event: React.FormEvent) => {
    event.preventDefault();
    const trimmed = customWarningInput.trim();
    if (!trimmed) return;
    if (!crisisPlan.warningSigns.includes(trimmed)) {
      updateCrisisPlan({
        warningSigns: [...crisisPlan.warningSigns, trimmed],
      });
      announcePolite(t('crisis.setup.saved_status'));
    }
    setCustomWarningInput('');
  };

  const handleToggleStep1Card = (cardId: string) => {
    const isSelected = crisisPlan.step1CardIds.includes(cardId);
    if (isSelected) {
      setStep1LimitWarning(false);
      updateCrisisPlan({
        step1CardIds: crisisPlan.step1CardIds.filter((id) => id !== cardId),
      });
      announcePolite(t('crisis.setup.saved_status'));
      return;
    }

    if (crisisPlan.step1CardIds.length >= MAX_STEP1_CRISIS_CARDS) {
      setStep1LimitWarning(true);
      announcePolite(t('crisis.setup.block2_limit_notice'));
      return;
    }

    setStep1LimitWarning(false);
    updateCrisisPlan({
      step1CardIds: [...crisisPlan.step1CardIds, cardId],
    });
    announcePolite(t('crisis.setup.saved_status'));
  };

  const handleUpdateContactField = (
    index: number,
    field: keyof TrustedContact,
    value: string,
  ) => {
    setDraftContacts((prev) =>
      prev.map((contact, idx) =>
        idx === index ? { ...contact, [field]: value } : contact,
      ),
    );
  };

  const handleAddSecondContact = () => {
    if (draftContacts.length >= 2) return;
    setDraftContacts((prev) => [...prev, { name: '', relation: '', phone: '' }]);
  };

  const handleRemoveContact = (index: number) => {
    setDraftContacts((prev) => {
      const filtered = prev.filter((_, idx) => idx !== index);
      return filtered.length > 0
        ? filtered
        : [{ name: '', relation: '', phone: '' }];
    });
  };

  const handleSaveBlock3 = (event: React.FormEvent) => {
    event.preventDefault();
    const cleanedContacts = draftContacts
      .map((c) => ({
        name: c.name.trim(),
        relation: c.relation.trim(),
        phone: c.phone.trim(),
      }))
      .filter((c) => c.name || c.phone)
      .slice(0, 2);

    updateCrisisPlan({
      trustedContacts: cleanedContacts,
      supportMessage: draftSupportMessage.trim(),
    });
    setSavedSectionBadge('block3');
    announcePolite(t('crisis.setup.saved_status'));
    window.setTimeout(() => {
      setSavedSectionBadge((cur) => (cur === 'block3' ? null : cur));
    }, 3000);
  };

  const handleToggleHelpsItem = (item: string) => {
    const exists = crisisPlan.whatHelps.includes(item);
    const next = exists
      ? crisisPlan.whatHelps.filter((x) => x !== item)
      : [...crisisPlan.whatHelps, item];
    updateCrisisPlan({ whatHelps: next });
    announcePolite(t('crisis.setup.saved_status'));
  };

  const handleAddCustomHelpsItem = () => {
    const trimmed = customHelpInput.trim();
    if (!trimmed) return;
    if (!crisisPlan.whatHelps.includes(trimmed)) {
      updateCrisisPlan({ whatHelps: [...crisisPlan.whatHelps, trimmed] });
      announcePolite(t('crisis.setup.saved_status'));
    }
    setCustomHelpInput('');
  };

  const handleToggleAvoidItem = (item: string) => {
    const exists = crisisPlan.whatToAvoid.includes(item);
    const next = exists
      ? crisisPlan.whatToAvoid.filter((x) => x !== item)
      : [...crisisPlan.whatToAvoid, item];
    updateCrisisPlan({ whatToAvoid: next });
    announcePolite(t('crisis.setup.saved_status'));
  };

  const handleAddCustomAvoidItem = () => {
    const trimmed = customAvoidInput.trim();
    if (!trimmed) return;
    if (!crisisPlan.whatToAvoid.includes(trimmed)) {
      updateCrisisPlan({ whatToAvoid: [...crisisPlan.whatToAvoid, trimmed] });
      announcePolite(t('crisis.setup.saved_status'));
    }
    setCustomAvoidInput('');
  };

  const handleSaveBlock4 = (event: React.FormEvent) => {
    event.preventDefault();
    updateCrisisPlan({
      displayName: draftDisplayName.trim(),
      pronouns: draftPronouns.trim(),
      medicalAlerts: draftMedicalAlerts.trim(),
    });
    setSavedSectionBadge('block4');
    announcePolite(t('crisis.setup.saved_status'));
    window.setTimeout(() => {
      setSavedSectionBadge((cur) => (cur === 'block4' ? null : cur));
    }, 3000);
  };

  // --- Handlers das 5 Camadas de Contingência ---
  const handlePrintA4 = () => {
    window.print();
  };

  const handleDownloadLockScreenPng = async () => {
    const primaryContact = validTrustedContacts[0];
    const phoneInfo = primaryContact ? formatPhone(primaryContact.phone) : null;
    const holderName = crisisPlan.displayName?.trim();
    const holderPronouns = crisisPlan.pronouns?.trim();
    const holderLine = holderName
      ? `${t('crisis.layer2.canvas_holder_prefix')} ${holderName}${
          holderPronouns ? ` (${holderPronouns})` : ''
        }`
      : undefined;

    const helpsItems =
      crisisPlan.whatHelps.length > 0 ? crisisPlan.whatHelps : defaultHelps;
    const avoidItems =
      crisisPlan.whatToAvoid.length > 0 ? crisisPlan.whatToAvoid : defaultAvoid;

    try {
      await exportLockScreenPng({
        badgeTitle: t('crisis.layer2.canvas_badge'),
        holderLine,
        mutismNotice: t('crisis.layer2.canvas_mutism'),
        helpsHeading: t('public_crisis.helps_title'),
        helpsItems,
        avoidHeading: t('public_crisis.avoid_title'),
        avoidHighlight: avoidItems[0] ?? t('public_crisis.avoid_default_2'),
        contactHeading: t('public_crisis.contacts_title'),
        contactNameRelation: primaryContact
          ? `${primaryContact.name}${
              primaryContact.relation ? ` (${primaryContact.relation})` : ''
            }`
          : undefined,
        contactPhoneFormatted: phoneInfo?.display || undefined,
        contactPhoneSpelled: phoneInfo?.spelled
          ? `${t('public_crisis.phone_spelled_label')} ${phoneInfo.spelled}`
          : undefined,
        noContactFallback: t('crisis.layer2.canvas_no_contact'),
        medicalHeading: t('public_crisis.medical_title'),
        medicalAlerts: crisisPlan.medicalAlerts?.trim() || undefined,
        shortUrlLabel: t('crisis.layer2.canvas_url_label'),
        shortUrl: publicUrl,
        emergencyFooter: t('crisis.layer2.canvas_emergency'),
      });
      announcePolite(t('crisis.layer2.downloaded_status'));
    } catch {
      announcePolite(t('crisis.layer2.download_error'));
    }
  };

  const handleCopyPublicLink = async () => {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(publicUrl);
        setCopiedLink(true);
        announcePolite(t('crisis.layer3.copied_status'));
        window.setTimeout(() => setCopiedLink(false), 3000);
      }
    } catch {
      // Fallback silencioso
    }
  };

  const handleSendPreventiveLink = async () => {
    const shareText = t('crisis.layer3.preventive_share_text', {
      url: publicUrl,
    });
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: t('public_crisis.title'),
          text: shareText,
          url: publicUrl,
        });
        return;
      } catch {
        // Se usuário cancelar ou falhar, abre WhatsApp web/app ou copia
      }
    }

    const primaryContact = validTrustedContacts[0];
    const waUrl = buildWhatsAppSupportUrl(
      primaryContact?.phone ?? '',
      shareText,
    );
    window.open(waUrl, '_blank', 'noopener,noreferrer');
  };

  const handleConfirmRotateToken = () => {
    const { previousToken, newToken } = rotateCrisisPublicToken();
    setLastRevokedToken(previousToken);
    setIsRevokeModalOpen(false);
    announcePolite(
      t('crisis.token.rotated_status', {
        oldToken: previousToken,
        newToken,
      }),
    );
  };

  const handleToggleTokenActive = () => {
    const nextActive = !crisisPlan.tokenActive;
    setCrisisTokenActive(nextActive);
    announcePolite(
      nextActive
        ? t('crisis.token.reactivated_status')
        : t('crisis.token.deactivated_status'),
    );
  };

  const handleRestoreDemoToken = () => {
    if (crisisPlan.publicToken !== 'demo') {
      setLastRevokedToken(crisisPlan.publicToken);
    }
    restoreDemoCrisisToken();
    announcePolite(t('crisis.token.demo_restored_status'));
  };

  const sampleRevokedToken = lastRevokedToken || 'revogado';

  return (
    <div className="space-y-6">
      {/* Folha A4 sempre pronta para @media print */}
      <CrisisPrintSheetA4 crisisPlan={crisisPlan} publicUrl={publicUrl} />

      {/* Interface de tela (oculta durante impressão A4) */}
      <div className="sinalia-screen-only space-y-6">
        <header className="space-y-3">
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-text">
            {t('crisis.title')}
          </h1>
          <p className="text-base text-text-muted leading-relaxed">
            {activeTab === 'agora'
              ? t('crisis.subtitle_now')
              : t('crisis.subtitle_setup')}
          </p>

          {/* Abas acessíveis (role="tablist") */}
          <div
            role="tablist"
            aria-label={t('crisis.tabs_aria')}
            className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1"
          >
            <button
              ref={tabNowRef}
              id="tab-crise-agora"
              type="button"
              role="tab"
              aria-selected={activeTab === 'agora'}
              aria-controls="panel-crise-agora"
              tabIndex={activeTab === 'agora' ? 0 : -1}
              onClick={() => switchTab('agora')}
              onKeyDown={handleTabKeyDown}
              className={`min-h-[3.5rem] px-5 py-3.5 rounded-xl font-bold text-base inline-flex items-center justify-center gap-2.5 transition-colors ${
                activeTab === 'agora'
                  ? 'border-2 border-border-strong bg-primary text-primary-fg shadow-sm'
                  : 'border-2 border-border bg-surface text-text hover:border-border-strong'
              }`}
            >
              <ShieldAlert className="w-5 h-5 shrink-0" aria-hidden="true" />
              <span>{t('crisis.tab_now')}</span>
              {activeTab === 'agora' && <span aria-hidden="true">✓</span>}
            </button>

            <button
              ref={tabSetupRef}
              id="tab-crise-montar"
              type="button"
              role="tab"
              aria-selected={activeTab === 'montar'}
              aria-controls="panel-crise-montar"
              tabIndex={activeTab === 'montar' ? 0 : -1}
              onClick={() => switchTab('montar')}
              onKeyDown={handleTabKeyDown}
              className={`min-h-[3.5rem] px-5 py-3.5 rounded-xl font-bold text-base inline-flex items-center justify-center gap-2.5 transition-colors ${
                activeTab === 'montar'
                  ? 'border-2 border-border-strong bg-primary text-primary-fg shadow-sm'
                  : 'border-2 border-border bg-surface text-text hover:border-border-strong'
              }`}
            >
              <span>{t('crisis.tab_setup')}</span>
              {activeTab === 'montar' && <span aria-hidden="true">✓</span>}
            </button>
          </div>
        </header>

        {/* =====================================================================
            ABA 1: CRISE AGORA (Contraste AAA >= 7:1 · Alvos >= 56x56 px)
            ===================================================================== */}
        {activeTab === 'agora' && (
          <div
            id="panel-crise-agora"
            role="tabpanel"
            aria-labelledby="tab-crise-agora"
            className="space-y-8"
          >
            {/* Faixa Superior Fixa de Acesso Rápido e Salto para Emergência */}
            <div className="sticky top-2 z-20 rounded-2xl border-2 border-border-strong bg-bg p-3.5 sm:p-4 shadow-lg space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Link
                  to="/"
                  className="min-h-[3.5rem] px-4 py-3.5 rounded-xl border-2 border-border bg-surface text-text font-bold text-base inline-flex items-center justify-center gap-2.5"
                >
                  <ArrowLeft className="w-5 h-5 shrink-0" aria-hidden="true" />
                  <span>{t('crisis.topbar.exit_cta')}</span>
                </Link>

                <button
                  type="button"
                  onClick={() => setIsOfflineCardOpen(true)}
                  className="min-h-[3.5rem] px-4 py-3.5 rounded-xl border-2 border-border-strong bg-primary text-primary-fg font-extrabold text-base inline-flex items-center justify-center gap-2.5"
                >
                  <Maximize2 className="w-5 h-5 shrink-0" aria-hidden="true" />
                  <span>{t('crisis.topbar.show_offline_card_cta')}</span>
                </button>
              </div>

              <button
                type="button"
                onClick={handleJumpToEmergency}
                className="w-full min-h-[3.5rem] px-4 py-3.5 rounded-xl border-2 border-danger bg-surface text-text font-extrabold text-base inline-flex items-center justify-center gap-2.5"
              >
                <AlertTriangle
                  className="w-5 h-5 shrink-0 text-danger"
                  aria-hidden="true"
                />
                <span>{t('crisis.topbar.jump_emergency_cta')}</span>
              </button>
            </div>

            {/* DEGRAU 1: Contenção Autônoma */}
            <section
              aria-labelledby="crise-degrau-1"
              className="sinalia-card rounded-2xl border-2 border-border-strong bg-surface p-5 sm:p-6 space-y-5"
            >
              <div className="space-y-1">
                <h2
                  id="crise-degrau-1"
                  className="text-xl sm:text-2xl font-extrabold text-primary"
                >
                  {t('crisis.step1.title')}
                </h2>
                {usingFallbackStep1 && (
                  <p className="text-sm text-text-muted">
                    {t('crisis.step1.fallback_note')}
                  </p>
                )}
              </div>

              <div className="grid grid-cols-1 gap-4">
                {resolvedStep1Cards.map((card) => (
                  <article
                    key={card.id}
                    className="rounded-xl border-2 border-border bg-bg p-5 space-y-2.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="text-lg sm:text-xl font-bold text-text">
                        {t(card.titleKey)}
                      </h3>
                      <span className="px-3 py-1 rounded-full border border-border-strong text-xs font-bold text-primary">
                        {t(card.durationKey)} · {t('crisis.step1.short_style_badge')}
                      </span>
                    </div>
                    {/* Forçado para estilo Direto e Curto no Modo Crise */}
                    <p className="text-base sm:text-lg font-semibold text-text leading-relaxed">
                      {t(card.styleKeys.direto)}
                    </p>
                  </article>
                ))}
              </div>

              <CalmVisualTimer />
            </section>

            {/* DEGRAU 2: Acionar Minha Rede de Apoio (1 toque) */}
            <section
              aria-labelledby="crise-degrau-2"
              className="sinalia-card rounded-2xl border-2 border-border-strong bg-surface p-5 sm:p-6 space-y-5"
            >
              <h2
                id="crise-degrau-2"
                className="text-xl sm:text-2xl font-extrabold text-primary"
              >
                {t('crisis.step2.title')}
              </h2>

              {validTrustedContacts.length > 0 ? (
                <div className="space-y-4">
                  <div className="rounded-xl border border-border bg-bg p-4 space-y-1">
                    <p className="text-xs font-bold uppercase tracking-wider text-text-muted">
                      {t('crisis.step2.message_preview_label')}
                    </p>
                    <p className="text-base font-semibold text-text">
                      {crisisPlan.supportMessage.trim() ||
                        t('crisis.offline.context_default')}
                    </p>
                  </div>

                  {validTrustedContacts.map((contact, idx) => {
                    const phoneInfo = formatPhone(contact.phone);
                    const waUrl = buildWhatsAppSupportUrl(
                      contact.phone,
                      crisisPlan.supportMessage.trim() ||
                        t('crisis.offline.context_default'),
                    );

                    return (
                      <article
                        key={idx}
                        className="rounded-xl border-2 border-border bg-bg p-5 space-y-4"
                      >
                        <div className="space-y-1">
                          <h3 className="text-lg sm:text-xl font-extrabold text-text">
                            {contact.name}
                            {contact.relation ? ` — ${contact.relation}` : ''}
                          </h3>
                          {phoneInfo.display && (
                            <p className="text-lg font-bold text-primary">
                              {phoneInfo.display}
                            </p>
                          )}
                          {phoneInfo.spelled && (
                            <p className="text-sm text-text-muted">
                              <span className="font-bold">
                                {t('crisis.step2.spelled_prefix')}
                              </span>{' '}
                              {phoneInfo.spelled}
                            </p>
                          )}
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <a
                            href={waUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="min-h-[3.5rem] px-5 py-3.5 rounded-xl border-2 border-border-strong bg-primary text-primary-fg font-extrabold text-base inline-flex items-center justify-center gap-2.5"
                          >
                            <Send className="w-5 h-5 shrink-0" aria-hidden="true" />
                            <span>{t('crisis.step2.send_whatsapp_cta')}</span>
                          </a>

                          {phoneInfo.telHref && (
                            <a
                              href={phoneInfo.telHref}
                              aria-label={t('crisis.step2.call_now_aria', {
                                name: contact.name,
                                relation: contact.relation,
                                phone: phoneInfo.display,
                              })}
                              className="min-h-[3.5rem] px-5 py-3.5 rounded-xl border-2 border-border-strong bg-surface text-text font-extrabold text-base inline-flex items-center justify-center gap-2.5"
                            >
                              <Phone className="w-5 h-5 shrink-0" aria-hidden="true" />
                              <span>{t('crisis.step2.call_now_cta')}</span>
                            </a>
                          )}
                        </div>

                        <button
                          type="button"
                          onClick={() => void handleShareSupportMessage()}
                          className="w-full min-h-[3.5rem] px-4 py-3 rounded-xl border border-border bg-surface text-text font-bold text-base inline-flex items-center justify-center gap-2"
                        >
                          <Share2 className="w-5 h-5 shrink-0" aria-hidden="true" />
                          <span>{t('crisis.step2.share_native_cta')}</span>
                        </button>
                      </article>
                    );
                  })}
                </div>
              ) : (
                <div className="rounded-xl border-2 border-border bg-bg p-5 space-y-4">
                  <p className="text-base font-semibold text-text">
                    {t('crisis.step2.empty_contacts')}
                  </p>
                  <button
                    type="button"
                    onClick={() => switchTab('montar')}
                    className="min-h-[3.5rem] px-5 py-3.5 rounded-xl border-2 border-border-strong bg-primary text-primary-fg font-bold text-base inline-flex items-center justify-center gap-2"
                  >
                    <HeartHandshake className="w-5 h-5 shrink-0" aria-hidden="true" />
                    <span>{t('crisis.step2.setup_contacts_cta')}</span>
                  </button>
                </div>
              )}
            </section>

            {/* DEGRAU 3: Emergência Real e Serviços Públicos */}
            <section
              aria-labelledby="crise-degrau-3"
              className="sinalia-card rounded-2xl border-2 border-border-strong bg-surface p-5 sm:p-6 space-y-5"
            >
              <h2
                ref={step3HeadingRef}
                id="crise-degrau-3"
                tabIndex={-1}
                className="text-xl sm:text-2xl font-extrabold text-primary focus:outline-none"
              >
                {t('crisis.step3.title')}
              </h2>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* SAMU 192 */}
                <article className="rounded-xl border-2 border-border bg-bg p-5 flex flex-col justify-between gap-4">
                  <div className="space-y-1.5">
                    <h3 className="text-lg sm:text-xl font-extrabold text-text">
                      {t('crisis.step3.samu_title')}
                    </h3>
                    <p className="text-base text-text leading-relaxed">
                      {t('crisis.step3.samu_desc')}
                    </p>
                  </div>
                  <a
                    href="tel:192"
                    className="min-h-[3.5rem] px-5 py-3.5 rounded-xl border-2 border-border-strong bg-primary text-primary-fg font-extrabold text-base inline-flex items-center justify-center gap-2.5"
                  >
                    <Phone className="w-5 h-5 shrink-0" aria-hidden="true" />
                    <span>{t('crisis.step3.samu_cta')}</span>
                  </a>
                </article>

                {/* Bombeiros 193 */}
                <article className="rounded-xl border-2 border-border bg-bg p-5 flex flex-col justify-between gap-4">
                  <div className="space-y-1.5">
                    <h3 className="text-lg sm:text-xl font-extrabold text-text">
                      {t('crisis.step3.fire_title')}
                    </h3>
                    <p className="text-base text-text leading-relaxed">
                      {t('crisis.step3.fire_desc')}
                    </p>
                  </div>
                  <a
                    href="tel:193"
                    className="min-h-[3.5rem] px-5 py-3.5 rounded-xl border-2 border-border-strong bg-primary text-primary-fg font-extrabold text-base inline-flex items-center justify-center gap-2.5"
                  >
                    <Phone className="w-5 h-5 shrink-0" aria-hidden="true" />
                    <span>{t('crisis.step3.fire_cta')}</span>
                  </a>
                </article>
              </div>

              {/* CVV 188 — Voz e Chat por Texto com Igual Destaque */}
              <article className="rounded-xl border-2 border-border bg-bg p-5 space-y-4">
                <div className="space-y-1">
                  <h3 className="text-lg sm:text-xl font-extrabold text-text">
                    {t('crisis.step3.cvv_title')}
                  </h3>
                  <p className="text-base text-text-muted">
                    {t('crisis.step3.cvv_desc')}
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <a
                    href="tel:188"
                    className="min-h-[3.5rem] px-5 py-3.5 rounded-xl border-2 border-border-strong bg-primary text-primary-fg font-extrabold text-base inline-flex items-center justify-center gap-2.5"
                  >
                    <Phone className="w-5 h-5 shrink-0" aria-hidden="true" />
                    <span>{t('crisis.step3.cvv_call_cta')}</span>
                  </a>

                  <a
                    href="https://cvv.org.br/chat/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[3.5rem] px-5 py-3.5 rounded-xl border-2 border-border-strong bg-primary text-primary-fg font-extrabold text-base inline-flex items-center justify-center gap-2.5"
                  >
                    <MessageCircle className="w-5 h-5 shrink-0" aria-hidden="true" />
                    <span>{t('crisis.step3.cvv_chat_cta')}</span>
                  </a>
                </div>
              </article>

              {/* UPA / CAPS com Nota Clínica Sensorial em Linha */}
              <article className="rounded-xl border-2 border-border bg-bg p-5 space-y-4">
                <div className="space-y-2">
                  <h3 className="text-lg sm:text-xl font-extrabold text-text">
                    {t('crisis.step3.upa_title')}
                  </h3>
                  <p className="text-base text-text leading-relaxed">
                    {t('crisis.step3.upa_sensory_note')}
                  </p>
                </div>

                <a
                  href="https://www.google.com/maps/search/UPA+ou+CAPS+perto+de+mim/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[3.5rem] px-5 py-3.5 rounded-xl border-2 border-border-strong bg-surface text-text font-extrabold text-base inline-flex items-center justify-center gap-2.5"
                >
                  <MapPin className="w-5 h-5 shrink-0" aria-hidden="true" />
                  <span>{t('crisis.step3.upa_cta')}</span>
                  <ExternalLink className="w-4 h-4 shrink-0" aria-hidden="true" />
                </a>
              </article>
            </section>
          </div>
        )}

        {/* =====================================================================
            ABA 2: MONTAR NA CALMA E MATERIAIS PORTÁTEIS (5 Camadas)
            ===================================================================== */}
        {activeTab === 'montar' && (
          <div
            id="panel-crise-montar"
            role="tabpanel"
            aria-labelledby="tab-crise-montar"
            className="space-y-6"
          >
            {/* BLOCO 1: Meus sinais de alerta */}
            <section
              aria-labelledby="setup-block1-heading"
              className="sinalia-card rounded-2xl border border-border bg-surface p-5 sm:p-6 space-y-4"
            >
              <div className="space-y-1">
                <h2 id="setup-block1-heading" className="text-xl font-bold text-text">
                  {t('crisis.setup.block1_title')}
                </h2>
                <p className="text-sm sm:text-base text-text-muted">
                  {t('crisis.setup.block1_desc')}
                </p>
              </div>

              <fieldset className="space-y-3">
                <legend className="text-sm font-semibold text-text">
                  {t('crisis.setup.block1_from_checkins')}
                </legend>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {warningSignOptions.map((sign) => (
                    <SelectableChip
                      key={sign}
                      label={sign}
                      selected={crisisPlan.warningSigns.includes(sign)}
                      onToggle={() => handleToggleWarningSign(sign)}
                    />
                  ))}
                </div>
              </fieldset>

              <form
                onSubmit={handleAddCustomWarningSign}
                className="flex flex-col sm:flex-row sm:items-end gap-3 pt-1"
              >
                <div className="flex-1 min-w-0 space-y-1.5">
                  <label
                    htmlFor="crisis-custom-warning"
                    className="block text-sm font-semibold text-text"
                  >
                    {t('crisis.setup.block1_custom_label')}
                  </label>
                  <input
                    id="crisis-custom-warning"
                    type="text"
                    value={customWarningInput}
                    onChange={(e) => setCustomWarningInput(e.target.value)}
                    placeholder={t('crisis.setup.block1_custom_placeholder')}
                    className="w-full min-h-[3rem] px-3.5 py-2.5 rounded-xl border border-border bg-bg text-text text-base"
                  />
                </div>
                <button
                  type="submit"
                  className="min-h-[3rem] px-4 py-2.5 rounded-xl border-2 border-border-strong bg-surface text-text font-semibold inline-flex items-center justify-center gap-2 shrink-0 hover:bg-surface-muted"
                >
                  <Plus className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{t('crisis.setup.block1_add_cta')}</span>
                </button>
              </form>
            </section>

            {/* BLOCO 2: Cartões do Degrau 1 */}
            <section
              aria-labelledby="setup-block2-heading"
              className="sinalia-card rounded-2xl border border-border bg-surface p-5 sm:p-6 space-y-4"
            >
              <div className="space-y-1">
                <h2 id="setup-block2-heading" className="text-xl font-bold text-text">
                  {t('crisis.setup.block2_title')}
                </h2>
                <p className="text-sm sm:text-base text-text-muted">
                  {t('crisis.setup.block2_desc')}
                </p>
              </div>

              <p className="text-sm font-bold text-primary">
                {t('crisis.setup.block2_selected_count', {
                  count: crisisPlan.step1CardIds.length,
                })}
              </p>

              {step1LimitWarning && (
                <div
                  role="status"
                  className="rounded-xl border-2 border-border-strong bg-surface-muted p-3.5 text-sm font-semibold text-text"
                >
                  {t('crisis.setup.block2_limit_notice')}
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {LIBRARY_CARDS_CATALOG.map((card) => {
                  const isSelected = crisisPlan.step1CardIds.includes(card.id);
                  const markedHelped =
                    libraryFeedback[card.id]?.rating === 'ajudou';
                  const desc = markedHelped
                    ? `${t(card.durationKey)} · ${t('crisis.setup.block2_helped_badge')}`
                    : t(card.durationKey);

                  return (
                    <SelectableChip
                      key={card.id}
                      label={t(card.titleKey)}
                      description={desc}
                      selected={isSelected}
                      onToggle={() => handleToggleStep1Card(card.id)}
                    />
                  );
                })}
              </div>
            </section>

            {/* BLOCO 3: Rede de apoio (até 2 contatos + mensagem pronta) */}
            <section
              aria-labelledby="setup-block3-heading"
              className="sinalia-card rounded-2xl border border-border bg-surface p-5 sm:p-6 space-y-4"
            >
              <div className="space-y-1">
                <h2 id="setup-block3-heading" className="text-xl font-bold text-text">
                  {t('crisis.setup.block3_title')}
                </h2>
                <p className="text-sm sm:text-base text-text-muted">
                  {t('crisis.setup.block3_desc')}
                </p>
              </div>

              <form onSubmit={handleSaveBlock3} className="space-y-5">
                <div className="space-y-4">
                  {draftContacts.map((contact, idx) => (
                    <div
                      key={idx}
                      className="rounded-xl border border-border bg-bg p-4 space-y-3"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="text-base font-bold text-text">
                          {t('crisis.setup.contact_slot_title', {
                            number: idx + 1,
                          })}
                        </h3>

                        {(draftContacts.length > 1 ||
                          contact.name.trim() ||
                          contact.phone.trim()) && (
                          <button
                            type="button"
                            onClick={() => handleRemoveContact(idx)}
                            className="min-h-[3rem] px-3 py-2 rounded-xl border border-border bg-surface text-danger font-semibold text-sm inline-flex items-center gap-1.5"
                          >
                            <Trash2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                            <span>{t('crisis.setup.remove_contact_cta')}</span>
                          </button>
                        )}
                      </div>

                      <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
                        <div className="space-y-1">
                          <label
                            htmlFor={`contact-name-${idx}`}
                            className="block text-sm font-semibold text-text"
                          >
                            {t('crisis.setup.contact_name_label')}
                          </label>
                          <input
                            id={`contact-name-${idx}`}
                            type="text"
                            value={contact.name}
                            onChange={(e) =>
                              handleUpdateContactField(idx, 'name', e.target.value)
                            }
                            placeholder={t('crisis.setup.contact_name_placeholder')}
                            className="w-full min-h-[3rem] px-3.5 py-2.5 rounded-xl border border-border bg-surface text-text text-base"
                          />
                        </div>

                        <div className="space-y-1">
                          <label
                            htmlFor={`contact-relation-${idx}`}
                            className="block text-sm font-semibold text-text"
                          >
                            {t('crisis.setup.contact_relation_label')}
                          </label>
                          <input
                            id={`contact-relation-${idx}`}
                            type="text"
                            value={contact.relation}
                            onChange={(e) =>
                              handleUpdateContactField(
                                idx,
                                'relation',
                                e.target.value,
                              )
                            }
                            placeholder={t(
                              'crisis.setup.contact_relation_placeholder',
                            )}
                            className="w-full min-h-[3rem] px-3.5 py-2.5 rounded-xl border border-border bg-surface text-text text-base"
                          />
                        </div>

                        <div className="space-y-1">
                          <label
                            htmlFor={`contact-phone-${idx}`}
                            className="block text-sm font-semibold text-text"
                          >
                            {t('crisis.setup.contact_phone_label')}
                          </label>
                          <input
                            id={`contact-phone-${idx}`}
                            type="tel"
                            value={contact.phone}
                            onChange={(e) =>
                              handleUpdateContactField(idx, 'phone', e.target.value)
                            }
                            placeholder={t('crisis.setup.contact_phone_placeholder')}
                            className="w-full min-h-[3rem] px-3.5 py-2.5 rounded-xl border border-border bg-surface text-text text-base"
                          />
                        </div>
                      </div>
                    </div>
                  ))}

                  {draftContacts.length < 2 && (
                    <button
                      type="button"
                      onClick={handleAddSecondContact}
                      className="min-h-[3rem] px-4 py-2.5 rounded-xl border border-border-strong bg-surface text-text font-semibold inline-flex items-center gap-2 hover:bg-surface-muted"
                    >
                      <Plus className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>{t('crisis.setup.add_second_contact_cta')}</span>
                    </button>
                  )}
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="crisis-support-message"
                    className="block text-sm font-semibold text-text"
                  >
                    {t('crisis.setup.support_message_label')}
                  </label>
                  <textarea
                    id="crisis-support-message"
                    rows={3}
                    value={draftSupportMessage}
                    onChange={(e) => setDraftSupportMessage(e.target.value)}
                    placeholder={t('crisis.setup.support_message_placeholder')}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-bg text-text text-base leading-relaxed"
                  />
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="submit"
                    className="min-h-[3rem] px-5 py-3 rounded-xl bg-primary text-primary-fg font-bold text-base inline-flex items-center gap-2"
                  >
                    <Check className="w-5 h-5 shrink-0" aria-hidden="true" />
                    <span>{t('crisis.setup.save_block3_cta')}</span>
                  </button>

                  {savedSectionBadge === 'block3' && (
                    <span
                      role="status"
                      className="text-sm font-semibold text-primary"
                    >
                      <span aria-hidden="true">✓ </span>
                      {t('crisis.setup.saved_status')}
                    </span>
                  )}
                </div>
              </form>
            </section>

            {/* BLOCO 4: Dados do Cartão Portátil e Página Pública */}
            <section
              aria-labelledby="setup-block4-heading"
              className="sinalia-card rounded-2xl border border-border bg-surface p-5 sm:p-6 space-y-5"
            >
              <div className="space-y-1">
                <h2 id="setup-block4-heading" className="text-xl font-bold text-text">
                  {t('crisis.setup.block4_title')}
                </h2>
                <p className="text-sm sm:text-base text-text-muted">
                  {t('crisis.setup.block4_desc')}
                </p>
              </div>

              <form onSubmit={handleSaveBlock4} className="space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label
                      htmlFor="crisis-display-name"
                      className="block text-sm font-semibold text-text"
                    >
                      {t('crisis.setup.display_name_label')}
                    </label>
                    <input
                      id="crisis-display-name"
                      type="text"
                      value={draftDisplayName}
                      onChange={(e) => setDraftDisplayName(e.target.value)}
                      placeholder={t('crisis.setup.display_name_placeholder')}
                      className="w-full min-h-[3rem] px-3.5 py-2.5 rounded-xl border border-border bg-bg text-text text-base"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor="crisis-pronouns"
                      className="block text-sm font-semibold text-text"
                    >
                      {t('crisis.setup.pronouns_label')}
                    </label>
                    <input
                      id="crisis-pronouns"
                      type="text"
                      value={draftPronouns}
                      onChange={(e) => setDraftPronouns(e.target.value)}
                      placeholder={t('crisis.setup.pronouns_placeholder')}
                      className="w-full min-h-[3rem] px-3.5 py-2.5 rounded-xl border border-border bg-bg text-text text-base"
                    />
                  </div>
                </div>

                {/* Chips editáveis: O que AJUDA agora */}
                <fieldset className="space-y-3">
                  <legend className="text-sm font-bold text-text">
                    {t('crisis.setup.helps_legend')}
                  </legend>
                  <div className="grid grid-cols-1 gap-2">
                    {helpsChipOptions.map((item) => (
                      <SelectableChip
                        key={item}
                        label={item}
                        selected={crisisPlan.whatHelps.includes(item)}
                        onToggle={() => handleToggleHelpsItem(item)}
                      />
                    ))}
                  </div>
                  <div className="flex flex-col sm:flex-row sm:items-end gap-2.5 pt-1">
                    <div className="flex-1 min-w-0 space-y-1">
                      <label
                        htmlFor="crisis-custom-help"
                        className="block text-xs font-semibold text-text-muted"
                      >
                        {t('crisis.setup.helps_custom_label')}
                      </label>
                      <input
                        id="crisis-custom-help"
                        type="text"
                        value={customHelpInput}
                        onChange={(e) => setCustomHelpInput(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleAddCustomHelpsItem();
                          }
                        }}
                        placeholder={t('crisis.setup.custom_item_placeholder')}
                        className="w-full min-h-[3rem] px-3.5 py-2 rounded-xl border border-border bg-bg text-text text-base"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={handleAddCustomHelpsItem}
                      className="min-h-[3rem] px-4 py-2 rounded-xl border border-border-strong bg-surface text-text font-semibold inline-flex items-center justify-center gap-1.5 shrink-0"
                    >
                      <Plus className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>{t('crisis.setup.add_item_cta')}</span>
                    </button>
                  </div>
                </fieldset>

                {/* Chips editáveis: O que EVITAR */}
                <fieldset className="space-y-3">
                  <legend className="text-sm font-bold text-text">
                    {t('crisis.setup.avoid_legend')}
                  </legend>
                  <div className="grid grid-cols-1 gap-2">
                    {avoidChipOptions.map((item) => (
                      <SelectableChip
                        key={item}
                        label={item}
                        selected={crisisPlan.whatToAvoid.includes(item)}
                        onToggle={() => handleToggleAvoidItem(item)}
                      />
                    ))}
                  </div>
                  <div className="flex flex-col sm:flex-row sm:items-end gap-2.5 pt-1">
                    <div className="flex-1 min-w-0 space-y-1">
                      <label
                        htmlFor="crisis-custom-avoid"
                        className="block text-xs font-semibold text-text-muted"
                      >
                        {t('crisis.setup.avoid_custom_label')}
                      </label>
                      <input
                        id="crisis-custom-avoid"
                        type="text"
                        value={customAvoidInput}
                        onChange={(e) => setCustomAvoidInput(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleAddCustomAvoidItem();
                          }
                        }}
                        placeholder={t('crisis.setup.custom_item_placeholder')}
                        className="w-full min-h-[3rem] px-3.5 py-2 rounded-xl border border-border bg-bg text-text text-base"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={handleAddCustomAvoidItem}
                      className="min-h-[3rem] px-4 py-2 rounded-xl border border-border-strong bg-surface text-text font-semibold inline-flex items-center justify-center gap-1.5 shrink-0"
                    >
                      <Plus className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>{t('crisis.setup.add_item_cta')}</span>
                    </button>
                  </div>
                </fieldset>

                {/* Alertas médicos críticos com aviso LGPD direto em linha */}
                <div className="space-y-1.5">
                  <label
                    htmlFor="crisis-medical-alerts"
                    className="block text-sm font-semibold text-text"
                  >
                    {t('crisis.setup.medical_label')}
                  </label>
                  <p
                    id="crisis-medical-privacy-note"
                    className="text-sm font-bold text-primary"
                  >
                    {t('crisis.setup.medical_privacy_warning')}
                  </p>
                  <textarea
                    id="crisis-medical-alerts"
                    aria-describedby="crisis-medical-privacy-note"
                    rows={2}
                    value={draftMedicalAlerts}
                    onChange={(e) => setDraftMedicalAlerts(e.target.value)}
                    placeholder={t('crisis.setup.medical_placeholder')}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-bg text-text text-base"
                  />
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="submit"
                    className="min-h-[3rem] px-5 py-3 rounded-xl bg-primary text-primary-fg font-bold text-base inline-flex items-center gap-2"
                  >
                    <Check className="w-5 h-5 shrink-0" aria-hidden="true" />
                    <span>{t('crisis.setup.save_block4_cta')}</span>
                  </button>

                  {savedSectionBadge === 'block4' && (
                    <span
                      role="status"
                      className="text-sm font-semibold text-primary"
                    >
                      <span aria-hidden="true">✓ </span>
                      {t('crisis.setup.saved_status')}
                    </span>
                  )}
                </div>
              </form>
            </section>

            {/* BLOCO 5: Central das 5 Camadas de Contingência e Controle do Token */}
            <section
              aria-labelledby="setup-block5-heading"
              className="sinalia-card rounded-2xl border-2 border-border-strong bg-surface p-5 sm:p-6 space-y-6"
            >
              <div className="space-y-1">
                <h2 id="setup-block5-heading" className="text-xl font-bold text-text">
                  {t('crisis.setup.block5_title')}
                </h2>
                <p className="text-sm sm:text-base text-text-muted">
                  {t('crisis.setup.block5_desc')}
                </p>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {/* Camada 1 — Folha A4 Física */}
                <article className="rounded-xl border border-border bg-bg p-4 flex flex-col justify-between gap-4">
                  <div className="space-y-1.5">
                    <h3 className="text-base font-bold text-text">
                      {t('crisis.layer1.title')}
                    </h3>
                    <p className="text-sm text-text-muted leading-relaxed">
                      {t('crisis.layer1.desc')}
                    </p>
                  </div>
                  <div className="flex flex-col gap-2">
                    <button
                      type="button"
                      onClick={handlePrintA4}
                      className="min-h-[3.25rem] px-4 py-2.5 rounded-xl bg-primary text-primary-fg font-bold text-base inline-flex items-center justify-center gap-2"
                    >
                      <Printer className="w-5 h-5 shrink-0" aria-hidden="true" />
                      <span>{t('crisis.layer1.print_cta')}</span>
                    </button>
                    <button
                      type="button"
                      aria-expanded={showPrintPreview}
                      onClick={() => setShowPrintPreview((prev) => !prev)}
                      className="min-h-[3rem] px-4 py-2 rounded-xl border border-border-strong bg-surface text-text font-semibold text-sm inline-flex items-center justify-center gap-2"
                    >
                      <Eye className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>
                        {showPrintPreview
                          ? t('crisis.layer1.toggle_preview_hide')
                          : t('crisis.layer1.toggle_preview_show')}
                      </span>
                    </button>
                  </div>
                </article>

                {/* Camada 2 — Tela de Bloqueio PNG 1080x1920 */}
                <article className="rounded-xl border border-border bg-bg p-4 flex flex-col justify-between gap-4">
                  <div className="space-y-1.5">
                    <h3 className="text-base font-bold text-text">
                      {t('crisis.layer2.title')}
                    </h3>
                    <p className="text-sm text-text-muted leading-relaxed">
                      {t('crisis.layer2.desc')}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleDownloadLockScreenPng()}
                    className="min-h-[3.25rem] px-4 py-2.5 rounded-xl bg-primary text-primary-fg font-bold text-base inline-flex items-center justify-center gap-2"
                  >
                    <Download className="w-5 h-5 shrink-0" aria-hidden="true" />
                    <span>{t('crisis.layer2.download_cta')}</span>
                  </button>
                </article>

                {/* Camada 3 — Link Curto Digitável + Envio Preventivo */}
                <article className="rounded-xl border border-border bg-bg p-4 flex flex-col justify-between gap-4">
                  <div className="space-y-2">
                    <h3 className="text-base font-bold text-text">
                      {t('crisis.layer3.title')}
                    </h3>
                    <p className="text-sm text-text-muted leading-relaxed">
                      {t('crisis.layer3.desc')}
                    </p>
                    <p className="px-3 py-2 rounded-lg border border-border bg-surface text-sm font-bold text-primary break-all">
                      {publicUrl}
                    </p>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => void handleCopyPublicLink()}
                      className="min-h-[3.25rem] px-3.5 py-2.5 rounded-xl border-2 border-border-strong bg-surface text-text font-bold text-sm inline-flex items-center justify-center gap-2"
                    >
                      {copiedLink ? (
                        <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
                      ) : (
                        <Copy className="w-4 h-4 shrink-0" aria-hidden="true" />
                      )}
                      <span>
                        {copiedLink
                          ? t('crisis.layer3.copied_status')
                          : t('crisis.layer3.copy_cta')}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => void handleSendPreventiveLink()}
                      className="min-h-[3.25rem] px-3.5 py-2.5 rounded-xl bg-primary text-primary-fg font-bold text-sm inline-flex items-center justify-center gap-2"
                    >
                      <Share2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>{t('crisis.layer3.send_before_cta')}</span>
                    </button>
                  </div>
                </article>

                {/* Camada 4 — Cartão Digital no App (Sem Internet) */}
                <article className="rounded-xl border border-border bg-bg p-4 flex flex-col justify-between gap-4">
                  <div className="space-y-1.5">
                    <h3 className="text-base font-bold text-text">
                      {t('crisis.layer4.title')}
                    </h3>
                    <p className="text-sm text-text-muted leading-relaxed">
                      {t('crisis.layer4.desc')}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setIsOfflineCardOpen(true)}
                    className="min-h-[3.25rem] px-4 py-2.5 rounded-xl border-2 border-border-strong bg-surface text-text font-bold text-base inline-flex items-center justify-center gap-2 hover:bg-surface-muted"
                  >
                    <Maximize2 className="w-5 h-5 shrink-0" aria-hidden="true" />
                    <span>{t('crisis.layer4.open_cta')}</span>
                  </button>
                </article>
              </div>

              {/* Prévia na tela da Folha A4 (quando solicitada) */}
              {showPrintPreview && (
                <CrisisPrintSheetA4
                  crisisPlan={crisisPlan}
                  publicUrl={publicUrl}
                  visibleOnScreen
                />
              )}

              {/* Camada 5 — QR Code Otimizado de Baixa Densidade (Nível M) */}
              <article className="rounded-2xl border-2 border-border bg-bg p-5 space-y-4">
                <div className="space-y-1">
                  <h3 className="text-lg font-bold text-text">
                    {t('crisis.layer5.title')}
                  </h3>
                  <p className="text-sm text-text-muted">
                    {t('crisis.layer5.desc')}
                  </p>
                </div>

                {crisisPlan.tokenActive ? (
                  <div className="flex flex-col sm:flex-row items-center gap-6">
                    <div
                      role="img"
                      aria-label={t('crisis.layer5.qr_aria', { url: publicUrl })}
                      className="p-4 rounded-2xl bg-white border-2 border-black shrink-0"
                    >
                      <QRCodeSVG
                        value={publicUrl}
                        size={176}
                        level="M"
                        marginSize={4}
                        bgColor="#FFFFFF"
                        fgColor="#000000"
                      />
                    </div>

                    <div className="space-y-2 text-center sm:text-left min-w-0">
                      <p className="text-base font-bold text-text">
                        {t('crisis.layer5.qr_caption')}
                      </p>
                      <p className="text-lg font-extrabold text-primary break-all">
                        {publicUrl}
                      </p>
                    </div>
                  </div>
                ) : (
                  <div
                    role="status"
                    className="rounded-xl border-2 border-border-strong bg-surface p-4 text-base font-bold text-text"
                  >
                    {t('crisis.layer5.inactive_badge')}
                  </div>
                )}
              </article>

              {/* Controle de Privacidade do Token (LGPD) */}
              <div className="rounded-2xl border border-border bg-bg p-5 space-y-4">
                <div className="space-y-1">
                  <h3 className="text-lg font-bold text-text">
                    {t('crisis.token.heading')}
                  </h3>
                  <p className="text-sm font-semibold text-primary break-all">
                    {crisisPlan.tokenActive
                      ? t('crisis.token.status_active', { url: publicUrl })
                      : t('crisis.token.status_revoked')}
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <Link
                    to={`/crise/${crisisPlan.publicToken}`}
                    className="min-h-[3.25rem] px-4 py-2.5 rounded-xl bg-primary text-primary-fg font-bold text-base inline-flex items-center justify-center gap-2"
                  >
                    <ExternalLink className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>{t('crisis.token.view_public_cta')}</span>
                  </Link>

                  <button
                    type="button"
                    onClick={() => setIsRevokeModalOpen(true)}
                    className="min-h-[3.25rem] px-4 py-2.5 rounded-xl border-2 border-danger bg-surface text-danger font-bold text-base inline-flex items-center justify-center gap-2 hover:bg-surface-muted"
                  >
                    <RefreshCw className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>{t('crisis.token.revoke_rotate_cta')}</span>
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <button
                    type="button"
                    onClick={handleToggleTokenActive}
                    className="min-h-[3rem] px-4 py-2 rounded-xl border border-border-strong bg-surface text-text font-semibold text-sm inline-flex items-center gap-2"
                  >
                    <ShieldOff className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>
                      {crisisPlan.tokenActive
                        ? t('crisis.token.deactivate_only_cta')
                        : t('crisis.token.reactivate_cta')}
                    </span>
                  </button>

                  <Link
                    to={`/crise/${sampleRevokedToken}`}
                    className="min-h-[3rem] px-4 py-2 rounded-xl border border-border bg-surface text-text font-semibold text-sm inline-flex items-center gap-2 hover:border-border-strong"
                  >
                    <Eye className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>
                      {t('crisis.token.test_revoked_link_cta', {
                        token: `/crise/${sampleRevokedToken}`,
                      })}
                    </span>
                  </Link>

                  {crisisPlan.publicToken !== 'demo' && (
                    <button
                      type="button"
                      onClick={handleRestoreDemoToken}
                      className="min-h-[3rem] px-4 py-2 rounded-xl border border-border bg-surface text-primary font-semibold text-sm inline-flex items-center gap-2 hover:border-border-strong"
                    >
                      <span>{t('crisis.token.restore_demo_cta')}</span>
                    </button>
                  )}
                </div>
              </div>
            </section>
          </div>
        )}

        {/* Camada 4 — Cartão Digital em Tela Cheia (Sem Internet) */}
        <OfflineCrisisFullscreen
          isOpen={isOfflineCardOpen}
          onClose={() => setIsOfflineCardOpen(false)}
          crisisPlan={crisisPlan}
        />

        {/* Modal de Confirmação de Revogação e Rotação do Token Público */}
        <FocusTrapModal
          isOpen={isRevokeModalOpen}
          onClose={() => setIsRevokeModalOpen(false)}
          title={t('crisis.token.modal_title')}
        >
          <div className="space-y-5">
            <p className="text-base text-text leading-relaxed">
              {t('crisis.token.modal_body', { url: publicUrl })}
            </p>

            <div className="flex flex-col sm:flex-row gap-3">
              <button
                type="button"
                onClick={handleConfirmRotateToken}
                className="min-h-[3.25rem] px-5 py-3 rounded-xl bg-danger text-danger-fg font-bold text-base inline-flex items-center justify-center gap-2"
              >
                <RefreshCw className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{t('crisis.token.modal_confirm_cta')}</span>
              </button>

              <button
                type="button"
                onClick={() => setIsRevokeModalOpen(false)}
                className="min-h-[3.25rem] px-5 py-3 rounded-xl border border-border-strong bg-surface text-text font-semibold text-base inline-flex items-center justify-center"
              >
                {t('crisis.token.modal_cancel_cta')}
              </button>
            </div>
          </div>
        </FocusTrapModal>
      </div>
    </div>
  );
};
