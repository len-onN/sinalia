import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, FastForward } from 'lucide-react';
import type { CommunicationStyle, NeedCardId } from '../../domain/entities/AppState';
import { SegmentedScale } from '../components/primitives/SegmentedScale';
import { SelectableChip } from '../components/primitives/SelectableChip';
import { useTranslator } from '../hooks/useText';
import { useAppStore } from '../store/useAppStore';

export const OnboardingView: React.FC = () => {
  const navigate = useNavigate();
  const t = useTranslator();

  const currentOnboarding = useAppStore((state) => state.onboarding);
  const currentStyle = useAppStore((state) => state.preferences.communicationStyle);
  const applyOnboarding = useAppStore((state) => state.applyOnboarding);
  const skipOnboarding = useAppStore((state) => state.skipOnboarding);

  const [selectedNeeds, setSelectedNeeds] = useState<NeedCardId[]>(
    currentOnboarding.selectedNeeds,
  );
  const [communicationStyle, setCommunicationStyle] =
    useState<CommunicationStyle>(currentStyle);
  const [openGuideBeforeStart, setOpenGuideBeforeStart] = useState(false);

  const toggleNeed = (id: NeedCardId) => {
    setSelectedNeeds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const buildTransitionNotice = (needs: NeedCardId[]): string => {
    if (needs.includes('crisis_cards')) {
      return t('onboarding.notice_crisis_cards');
    }
    if (needs.includes('body_first')) {
      return t('onboarding.notice_body_first');
    }
    if (needs.includes('masking')) {
      return t('onboarding.notice_masking');
    }
    if (needs.includes('sensory')) {
      return t('onboarding.notice_sensory');
    }
    if (needs.includes('low_demand')) {
      return t('onboarding.notice_low_demand');
    }
    return t('onboarding.notice_default');
  };

  const handleSkip = () => {
    skipOnboarding();
    navigate('/');
  };

  const handleApply = () => {
    const notice = buildTransitionNotice(selectedNeeds);
    applyOnboarding({
      selectedNeeds,
      communicationStyle,
      transitionNotice: notice,
    });
    if (openGuideBeforeStart) {
      navigate('/ajustes#guia');
    } else {
      navigate('/');
    }
  };

  const needCards: Array<{ id: NeedCardId; title: string; hint: string }> = [
    {
      id: 'masking',
      title: t('onboarding.need_masking_title'),
      hint: t('onboarding.need_masking_hint'),
    },
    {
      id: 'body_first',
      title: t('onboarding.need_body_first_title'),
      hint: t('onboarding.need_body_first_hint'),
    },
    {
      id: 'sensory',
      title: t('onboarding.need_sensory_title'),
      hint: t('onboarding.need_sensory_hint'),
    },
    {
      id: 'crisis_cards',
      title: t('onboarding.need_crisis_cards_title'),
      hint: t('onboarding.need_crisis_cards_hint'),
    },
    {
      id: 'low_demand',
      title: t('onboarding.need_low_demand_title'),
      hint: t('onboarding.need_low_demand_hint'),
    },
  ];

  const styleOptions: Array<{
    value: CommunicationStyle;
    label: string;
    description: string;
  }> = [
    {
      value: 'direto',
      label: t('onboarding.style_direto_title'),
      description: t('onboarding.style_direto_desc'),
    },
    {
      value: 'tecnico',
      label: t('onboarding.style_tecnico_title'),
      description: t('onboarding.style_tecnico_desc'),
    },
    {
      value: 'tatil',
      label: t('onboarding.style_tatil_title'),
      description: t('onboarding.style_tatil_desc'),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex justify-end">
        <button
          type="button"
          onClick={handleSkip}
          className="min-h-[3rem] px-4 py-2.5 rounded-xl border border-border bg-surface text-text font-semibold inline-flex items-center gap-2 hover:border-border-strong"
        >
          <FastForward className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{t('onboarding.skip_button')}</span>
        </button>
      </div>

      <header className="space-y-2">
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-text">
          {t('onboarding.title')}
        </h1>
        <p className="text-base text-text-muted leading-relaxed">
          {t('onboarding.subtitle')}
        </p>
      </header>

      {/* Bloco 1 — 5 Cartões Selecionáveis */}
      <section
        aria-labelledby="onboarding-needs-heading"
        className="sinalia-card rounded-2xl border border-border bg-surface p-5 sm:p-6 space-y-3"
      >
        <h2 id="onboarding-needs-heading" className="text-xl font-bold text-text">
          {t('onboarding.needs_section_title')}
        </h2>
        <div className="space-y-3">
          {needCards.map((card) => (
            <SelectableChip
              key={card.id}
              label={card.title}
              description={card.hint}
              selected={selectedNeeds.includes(card.id)}
              onToggle={() => toggleNeed(card.id)}
              showBadgeText
            />
          ))}
        </div>
      </section>

      {/* Bloco 2 — Estilo de leitura */}
      <section className="sinalia-card rounded-2xl border border-border bg-surface p-5 sm:p-6">
        <SegmentedScale<CommunicationStyle>
          legend={t('onboarding.style_legend')}
          options={styleOptions}
          value={communicationStyle}
          onChange={setCommunicationStyle}
          columnsClassName="grid-cols-1 lg:grid-cols-3"
        />
      </section>

      {/* Bloco 3 — Guia opcional (sem bloqueio) */}
      <section className="sinalia-card rounded-2xl border border-border bg-surface p-5 sm:p-6">
        <SelectableChip
          label={t('onboarding.guide_checkbox')}
          selected={openGuideBeforeStart}
          onToggle={() => setOpenGuideBeforeStart((prev) => !prev)}
          showBadgeText
        />
      </section>

      {/* Bloco 4 — Fechamento */}
      <div className="pt-1">
        <button
          type="button"
          onClick={handleApply}
          className="w-full min-h-[3.5rem] px-6 py-3.5 rounded-xl bg-primary text-primary-fg font-bold text-base sm:text-lg inline-flex items-center justify-center gap-2.5 shadow-sm hover:opacity-95"
        >
          <span>{t('onboarding.apply_button')}</span>
          <ArrowRight className="w-5 h-5 shrink-0" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
};
