import React, { useEffect, useId, useRef, useState } from 'react';
import {
  Check,
  Copy,
  CopyPlus,
  CreditCard,
  Edit3,
  Maximize2,
  Pin,
  Plus,
  RefreshCw,
  RotateCcw,
  Share2,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import type { CardCategory, PreferenceCard } from '../../domain/entities/AppState';
import {
  PREFERENCE_CARD_TEMPLATES,
  type PreferenceCardTemplate,
} from '../../domain/data/preferenceTemplates';
import { CardMessageBuilder } from '../../domain/services/CardMessageBuilder';
import { FocusTrapModal } from '../components/a11y/FocusTrapModal';
import { useLiveAnnouncer } from '../components/a11y/LiveAnnouncer';
import { SelectableChip } from '../components/primitives/SelectableChip';
import { useTranslator } from '../hooks/useText';
import { useAppStore } from '../store/useAppStore';

const ALL_CATEGORIES: readonly CardCategory[] = [
  'alimentacao',
  'estetica',
  'saude',
  'trabalho',
  'educacao',
  'geral',
  'viagem',
  'personalizado',
];

interface BuilderDraft {
  editingId: string | null;
  titulo: string;
  categoria: CardCategory;
  origem: 'modelo' | 'personalizado';
  mencionarAutismo: boolean;
  tom: 'cordial' | 'direto';
  availableHelps: string[];
  preferenciasMarcadas: string[];
  availableAvoids: string[];
  gatilhosEvitar: string[];
  notaLivre: string;
  mensagemFinalEditada: string;
  fixadoNaHome: boolean;
  manuallyEdited: boolean;
}

interface DeletedUndoState {
  card: PreferenceCard;
  index: number;
}

function mergeUniqueStrings(base: readonly string[], extras: readonly string[]): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const item of [...base, ...extras]) {
    const trimmed = item.trim();
    if (!trimmed) continue;
    const key = trimmed.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      result.push(trimmed);
    }
  }
  return result;
}

export const PreferenceCardsView: React.FC = () => {
  const t = useTranslator();
  const { announcePolite } = useLiveAnnouncer();

  const preferenceCards = useAppStore((state) => state.preferenceCards);
  const reducedMotion = useAppStore((state) => state.preferences.reducedMotion);
  const addPreferenceCard = useAppStore((state) => state.addPreferenceCard);
  const updatePreferenceCard = useAppStore((state) => state.updatePreferenceCard);
  const deletePreferenceCard = useAppStore((state) => state.deletePreferenceCard);
  const restorePreferenceCard = useAppStore((state) => state.restorePreferenceCard);
  const duplicatePreferenceCard = useAppStore(
    (state) => state.duplicatePreferenceCard,
  );
  const togglePinPreferenceCard = useAppStore(
    (state) => state.togglePinPreferenceCard,
  );

  const [copiedCardId, setCopiedCardId] = useState<string | null>(null);
  const [counterModalCard, setCounterModalCard] = useState<PreferenceCard | null>(
    null,
  );
  const [deletedUndo, setDeletedUndo] = useState<DeletedUndoState | null>(null);
  const undoTimerRef = useRef<number | null>(null);

  const [draft, setDraft] = useState<BuilderDraft | null>(null);
  const [customHelpInput, setCustomHelpInput] = useState('');
  const [customAvoidInput, setCustomAvoidInput] = useState('');
  const [nameError, setNameError] = useState('');
  const [previewError, setPreviewError] = useState('');

  const templatesSectionRef = useRef<HTMLElement | null>(null);
  const builderHeadingRef = useRef<HTMLHeadingElement | null>(null);
  const nameInputRef = useRef<HTMLInputElement | null>(null);
  const previewInputRef = useRef<HTMLTextAreaElement | null>(null);

  const nameInputId = useId();
  const nameErrorId = useId();
  const categorySelectId = useId();
  const customHelpId = useId();
  const customAvoidId = useId();
  const noteInputId = useId();
  const autismDescId = useId();
  const previewTextareaId = useId();
  const previewErrorId = useId();

  useEffect(() => {
    return () => {
      if (undoTimerRef.current) {
        window.clearTimeout(undoTimerRef.current);
      }
    };
  }, []);

  const focusBuilder = () => {
    window.setTimeout(() => {
      builderHeadingRef.current?.scrollIntoView({
        behavior: reducedMotion ? 'auto' : 'smooth',
        block: 'start',
      });
      builderHeadingRef.current?.focus();
    }, 40);
  };

  const scrollToTemplates = () => {
    templatesSectionRef.current?.scrollIntoView({
      behavior: reducedMotion ? 'auto' : 'smooth',
      block: 'start',
    });
    templatesSectionRef.current?.focus();
  };

  const copyTextToClipboard = async (text: string): Promise<boolean> => {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
        return true;
      }
      return false;
    } catch {
      return false;
    }
  };

  const handleCopyCard = async (card: PreferenceCard) => {
    const ok = await copyTextToClipboard(card.mensagemFinalEditada);
    if (ok) {
      setCopiedCardId(card.id);
      announcePolite(t('cards.action_copied'));
      window.setTimeout(() => {
        setCopiedCardId((current) => (current === card.id ? null : current));
      }, 3000);
    } else {
      announcePolite(t('cards.action_copy_error'));
    }
  };

  const handleShareCard = async (card: PreferenceCard) => {
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: card.titulo,
          text: card.mensagemFinalEditada,
        });
        return;
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') {
          return;
        }
      }
    }

    const ok = await copyTextToClipboard(card.mensagemFinalEditada);
    if (ok) {
      setCopiedCardId(card.id);
      announcePolite(t('cards.action_share_fallback'));
      window.setTimeout(() => {
        setCopiedCardId((current) => (current === card.id ? null : current));
      }, 3000);
    } else {
      announcePolite(t('cards.action_copy_error'));
    }
  };

  const handleTogglePin = (card: PreferenceCard) => {
    const nextPinned = togglePinPreferenceCard(card.id);
    if (nextPinned === undefined) return;
    announcePolite(
      nextPinned
        ? t('cards.action_pinned_status')
        : t('cards.action_unpinned_status'),
    );
  };

  const handleDuplicate = (card: PreferenceCard) => {
    const duplicated = duplicatePreferenceCard(
      card.id,
      t('cards.action_duplicate_suffix'),
    );
    if (duplicated) {
      announcePolite(t('cards.action_duplicated_status'));
    }
  };

  const handleDelete = (card: PreferenceCard) => {
    const removed = deletePreferenceCard(card.id);
    if (!removed) return;

    if (draft?.editingId === card.id) {
      setDraft(null);
    }

    if (undoTimerRef.current) {
      window.clearTimeout(undoTimerRef.current);
    }

    setDeletedUndo(removed);
    announcePolite(t('cards.undo_deleted_message', { title: card.titulo }));

    undoTimerRef.current = window.setTimeout(() => {
      setDeletedUndo(null);
      undoTimerRef.current = null;
    }, 5000);
  };

  const handleUndoDelete = () => {
    if (!deletedUndo) return;
    if (undoTimerRef.current) {
      window.clearTimeout(undoTimerRef.current);
      undoTimerRef.current = null;
    }
    restorePreferenceCard(deletedUndo.card, deletedUndo.index);
    setDeletedUndo(null);
    announcePolite(t('cards.undo_restored_status'));
  };

  const openBuilderFromTemplate = (template: PreferenceCardTemplate) => {
    const helps = template.helpsKeys.map((key) => t(key));
    const avoids = template.avoidKeys.map((key) => t(key));
    const baseText = t(template.baseTextKey);

    setNameError('');
    setPreviewError('');
    setCustomHelpInput('');
    setCustomAvoidInput('');
    setDraft({
      editingId: null,
      titulo: t(template.titleKey),
      categoria: template.categoria,
      origem: 'modelo',
      mencionarAutismo: template.defaultMencionarAutismo,
      tom: template.defaultTom,
      availableHelps: helps,
      preferenciasMarcadas: helps.slice(0, 3),
      availableAvoids: avoids,
      gatilhosEvitar: avoids.slice(0, 2),
      notaLivre: '',
      mensagemFinalEditada: baseText,
      fixadoNaHome: false,
      manuallyEdited: false,
    });
    focusBuilder();
  };

  const openBuilderFromScratch = () => {
    setNameError('');
    setPreviewError('');
    setCustomHelpInput('');
    setCustomAvoidInput('');
    const initialText = CardMessageBuilder.build({
      tom: 'cordial',
      mencionarAutismo: false,
      preferenciasMarcadas: [],
      gatilhosEvitar: [],
      notaLivre: '',
    });
    setDraft({
      editingId: null,
      titulo: '',
      categoria: 'personalizado',
      origem: 'personalizado',
      mencionarAutismo: false,
      tom: 'cordial',
      availableHelps: [],
      preferenciasMarcadas: [],
      availableAvoids: [],
      gatilhosEvitar: [],
      notaLivre: '',
      mensagemFinalEditada: initialText,
      fixadoNaHome: false,
      manuallyEdited: false,
    });
    focusBuilder();
  };

  const openBuilderForEdit = (card: PreferenceCard) => {
    const matchingTemplate = PREFERENCE_CARD_TEMPLATES.find(
      (tpl) => tpl.categoria === card.categoria,
    );
    const templateHelps = matchingTemplate
      ? matchingTemplate.helpsKeys.map((key) => t(key))
      : [];
    const templateAvoids = matchingTemplate
      ? matchingTemplate.avoidKeys.map((key) => t(key))
      : [];

    setNameError('');
    setPreviewError('');
    setCustomHelpInput('');
    setCustomAvoidInput('');
    setDraft({
      editingId: card.id,
      titulo: card.titulo,
      categoria: card.categoria,
      origem: card.origem,
      mencionarAutismo: card.mencionarAutismo,
      tom: card.tom,
      availableHelps: mergeUniqueStrings(templateHelps, card.preferenciasMarcadas),
      preferenciasMarcadas: [...card.preferenciasMarcadas],
      availableAvoids: mergeUniqueStrings(templateAvoids, card.gatilhosEvitar),
      gatilhosEvitar: [...card.gatilhosEvitar],
      notaLivre: card.notaLivre ?? '',
      mensagemFinalEditada: card.mensagemFinalEditada,
      fixadoNaHome: card.fixadoNaHome,
      manuallyEdited: true,
    });
    focusBuilder();
  };

  const updateDraftAndRebuild = (
    updater: (prev: BuilderDraft) => BuilderDraft,
    forceRebuild = false,
  ) => {
    setDraft((prev) => {
      if (!prev) return prev;
      const next = updater(prev);
      if (!next.manuallyEdited || forceRebuild) {
        return {
          ...next,
          mensagemFinalEditada: CardMessageBuilder.build({
            tom: next.tom,
            mencionarAutismo: next.mencionarAutismo,
            preferenciasMarcadas: next.preferenciasMarcadas,
            gatilhosEvitar: next.gatilhosEvitar,
            notaLivre: next.notaLivre,
          }),
          manuallyEdited: false,
        };
      }
      return next;
    });
  };

  const handleToggleHelpChip = (item: string) => {
    updateDraftAndRebuild((prev) => {
      const exists = prev.preferenciasMarcadas.includes(item);
      const nextSelected = exists
        ? prev.preferenciasMarcadas.filter((x) => x !== item)
        : [...prev.preferenciasMarcadas, item];
      return {
        ...prev,
        preferenciasMarcadas: nextSelected,
      };
    });
  };

  const handleToggleAvoidChip = (item: string) => {
    updateDraftAndRebuild((prev) => {
      const exists = prev.gatilhosEvitar.includes(item);
      const nextSelected = exists
        ? prev.gatilhosEvitar.filter((x) => x !== item)
        : [...prev.gatilhosEvitar, item];
      return {
        ...prev,
        gatilhosEvitar: nextSelected,
      };
    });
  };

  const handleAddCustomHelp = () => {
    const trimmed = customHelpInput.trim();
    if (!trimmed) return;
    updateDraftAndRebuild((prev) => ({
      ...prev,
      availableHelps: mergeUniqueStrings(prev.availableHelps, [trimmed]),
      preferenciasMarcadas: mergeUniqueStrings(prev.preferenciasMarcadas, [
        trimmed,
      ]),
    }));
    setCustomHelpInput('');
  };

  const handleAddCustomAvoid = () => {
    const trimmed = customAvoidInput.trim();
    if (!trimmed) return;
    updateDraftAndRebuild((prev) => ({
      ...prev,
      availableAvoids: mergeUniqueStrings(prev.availableAvoids, [trimmed]),
      gatilhosEvitar: mergeUniqueStrings(prev.gatilhosEvitar, [trimmed]),
    }));
    setCustomAvoidInput('');
  };

  const handleSaveDraft = (event: React.FormEvent) => {
    event.preventDefault();
    if (!draft) return;

    const cleanTitle = draft.titulo.trim();
    const cleanMessage = draft.mensagemFinalEditada.trim();

    if (!cleanTitle) {
      setNameError(t('cards.builder_name_error'));
      nameInputRef.current?.focus();
      return;
    }
    setNameError('');

    if (!cleanMessage) {
      setPreviewError(t('cards.builder_preview_error'));
      previewInputRef.current?.focus();
      return;
    }
    setPreviewError('');

    const payload: Omit<PreferenceCard, 'id'> = {
      titulo: cleanTitle,
      categoria: draft.categoria,
      origem: draft.origem,
      mencionarAutismo: draft.mencionarAutismo,
      tom: draft.tom,
      preferenciasMarcadas: draft.preferenciasMarcadas,
      gatilhosEvitar: draft.gatilhosEvitar,
      notaLivre: draft.notaLivre.trim() || undefined,
      mensagemFinalEditada: cleanMessage,
      fixadoNaHome: draft.fixadoNaHome,
    };

    if (draft.editingId) {
      updatePreferenceCard(draft.editingId, payload);
    } else {
      addPreferenceCard(payload);
    }

    setDraft(null);
    announcePolite(t('cards.builder_saved_status'));
  };

  return (
    <div className="space-y-8 pb-8">
      <header className="space-y-2">
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-text">
          {t('cards.title')}
        </h1>
        <p className="text-base text-text-muted leading-relaxed max-w-3xl">
          {t('cards.subtitle')}
        </p>
      </header>

      {/* Barra de Desfazer exclusão (5s) */}
      {deletedUndo && (
        <div
          role="status"
          aria-live="polite"
          className="rounded-2xl border-2 border-border-strong bg-surface p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 shadow-sm"
        >
          <p className="text-base font-medium text-text">
            {t('cards.undo_deleted_message', { title: deletedUndo.card.titulo })}
          </p>
          <button
            type="button"
            onClick={handleUndoDelete}
            className="min-h-[3rem] px-4 py-2 rounded-xl bg-primary text-primary-fg font-semibold inline-flex items-center justify-center gap-2 shrink-0"
          >
            <RotateCcw className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{t('cards.undo_cta')}</span>
          </button>
        </div>
      )}

      {/* Seção A: Meus Cartões */}
      <section aria-labelledby="my-cards-heading" className="space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <CreditCard
              className="w-6 h-6 text-primary shrink-0"
              aria-hidden="true"
            />
            <h2 id="my-cards-heading" className="text-xl sm:text-2xl font-bold text-text">
              {t('cards.my_cards_title')}
            </h2>
          </div>
          <span className="text-sm font-medium text-text-muted">
            {t('cards.my_cards_count', { count: preferenceCards.length })}
          </span>
        </div>

        {preferenceCards.length === 0 ? (
          <div className="sinalia-card rounded-2xl border border-border bg-surface p-6 text-center space-y-4">
            <h3 className="text-lg font-bold text-text">
              {t('cards.empty_title')}
            </h3>
            <p className="text-base text-text-muted max-w-xl mx-auto">
              {t('cards.empty_body')}
            </p>
            <button
              type="button"
              onClick={scrollToTemplates}
              className="min-h-[3rem] px-5 py-2.5 rounded-xl bg-primary text-primary-fg font-semibold inline-flex items-center justify-center gap-2"
            >
              <Sparkles className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{t('cards.empty_cta')}</span>
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
            {preferenceCards.map((card) => {
              const isCopied = copiedCardId === card.id;
              return (
                <article
                  key={card.id}
                  className="sinalia-card min-w-0 rounded-2xl border border-border bg-surface p-5 flex flex-col justify-between gap-4 shadow-sm"
                >
                  <div className="space-y-3 min-w-0">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <h3 className="text-lg font-bold text-text leading-snug break-words min-w-0">
                        {card.titulo}
                      </h3>
                      <span className="px-2.5 py-1 rounded-full border border-border bg-surface-muted text-xs font-semibold text-text">
                        {t(`cards.category.${card.categoria}`)}
                      </span>
                    </div>

                    <div className="flex flex-wrap gap-2 text-xs font-semibold">
                      {card.fixadoNaHome && (
                        <span className="px-2.5 py-1 rounded-full bg-primary text-primary-fg inline-flex items-center gap-1">
                          <Pin className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>{t('cards.badge_pinned')}</span>
                        </span>
                      )}
                      <span className="px-2.5 py-1 rounded-full border border-border bg-bg text-text-muted">
                        {card.mencionarAutismo
                          ? t('cards.badge_autism_yes')
                          : t('cards.badge_autism_no')}
                      </span>
                      <span className="px-2.5 py-1 rounded-full border border-border bg-bg text-text-muted">
                        {card.tom === 'cordial'
                          ? t('cards.badge_tone_cordial')
                          : t('cards.badge_tone_direto')}
                      </span>
                    </div>

                    <div className="rounded-xl border border-border bg-bg p-3.5">
                      <p className="text-sm sm:text-base text-text leading-relaxed whitespace-pre-line">
                        {card.mensagemFinalEditada}
                      </p>
                    </div>
                  </div>

                  <div className="space-y-2.5 pt-1">
                    {/* Ações primárias (>= 48px, ícone + texto) */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 md:grid-cols-1 lg:grid-cols-3 gap-2">
                      <button
                        type="button"
                        onClick={() => void handleCopyCard(card)}
                        className={`min-h-[3rem] px-3 py-2.5 rounded-xl font-semibold text-sm inline-flex items-center justify-center gap-2 text-center ${
                          isCopied
                            ? 'border-2 border-border-strong bg-primary text-primary-fg'
                            : 'bg-primary text-primary-fg hover:opacity-95'
                        }`}
                      >
                        {isCopied ? (
                          <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
                        ) : (
                          <Copy className="w-4 h-4 shrink-0" aria-hidden="true" />
                        )}
                        <span className="break-words">
                          {isCopied
                            ? t('cards.action_copied')
                            : t('cards.action_copy')}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => void handleShareCard(card)}
                        className="min-h-[3rem] px-3 py-2.5 rounded-xl border border-border-strong bg-surface text-text font-semibold text-sm inline-flex items-center justify-center gap-2 text-center hover:bg-surface-muted"
                      >
                        <Share2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                        <span className="break-words">{t('cards.action_share')}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setCounterModalCard(card)}
                        className="min-h-[3rem] px-3 py-2.5 rounded-xl border-2 border-border-strong bg-surface text-text font-semibold text-sm inline-flex items-center justify-center gap-2 text-center hover:bg-surface-muted"
                      >
                        <Maximize2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                        <span className="break-words">{t('cards.action_show_screen')}</span>
                      </button>
                    </div>

                    {/* Ações secundárias (>= 48px) */}
                    <div className="flex flex-wrap gap-2 pt-1 border-t border-border">
                      <button
                        type="button"
                        aria-pressed={card.fixadoNaHome}
                        onClick={() => handleTogglePin(card)}
                        className={`min-h-[3rem] px-3 py-2 rounded-xl text-sm font-semibold inline-flex items-center gap-1.5 ${
                          card.fixadoNaHome
                            ? 'border-2 border-border-strong bg-surface-muted text-text'
                            : 'border border-border bg-bg text-text hover:border-border-strong'
                        }`}
                      >
                        <Pin className="w-4 h-4 shrink-0" aria-hidden="true" />
                        <span>
                          {card.fixadoNaHome
                            ? t('cards.action_unpin')
                            : t('cards.action_pin')}
                        </span>
                        {card.fixadoNaHome && (
                          <span aria-hidden="true" className="font-bold">
                            ✓
                          </span>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => openBuilderForEdit(card)}
                        className="min-h-[3rem] px-3 py-2 rounded-xl border border-border bg-bg text-text text-sm font-semibold inline-flex items-center gap-1.5 hover:border-border-strong"
                      >
                        <Edit3 className="w-4 h-4 shrink-0" aria-hidden="true" />
                        <span>{t('cards.action_edit')}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleDuplicate(card)}
                        className="min-h-[3rem] px-3 py-2 rounded-xl border border-border bg-bg text-text text-sm font-semibold inline-flex items-center gap-1.5 hover:border-border-strong"
                      >
                        <CopyPlus className="w-4 h-4 shrink-0" aria-hidden="true" />
                        <span>{t('cards.action_duplicate')}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleDelete(card)}
                        className="min-h-[3rem] px-3 py-2 rounded-xl border border-border bg-bg text-text text-sm font-semibold inline-flex items-center gap-1.5 hover:border-border-strong"
                      >
                        <Trash2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                        <span>{t('cards.action_delete')}</span>
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Seção C: Construtor de Cartão em 4 Blocos (ativo quando criando ou editando) */}
      {draft && (
        <section
          aria-labelledby="card-builder-heading"
          className="sinalia-card rounded-2xl border-2 border-border-strong bg-surface p-5 sm:p-6 space-y-6 shadow-md"
        >
          <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-border">
            <h2
              id="card-builder-heading"
              ref={builderHeadingRef}
              tabIndex={-1}
              className="text-xl sm:text-2xl font-bold text-text focus:outline-none"
            >
              {draft.editingId
                ? t('cards.builder_title_edit')
                : t('cards.builder_title_new')}
            </h2>
            <button
              type="button"
              onClick={() => setDraft(null)}
              className="min-h-[3rem] px-3.5 py-2 rounded-xl border border-border bg-surface-muted text-text font-semibold text-sm inline-flex items-center gap-2 hover:border-border-strong"
            >
              <X className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{t('cards.builder_cancel_cta')}</span>
            </button>
          </div>

          <form onSubmit={handleSaveDraft} noValidate className="space-y-6">
            {/* Bloco 1: Identificação */}
            <div className="space-y-4">
              <h3 className="text-lg font-bold text-text">
                {t('cards.builder_block1_title')}
              </h3>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                <div className="lg:col-span-2 space-y-1.5">
                  <label
                    htmlFor={nameInputId}
                    className="block text-sm font-semibold text-text"
                  >
                    {t('cards.builder_name_label')}
                  </label>
                  <input
                    id={nameInputId}
                    ref={nameInputRef}
                    type="text"
                    value={draft.titulo}
                    onChange={(e) => {
                      setDraft((prev) =>
                        prev ? { ...prev, titulo: e.target.value } : prev,
                      );
                      if (nameError) setNameError('');
                    }}
                    placeholder={t('cards.builder_name_placeholder')}
                    aria-invalid={Boolean(nameError)}
                    aria-describedby={nameError ? nameErrorId : undefined}
                    className="w-full min-h-[3rem] px-3.5 py-2.5 rounded-xl border border-border-strong bg-bg text-text text-base"
                  />
                  {nameError && (
                    <p
                      id={nameErrorId}
                      role="alert"
                      className="text-sm font-semibold text-danger"
                    >
                      {nameError}
                    </p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor={categorySelectId}
                    className="block text-sm font-semibold text-text"
                  >
                    {t('cards.builder_category_label')}
                  </label>
                  <select
                    id={categorySelectId}
                    value={draft.categoria}
                    onChange={(e) =>
                      setDraft((prev) =>
                        prev
                          ? { ...prev, categoria: e.target.value as CardCategory }
                          : prev,
                      )
                    }
                    className="w-full min-h-[3rem] px-3.5 py-2.5 rounded-xl border border-border-strong bg-bg text-text text-base"
                  >
                    {ALL_CATEGORIES.map((category) => (
                      <option key={category} value={category}>
                        {t(`cards.category.${category}`)}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            {/* Bloco 2: Chips O que ajuda + O que evitar */}
            <div className="space-y-5 pt-4 border-t border-border">
              <h3 className="text-lg font-bold text-text">
                {t('cards.builder_block2_title')}
              </h3>

              {/* O que ajuda */}
              <fieldset className="space-y-3">
                <legend className="text-base font-bold text-text">
                  {t('cards.builder_helps_legend')}
                </legend>
                {draft.availableHelps.length > 0 && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {draft.availableHelps.map((item) => (
                      <SelectableChip
                        key={item}
                        label={item}
                        selected={draft.preferenciasMarcadas.includes(item)}
                        onToggle={() => handleToggleHelpChip(item)}
                      />
                    ))}
                  </div>
                )}

                <div className="space-y-1.5 pt-1">
                  <label
                    htmlFor={customHelpId}
                    className="block text-sm font-semibold text-text"
                  >
                    {t('cards.builder_custom_help_label')}
                  </label>
                  <div className="flex flex-col sm:flex-row gap-2">
                    <input
                      id={customHelpId}
                      type="text"
                      value={customHelpInput}
                      onChange={(e) => setCustomHelpInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleAddCustomHelp();
                        }
                      }}
                      placeholder={t('cards.builder_custom_placeholder')}
                      className="flex-1 min-w-0 min-h-[3rem] px-3.5 py-2 rounded-xl border border-border bg-bg text-text text-base"
                    />
                    <button
                      type="button"
                      onClick={handleAddCustomHelp}
                      className="min-h-[3rem] px-4 py-2 rounded-xl border border-border-strong bg-surface-muted text-text font-semibold text-sm inline-flex items-center justify-center gap-1.5 shrink-0 hover:bg-bg"
                    >
                      <Plus className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>{t('cards.builder_add_item_cta')}</span>
                    </button>
                  </div>
                </div>
              </fieldset>

              {/* O que evitar / gatilhos */}
              <fieldset className="space-y-3 pt-2">
                <legend className="text-base font-bold text-text">
                  {t('cards.builder_avoid_legend')}
                </legend>
                {draft.availableAvoids.length > 0 && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {draft.availableAvoids.map((item) => (
                      <SelectableChip
                        key={item}
                        label={item}
                        selected={draft.gatilhosEvitar.includes(item)}
                        onToggle={() => handleToggleAvoidChip(item)}
                      />
                    ))}
                  </div>
                )}

                <div className="space-y-1.5 pt-1">
                  <label
                    htmlFor={customAvoidId}
                    className="block text-sm font-semibold text-text"
                  >
                    {t('cards.builder_custom_avoid_label')}
                  </label>
                  <div className="flex flex-col sm:flex-row gap-2">
                    <input
                      id={customAvoidId}
                      type="text"
                      value={customAvoidInput}
                      onChange={(e) => setCustomAvoidInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleAddCustomAvoid();
                        }
                      }}
                      placeholder={t('cards.builder_custom_placeholder')}
                      className="flex-1 min-w-0 min-h-[3rem] px-3.5 py-2 rounded-xl border border-border bg-bg text-text text-base"
                    />
                    <button
                      type="button"
                      onClick={handleAddCustomAvoid}
                      className="min-h-[3rem] px-4 py-2 rounded-xl border border-border-strong bg-surface-muted text-text font-semibold text-sm inline-flex items-center justify-center gap-1.5 shrink-0 hover:bg-bg"
                    >
                      <Plus className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>{t('cards.builder_add_item_cta')}</span>
                    </button>
                  </div>
                </div>
              </fieldset>

              {/* Nota adicional opcional */}
              <div className="space-y-1.5 pt-1">
                <label
                  htmlFor={noteInputId}
                  className="block text-sm font-semibold text-text"
                >
                  {t('cards.builder_note_label')}
                </label>
                <input
                  id={noteInputId}
                  type="text"
                  value={draft.notaLivre}
                  onChange={(e) =>
                    updateDraftAndRebuild((prev) => ({
                      ...prev,
                      notaLivre: e.target.value,
                    }))
                  }
                  placeholder={t('cards.builder_note_placeholder')}
                  className="w-full min-h-[3rem] px-3.5 py-2.5 rounded-xl border border-border bg-bg text-text text-base"
                />
              </div>
            </div>

            {/* Bloco 3: Privacidade e Tom */}
            <div className="space-y-5 pt-4 border-t border-border">
              <h3 className="text-lg font-bold text-text">
                {t('cards.builder_block3_title')}
              </h3>

              {/* Switch Mencionar autismo */}
              <div className="rounded-xl border border-border bg-bg p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <div className="space-y-1">
                  <p className="text-base font-bold text-text">
                    {t('cards.builder_autism_label')}
                  </p>
                  <p id={autismDescId} className="text-sm text-text-muted">
                    {t('cards.builder_autism_desc')}
                  </p>
                </div>

                <button
                  type="button"
                  role="switch"
                  aria-checked={draft.mencionarAutismo}
                  aria-describedby={autismDescId}
                  onClick={() =>
                    updateDraftAndRebuild((prev) => ({
                      ...prev,
                      mencionarAutismo: !prev.mencionarAutismo,
                    }))
                  }
                  className={`min-h-[3rem] min-w-[6.5rem] px-4 py-2 rounded-xl font-bold text-sm inline-flex items-center justify-center gap-2 shrink-0 ${
                    draft.mencionarAutismo
                      ? 'border-2 border-border-strong bg-primary text-primary-fg'
                      : 'border border-border-strong bg-surface text-text'
                  }`}
                >
                  <span>
                    {draft.mencionarAutismo
                      ? t('cards.builder_autism_yes')
                      : t('cards.builder_autism_no')}
                  </span>
                  {draft.mencionarAutismo && (
                    <span aria-hidden="true">✓</span>
                  )}
                </button>
              </div>

              {/* Radiogroup Tom */}
              <fieldset className="space-y-2.5">
                <legend className="text-base font-bold text-text">
                  {t('cards.builder_tone_legend')}
                </legend>
                <div
                  role="radiogroup"
                  aria-label={t('cards.builder_tone_legend')}
                  className="grid grid-cols-1 sm:grid-cols-2 gap-3"
                >
                  {(['cordial', 'direto'] as const).map((toneOption) => {
                    const isSelected = draft.tom === toneOption;
                    return (
                      <button
                        key={toneOption}
                        type="button"
                        role="radio"
                        aria-checked={isSelected}
                        onClick={() =>
                          updateDraftAndRebuild((prev) => ({
                            ...prev,
                            tom: toneOption,
                          }))
                        }
                        className={`min-h-[3.5rem] text-left rounded-xl p-4 flex items-start justify-between gap-3 ${
                          isSelected
                            ? 'border-2 border-border-strong bg-primary text-primary-fg font-semibold shadow-sm'
                            : 'border border-border bg-bg text-text hover:border-border-strong'
                        }`}
                      >
                        <span className="flex flex-col gap-0.5">
                          <span className="text-base font-bold">
                            {toneOption === 'cordial'
                              ? t('cards.builder_tone_cordial')
                              : t('cards.builder_tone_direto')}
                          </span>
                          <span
                            className={`text-sm font-normal ${
                              isSelected ? 'text-primary-fg/95' : 'text-text-muted'
                            }`}
                          >
                            {toneOption === 'cordial'
                              ? t('cards.builder_tone_cordial_desc')
                              : t('cards.builder_tone_direto_desc')}
                          </span>
                        </span>
                        {isSelected && (
                          <span
                            aria-hidden="true"
                            className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-primary-fg text-primary shrink-0 mt-0.5"
                          >
                            <Check className="w-4 h-4 stroke-[3]" />
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </fieldset>
            </div>

            {/* Bloco 4: Texto final editável + Fixar na Home + Salvar */}
            <div className="space-y-4 pt-4 border-t border-border">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-lg font-bold text-text">
                  {t('cards.builder_block4_title')}
                </h3>
                <button
                  type="button"
                  onClick={() =>
                    updateDraftAndRebuild((prev) => prev, true)
                  }
                  className="min-h-[3rem] px-3.5 py-2 rounded-xl border border-border-strong bg-surface-muted text-text text-sm font-semibold inline-flex items-center gap-2 hover:bg-bg"
                >
                  <RefreshCw className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{t('cards.builder_regenerate_cta')}</span>
                </button>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor={previewTextareaId}
                  className="block text-sm font-semibold text-text"
                >
                  {t('cards.builder_preview_label')}
                </label>
                <textarea
                  id={previewTextareaId}
                  ref={previewInputRef}
                  rows={6}
                  value={draft.mensagemFinalEditada}
                  onChange={(e) => {
                    setDraft((prev) =>
                      prev
                        ? {
                            ...prev,
                            mensagemFinalEditada: e.target.value,
                            manuallyEdited: true,
                          }
                        : prev,
                    );
                    if (previewError) setPreviewError('');
                  }}
                  aria-invalid={Boolean(previewError)}
                  aria-describedby={previewError ? previewErrorId : undefined}
                  className="w-full px-4 py-3 rounded-xl border border-border-strong bg-bg text-text text-base leading-relaxed"
                />
                {previewError && (
                  <p
                    id={previewErrorId}
                    role="alert"
                    className="text-sm font-semibold text-danger"
                  >
                    {previewError}
                  </p>
                )}
              </div>

              <SelectableChip
                label={t('cards.builder_pin_label')}
                selected={draft.fixadoNaHome}
                onToggle={() =>
                  setDraft((prev) =>
                    prev ? { ...prev, fixadoNaHome: !prev.fixadoNaHome } : prev,
                  )
                }
              />

              <div className="flex flex-col sm:flex-row gap-3 pt-2">
                <button
                  type="submit"
                  className="min-h-[3.25rem] px-6 py-3 rounded-xl bg-primary text-primary-fg font-bold text-base inline-flex items-center justify-center gap-2 shadow-sm hover:opacity-95"
                >
                  <Check className="w-5 h-5 shrink-0" aria-hidden="true" />
                  <span>{t('cards.builder_save_cta')}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setDraft(null)}
                  className="min-h-[3.25rem] px-6 py-3 rounded-xl border border-border-strong bg-surface text-text font-semibold text-base inline-flex items-center justify-center gap-2 hover:bg-surface-muted"
                >
                  <span>{t('cards.builder_cancel_cta')}</span>
                </button>
              </div>
            </div>
          </form>
        </section>
      )}

      {/* Seção B: Modelos Sugeridos e Criação Livre (Grade de 8 blocos) */}
      <section
        ref={templatesSectionRef}
        tabIndex={-1}
        aria-labelledby="templates-heading"
        className="space-y-4 focus:outline-none"
      >
        <div className="space-y-1">
          <h2 id="templates-heading" className="text-xl sm:text-2xl font-bold text-text">
            {t('cards.templates_title')}
          </h2>
          <p className="text-sm sm:text-base text-text-muted">
            {t('cards.templates_subtitle')}
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {PREFERENCE_CARD_TEMPLATES.map((template) => (
            <article
              key={template.id}
              className="sinalia-card min-w-0 rounded-2xl border border-border bg-surface p-5 flex flex-col justify-between gap-4"
            >
              <div className="space-y-2 min-w-0">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <h3 className="text-lg font-bold text-text break-words min-w-0">
                    {t(template.titleKey)}
                  </h3>
                  <span className="px-2.5 py-1 rounded-full border border-border bg-surface-muted text-xs font-semibold text-text shrink-0">
                    {t(`cards.category.${template.categoria}`)}
                  </span>
                </div>
                <p className="text-sm text-text-muted leading-relaxed">
                  {t(template.summaryKey)}
                </p>
              </div>

              <button
                type="button"
                onClick={() => openBuilderFromTemplate(template)}
                className="min-h-[3rem] px-4 py-2.5 rounded-xl border-2 border-border-strong bg-surface text-text font-semibold text-sm inline-flex items-center justify-center gap-2 hover:bg-surface-muted"
              >
                <Sparkles className="w-4 h-4 shrink-0 text-primary" aria-hidden="true" />
                <span>{t('cards.template_use_cta')}</span>
              </button>
            </article>
          ))}

          {/* 8º bloco: + Criar meu cartão do zero */}
          <article className="sinalia-card rounded-2xl border-2 border-dashed border-border-strong bg-surface-muted p-5 flex flex-col justify-between gap-4">
            <div className="space-y-2">
              <h3 className="text-lg font-bold text-text">
                {t('cards.template_custom_title')}
              </h3>
              <p className="text-sm text-text-muted leading-relaxed">
                {t('cards.template_custom_summary')}
              </p>
            </div>

            <button
              type="button"
              onClick={openBuilderFromScratch}
              className="min-h-[3rem] px-4 py-2.5 rounded-xl bg-primary text-primary-fg font-bold text-sm inline-flex items-center justify-center gap-2 hover:opacity-95"
            >
              <Plus className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{t('cards.template_custom_cta')}</span>
            </button>
          </article>
        </div>
      </section>

      {/* Modo Balcão (sem internet) — Tela cheia >= 7:1, fonte >= 1.5rem, Esc devolve foco */}
      <FocusTrapModal
        isOpen={counterModalCard !== null}
        onClose={() => setCounterModalCard(null)}
        title={counterModalCard?.titulo ?? t('cards.counter_title')}
        fullscreen
        highContrast
      >
        {counterModalCard && (
          <div className="space-y-6">
            <p className="text-base text-neutral-200">{t('cards.counter_hint')}</p>

            <div className="rounded-2xl border-2 border-white bg-neutral-950 p-6 sm:p-8">
              <p className="text-2xl sm:text-3xl font-semibold leading-relaxed text-white whitespace-pre-line">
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
                <span>{t('cards.action_copy')}</span>
              </button>

              <button
                type="button"
                onClick={() => setCounterModalCard(null)}
                className="min-h-[3.5rem] px-5 py-3 rounded-xl border-2 border-white bg-neutral-900 text-white font-bold text-base inline-flex items-center justify-center gap-2"
              >
                <span>{t('cards.counter_close')}</span>
              </button>
            </div>
          </div>
        )}
      </FocusTrapModal>
    </div>
  );
};
