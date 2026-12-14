import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  Bookmark,
  Check,
  Clock,
  Info,
  RotateCcw,
  Search,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import type {
  CommunicationStyle,
  LibraryRating,
} from '../../domain/entities/AppState';
import {
  getLibraryCardById,
  LIBRARY_CARDS_CATALOG,
} from '../../domain/data/libraryCardsCatalog';
import type {
  LibraryCardDefinition,
  LibraryCardId,
  LibraryContextTag,
} from '../../domain/entities/LibraryCard';
import { useLiveAnnouncer } from '../components/a11y/LiveAnnouncer';
import { SegmentedScale } from '../components/primitives/SegmentedScale';
import { useTranslator } from '../hooks/useText';
import { useAppStore } from '../store/useAppStore';

type ContextFilterOption =
  | 'all'
  | LibraryContextTag
  | 'ajudou';

function normalizeSearchText(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

export const LibraryView: React.FC = () => {
  const t = useTranslator();
  const [searchParams, setSearchParams] = useSearchParams();
  const { announcePolite } = useLiveAnnouncer();

  const preferences = useAppStore((s) => s.preferences);
  const libraryFeedback = useAppStore((s) => s.libraryFeedback);
  const crisisPlan = useAppStore((s) => s.crisisPlan);
  const seenHints = useAppStore((s) => s.seenHints);
  const dismissBibliotecaHint = useAppStore((s) => s.dismissBibliotecaHint);
  const setCommunicationStyle = useAppStore((s) => s.setCommunicationStyle);
  const rateLibraryCard = useAppStore((s) => s.rateLibraryCard);
  const toggleCardInCrisisPlan = useAppStore((s) => s.toggleCardInCrisisPlan);

  const checkinCardParam = searchParams.get('carta');
  const isFromCheckin = Boolean(checkinCardParam && getLibraryCardById(checkinCardParam));

  const [contextFilter, setContextFilter] =
    useState<ContextFilterOption>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [highlightedCardId, setHighlightedCardId] =
    useState<LibraryCardId | null>(null);
  const [pendingFocusCardId, setPendingFocusCardId] =
    useState<LibraryCardId | null>(null);

  const cardHeadingRefs = useRef<Record<string, HTMLHeadingElement | null>>({});

  // Focus card when arriving from Check-in query param
  useEffect(() => {
    if (checkinCardParam) {
      const target = getLibraryCardById(checkinCardParam);
      if (target) {
        setPendingFocusCardId(target.id);
        setHighlightedCardId(target.id);
      }
    }
  }, [checkinCardParam]);

  const cardMatchesFilters = useCallback(
    (
      card: LibraryCardDefinition,
      activeCheckinCard: string | null,
      activeContext: ContextFilterOption,
      activeSearch: string,
    ): boolean => {
      if (activeCheckinCard && getLibraryCardById(activeCheckinCard)) {
        return card.id === activeCheckinCard;
      }

      if (activeContext === 'ajudou') {
        if (libraryFeedback[card.id]?.rating !== 'ajudou') {
          return false;
        }
      } else if (activeContext !== 'all') {
        if (!card.contexts.includes(activeContext)) {
          return false;
        }
      }

      const normalizedQuery = normalizeSearchText(activeSearch);
      if (!normalizedQuery) {
        return true;
      }

      const searchableBlob = normalizeSearchText(
        [
          t(card.titleKey),
          t(card.styleKeys.direto),
          t(card.styleKeys.tecnico),
          t(card.styleKeys.tatil),
          t(card.whenHelpsKey),
          t(card.contraindicationsKey),
        ].join(' '),
      );

      return searchableBlob.includes(normalizedQuery);
    },
    [libraryFeedback, t],
  );

  // Filtered and explainably ordered cards: 'ajudou' rises to top
  const visibleCards = useMemo(() => {
    const matching = LIBRARY_CARDS_CATALOG.filter((card) =>
      cardMatchesFilters(card, checkinCardParam, contextFilter, searchQuery),
    );

    return [...matching].sort((a, b) => {
      const aHelpful = libraryFeedback[a.id]?.rating === 'ajudou' ? 1 : 0;
      const bHelpful = libraryFeedback[b.id]?.rating === 'ajudou' ? 1 : 0;
      if (bHelpful !== aHelpful) {
        return bHelpful - aHelpful;
      }
      return a.number - b.number;
    });
  }, [
    cardMatchesFilters,
    checkinCardParam,
    contextFilter,
    libraryFeedback,
    searchQuery,
  ]);

  // Execute focus transfer to target <h3> once rendered in DOM
  useEffect(() => {
    if (!pendingFocusCardId) return;
    const headingEl = cardHeadingRefs.current[pendingFocusCardId];
    if (headingEl) {
      headingEl.scrollIntoView({
        behavior: preferences.reducedMotion ? 'auto' : 'smooth',
        block: 'center',
      });
      headingEl.focus({ preventScroll: true });
      setPendingFocusCardId(null);
    }
  }, [pendingFocusCardId, preferences.reducedMotion, visibleCards]);

  const handleClearCheckinFilter = () => {
    setSearchParams({});
    setHighlightedCardId(null);
  };

  const handleResetAllFilters = () => {
    setSearchParams({});
    setContextFilter('all');
    setSearchQuery('');
    setHighlightedCardId(null);
  };

  const handleParallelStateJump = (targetCardId: LibraryCardId) => {
    const targetCard = getLibraryCardById(targetCardId);
    if (!targetCard) return;

    // Clear any blocking filters so the target card is guaranteed to be rendered
    const currentlyVisible = cardMatchesFilters(
      targetCard,
      checkinCardParam,
      contextFilter,
      searchQuery,
    );

    if (!currentlyVisible) {
      if (checkinCardParam) {
        setSearchParams({});
      }
      if (
        contextFilter !== 'all' &&
        (contextFilter === 'ajudou' ||
          !targetCard.contexts.includes(contextFilter))
      ) {
        setContextFilter('all');
      }
      if (searchQuery.trim()) {
        setSearchQuery('');
      }
    }

    setHighlightedCardId(targetCardId);
    setPendingFocusCardId(targetCardId);
    announcePolite(
      t('library.parallel_moved_focus_status', {
        title: t(targetCard.titleKey),
      }),
    );
  };

  const handleRateCard = (cardId: LibraryCardId, rating: LibraryRating) => {
    const activeCtxHint =
      contextFilter !== 'all' && contextFilter !== 'ajudou'
        ? contextFilter
        : undefined;
    rateLibraryCard(cardId, rating, activeCtxHint);
    announcePolite(t('library.rating_saved_status'));
  };

  const handleToggleCrisisSave = (cardId: LibraryCardId) => {
    const nowSaved = toggleCardInCrisisPlan(cardId);
    announcePolite(
      nowSaved
        ? t('library.crisis_added_status')
        : t('library.crisis_removed_status'),
    );
  };

  const ratingOptions: Array<{ value: LibraryRating; label: string }> = [
    { value: 'ajudou', label: t('library.rating_ajudou') },
    { value: 'neutro', label: t('library.rating_neutro') },
    { value: 'nao_funcionou', label: t('library.rating_nao_funcionou') },
  ];

  return (
    <div className="space-y-6">
      <header className="space-y-2 max-w-3xl">
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-text">
          {t('library.title')}
        </h1>
        <p className="text-base text-text-muted leading-relaxed">
          {t('library.subtitle')}
        </p>
      </header>

      {/* Just-in-Time Micro-card (1st visit) */}
      {!seenHints.bibliotecaHintDismissed && (
        <section
          aria-label={t('library.title')}
          className="sinalia-card rounded-2xl border-2 border-border-strong bg-surface p-5 space-y-4"
        >
          <div className="flex items-start gap-3">
            <Info
              className="w-5 h-5 text-primary shrink-0 mt-0.5"
              aria-hidden="true"
            />
            <p className="text-sm sm:text-base text-text leading-relaxed">
              {t('library.jit_hint_body')}
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={dismissBibliotecaHint}
              className="min-h-[2.75rem] px-4 py-2 rounded-xl bg-primary text-primary-fg font-semibold inline-flex items-center gap-2"
            >
              <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{t('library.jit_hint_dismiss')}</span>
            </button>
            <Link
              to="/ajustes#guia"
              className="min-h-[2.75rem] px-4 py-2 rounded-xl border border-border-strong bg-surface text-text font-semibold inline-flex items-center hover:bg-surface-muted"
            >
              {t('library.jit_hint_guide')}
            </Link>
          </div>
        </section>
      )}

      {/* Optional Banner when coming from Check-in */}
      {isFromCheckin && (
        <div
          role="status"
          className="sinalia-card rounded-2xl border-2 border-border-strong bg-surface-muted p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
        >
          <p className="text-sm sm:text-base font-semibold text-text">
            {t('library.from_checkin_banner')}
          </p>
          <button
            type="button"
            onClick={handleClearCheckinFilter}
            className="min-h-[2.75rem] px-4 py-2 rounded-xl bg-primary text-primary-fg font-semibold inline-flex items-center justify-center gap-2 shrink-0"
          >
            <RotateCcw className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{t('library.clear_checkin_filter')}</span>
          </button>
        </div>
      )}

      {/* Filters, Search & Live Communication Style Selector */}
      <section
        aria-labelledby="library-filters-heading"
        className="sinalia-card rounded-2xl border border-border bg-surface p-5 sm:p-6 space-y-6"
      >
        <h2 id="library-filters-heading" className="text-lg font-bold text-text">
          {t('library.filters_section_title')}
        </h2>

        <SegmentedScale<CommunicationStyle>
          legend={t('library.style_legend')}
          value={preferences.communicationStyle}
          onChange={setCommunicationStyle}
          columnsClassName="grid-cols-1 sm:grid-cols-2 lg:grid-cols-3"
          options={[
            { value: 'direto', label: t('library.style_direto') },
            { value: 'tecnico', label: t('library.style_tecnico') },
            { value: 'tatil', label: t('library.style_tatil') },
          ]}
        />

        <SegmentedScale<ContextFilterOption>
          legend={t('library.context_filter_legend')}
          value={contextFilter}
          onChange={(nextFilter) => {
            if (isFromCheckin) {
              setSearchParams({});
            }
            setContextFilter(nextFilter);
          }}
          columnsClassName="grid-cols-1 sm:grid-cols-2 lg:grid-cols-3"
          options={[
            { value: 'all', label: t('library.filter_all') },
            { value: 'em_publico', label: t('library.filter_em_publico') },
            { value: 'trabalho', label: t('library.filter_trabalho') },
            { value: 'em_casa', label: t('library.filter_em_casa') },
            {
              value: 'baixa_energia',
              label: t('library.filter_baixa_energia'),
            },
            { value: 'ajudou', label: t('library.filter_ajudou') },
          ]}
        />

        <div className="space-y-1.5">
          <label
            htmlFor="library-search-input"
            className="block text-base font-bold text-text"
          >
            {t('library.search_label')}
          </label>
          <div className="relative flex items-center">
            <Search
              className="w-5 h-5 text-text-muted absolute left-3.5 pointer-events-none"
              aria-hidden="true"
            />
            <input
              id="library-search-input"
              type="search"
              value={searchQuery}
              onChange={(e) => {
                if (isFromCheckin) {
                  setSearchParams({});
                }
                setSearchQuery(e.target.value);
              }}
              placeholder={t('library.search_placeholder')}
              className="min-h-[3rem] w-full rounded-xl border border-border bg-bg pl-11 pr-12 py-2.5 text-base text-text placeholder:text-text-muted/75"
            />
            {searchQuery && (
              <button
                type="button"
                aria-label={t('library.search_clear')}
                onClick={() => setSearchQuery('')}
                className="absolute right-2 min-w-[2.5rem] min-h-[2.5rem] rounded-lg inline-flex items-center justify-center text-text hover:bg-surface-muted"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Catalog of 8 Multidimensional Cards */}
      <section aria-labelledby="library-catalog-heading" className="space-y-4">
        <h2
          id="library-catalog-heading"
          className="text-xl font-bold text-text"
        >
          {t('library.catalog_count_heading', { count: visibleCards.length })}
        </h2>

        {visibleCards.length === 0 ? (
          <div className="sinalia-card rounded-2xl border border-border bg-surface p-6 space-y-4">
            <h3 className="text-lg font-bold text-text">
              {t('library.empty_search_title')}
            </h3>
            <p className="text-base text-text-muted">
              {t('library.empty_search_body')}
            </p>
            <button
              type="button"
              onClick={handleResetAllFilters}
              className="min-h-[3rem] px-4 py-2.5 rounded-xl bg-primary text-primary-fg font-semibold inline-flex items-center gap-2"
            >
              <RotateCcw className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{t('library.empty_reset_cta')}</span>
            </button>
          </div>
        ) : (
          <div className="space-y-6">
            {visibleCards.map((card) => {
              const feedback = libraryFeedback[card.id];
              const isHelpful = feedback?.rating === 'ajudou';
              const isSavedInCrisis = crisisPlan.step1CardIds.includes(card.id);
              const isHighlighted = highlightedCardId === card.id;
              const styleInstructionKey =
                card.styleKeys[preferences.communicationStyle];

              return (
                <article
                  key={card.id}
                  id={card.id}
                  className={`sinalia-card rounded-2xl bg-surface p-5 sm:p-6 space-y-5 transition-colors ${
                    isHighlighted
                      ? 'border-2 border-border-strong shadow-md'
                      : 'border border-border'
                  }`}
                >
                  {/* Top Metadata & Explainable Helpful Ordering Badge */}
                  <div className="space-y-3">
                    {isHelpful && (
                      <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary text-primary-fg text-xs sm:text-sm font-bold">
                        <Sparkles
                          className="w-3.5 h-3.5 shrink-0"
                          aria-hidden="true"
                        />
                        <span>{t('library.helpful_priority_badge')}</span>
                      </div>
                    )}

                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-surface-muted text-text border border-border">
                        {t('library.card_number_prefix', {
                          number: card.number,
                        })}
                      </span>
                      <span className="text-xs sm:text-sm font-medium text-text-muted inline-flex items-center gap-1.5">
                        <Clock
                          className="w-4 h-4 text-primary shrink-0"
                          aria-hidden="true"
                        />
                        <span>
                          {t('library.duration_label')} {t(card.durationKey)}
                        </span>
                      </span>
                      {card.contexts.map((ctx) => (
                        <span
                          key={ctx}
                          className="text-xs font-medium px-2.5 py-1 rounded-md bg-bg text-text border border-border"
                        >
                          {t(`library.filter_${ctx}`)}
                        </span>
                      ))}
                    </div>

                    <h3
                      ref={(el) => {
                        cardHeadingRefs.current[card.id] = el;
                      }}
                      tabIndex={-1}
                      className="text-xl sm:text-2xl font-bold text-text focus:outline-none"
                    >
                      {t(card.titleKey)}
                    </h3>
                  </div>

                  {/* Active Style Instruction */}
                  <div className="rounded-xl border-2 border-border-strong bg-bg p-4 sm:p-5 space-y-1.5">
                    <p className="text-xs uppercase tracking-wide font-bold text-text-muted">
                      {t('library.how_to_title')} (
                      {t(`library.style_${preferences.communicationStyle}`)})
                    </p>
                    <p className="text-base sm:text-lg font-medium text-text leading-relaxed">
                      {t(styleInstructionKey)}
                    </p>
                  </div>

                  {/* When it helps & Contraindications (100% inline, zero tooltips) */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="rounded-xl border border-border bg-bg p-4 space-y-1.5">
                      <div className="flex items-center gap-2 font-bold text-sm sm:text-base text-text">
                        <ShieldCheck
                          className="w-4 h-4 text-primary shrink-0"
                          aria-hidden="true"
                        />
                        <span>{t('library.when_helps_title')}</span>
                      </div>
                      <p className="text-sm sm:text-base text-text leading-relaxed">
                        {t(card.whenHelpsKey)}
                      </p>
                    </div>

                    <div className="rounded-xl border border-border-strong bg-surface-muted p-4 space-y-1.5">
                      <div className="flex items-center gap-2 font-bold text-sm sm:text-base text-text">
                        <AlertTriangle
                          className="w-4 h-4 text-accent shrink-0"
                          aria-hidden="true"
                        />
                        <span>{t('library.contraindications_title')}</span>
                      </div>
                      <p className="text-sm sm:text-base text-text leading-relaxed">
                        {t(card.contraindicationsKey)}
                      </p>
                    </div>
                  </div>

                  {/* Universal Fixed Safety Block: "E se eu testei e piorou?" */}
                  <div className="rounded-xl border border-border bg-bg p-4 space-y-1">
                    <p className="text-sm sm:text-base font-bold text-text">
                      {t('library.universal_worsened_title')}
                    </p>
                    <p className="text-sm text-text-muted leading-relaxed">
                      {t('library.universal_worsened_body')}
                    </p>
                  </div>

                  {/* Parallel State Redirections (moves keyboard focus to destination <h3>) */}
                  <div className="space-y-2.5">
                    <p className="text-sm font-bold text-text">
                      {t('library.parallel_states_title')}
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {card.parallelStates.map((parallel) => {
                        const targetCard = getLibraryCardById(
                          parallel.targetCardId,
                        );
                        return (
                          <button
                            key={`${card.id}-${parallel.targetCardId}-${parallel.questionKey}`}
                            type="button"
                            onClick={() =>
                              handleParallelStateJump(parallel.targetCardId)
                            }
                            className="min-h-[3rem] px-4 py-3 rounded-xl border border-border-strong bg-bg text-left text-sm sm:text-base text-text hover:bg-surface-muted flex items-center justify-between gap-3"
                          >
                            <span className="font-medium leading-snug">
                              {t(parallel.questionKey)}
                              {targetCard && (
                                <span className="block text-xs font-bold text-primary mt-0.5">
                                  {t('library.parallel_target_prefix', {
                                    number: targetCard.number,
                                  })}
                                  : {t(targetCard.titleKey)}
                                </span>
                              )}
                            </span>
                            <ArrowRight
                              className="w-4 h-4 text-primary shrink-0"
                              aria-hidden="true"
                            />
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Post-use Rating Radiogroup + Save in Crisis Plan Toggle */}
                  <div className="pt-4 border-t border-border flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4">
                    <fieldset className="border-0 p-0 m-0 flex-1">
                      <legend className="text-sm font-bold text-text mb-2">
                        {t('library.rating_legend')}
                      </legend>
                      <div
                        role="radiogroup"
                        className="flex flex-wrap gap-2.5"
                      >
                        {ratingOptions.map((opt) => {
                          const selected = feedback?.rating === opt.value;
                          return (
                            <button
                              key={opt.value}
                              type="button"
                              role="radio"
                              aria-checked={selected}
                              onClick={() => handleRateCard(card.id, opt.value)}
                              className={`min-h-[3rem] px-4 py-2.5 rounded-xl text-sm sm:text-base inline-flex items-center gap-2 transition-colors ${
                                selected
                                  ? 'border-2 border-border-strong bg-primary text-primary-fg font-semibold'
                                  : 'border border-border bg-bg text-text hover:border-border-strong'
                              }`}
                            >
                              <span>{opt.label}</span>
                              {selected && (
                                <Check
                                  className="w-4 h-4 stroke-[3] shrink-0"
                                  aria-hidden="true"
                                />
                              )}
                            </button>
                          );
                        })}
                      </div>
                    </fieldset>

                    <button
                      type="button"
                      aria-pressed={isSavedInCrisis}
                      onClick={() => handleToggleCrisisSave(card.id)}
                      className={`min-h-[3rem] px-4 py-2.5 rounded-xl font-semibold text-sm sm:text-base inline-flex items-center justify-center gap-2 shrink-0 transition-colors ${
                        isSavedInCrisis
                          ? 'border-2 border-border-strong bg-primary text-primary-fg'
                          : 'border border-border-strong bg-surface text-text hover:bg-surface-muted'
                      }`}
                    >
                      <Bookmark
                        className="w-4 h-4 shrink-0"
                        aria-hidden="true"
                      />
                      <span>
                        {isSavedInCrisis
                          ? t('library.crisis_saved_cta')
                          : t('library.crisis_save_cta')}
                      </span>
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
