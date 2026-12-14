import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Clock,
  FileText,
  History,
  Home,
  Mic,
  Pause,
  Play,
  Sparkles,
  Square,
  Trash2,
  Volume2,
} from 'lucide-react';
import type {
  BodyResponseState,
  CheckinMode,
  CheckinRecord,
  PrecisionStamp,
  RecoveryStatus,
} from '../../domain/entities/AppState';
import { getLibraryCardById } from '../../domain/data/libraryCardsCatalog';
import {
  defaultJitaiEngine,
  type JitaiEvaluationResult,
} from '../../domain/services/JitaiEngine';
import {
  AudioRecorderAdapter,
  createDemoVoiceNoteDataUrl,
  isDemoVoiceNoteUrl,
} from '../../infrastructure/audio/AudioRecorderAdapter';
import { useLiveAnnouncer } from '../components/a11y/LiveAnnouncer';
import { SegmentedScale } from '../components/primitives/SegmentedScale';
import { SelectableChip } from '../components/primitives/SelectableChip';
import { useTranslator } from '../hooks/useText';
import { useAppStore } from '../store/useAppStore';

const BODY_SIGNAL_CODES = [
  'mandibula_tensa',
  'coracao_acelerado',
  'cabeca_cheia',
  'aperto_peito',
  'desconforto_termico',
  'inquietacao_fisica',
  'cansaco_fisico',
  'nao_identifico',
] as const;

const CONTEXT_CODES = [
  'em_casa',
  'trabalho_estudo',
  'transporte',
  'local_barulhento',
  'luz_forte',
  'multidao',
  'interacao_social',
  'mudanca_rotina',
  'sem_espaco_privado',
] as const;

const OPTIONAL_STATE_CODES = [
  'calmo',
  'alerta_tenso',
  'sem_bateria',
  'irritado',
  'inquieto_repetitivo',
  'nao_sei_nomear',
] as const;

function toLocalDatetimeInputValue(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  const hh = String(date.getHours()).padStart(2, '0');
  const mm = String(date.getMinutes()).padStart(2, '0');
  return `${y}-${m}-${d}T${hh}:${mm}`;
}

function parseModeParam(raw: string | null, fallback: CheckinMode): CheckinMode {
  if (
    raw === 'relampago' ||
    raw === 'corpo_ambiente' ||
    raw === 'energia_masking'
  ) {
    return raw;
  }
  return fallback;
}

export const CheckinView: React.FC = () => {
  const t = useTranslator();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { announcePolite } = useLiveAnnouncer();

  const onboarding = useAppStore((s) => s.onboarding);
  const preferences = useAppStore((s) => s.preferences);
  const checkins = useAppStore((s) => s.checkins);
  const libraryFeedback = useAppStore((s) => s.libraryFeedback);
  const addCheckin = useAppStore((s) => s.addCheckin);
  const updateCheckin = useAppStore((s) => s.updateCheckin);

  const editId = searchParams.get('edit');
  const editingRecord = useMemo(
    () => (editId ? checkins.find((c) => c.id === editId) : undefined),
    [checkins, editId],
  );

  const defaultMode = parseModeParam(
    searchParams.get('modo'),
    onboarding.recommendedCheckinMode ?? 'corpo_ambiente',
  );

  const [mode, setMode] = useState<CheckinMode>(
    editingRecord?.mode ?? defaultMode,
  );
  const [energia, setEnergia] = useState<1 | 2 | 3 | 4 | 5 | undefined>(
    editingRecord?.energia,
  );
  const [cargaSensorial, setCargaSensorial] = useState<
    1 | 2 | 3 | 4 | 5 | undefined
  >(editingRecord?.cargaSensorial);
  const [sinaisCorporais, setSinaisCorporais] = useState<string[]>(
    editingRecord?.sinaisCorporais ?? [],
  );
  const [contexto, setContexto] = useState<string[]>(
    editingRecord?.contexto ?? [],
  );
  const [esforcoMasking, setEsforcoMasking] = useState<
    0 | 1 | 2 | 3 | 4 | undefined
  >(editingRecord?.esforcoMasking);
  const [estadoResposta, setEstadoResposta] = useState<
    BodyResponseState | undefined
  >(editingRecord?.estadoResposta);
  const [recuperacao, setRecuperacao] = useState<RecoveryStatus | undefined>(
    editingRecord?.recuperacao,
  );
  const [rotuloOpcional, setRotuloOpcional] = useState<string[]>(
    editingRecord?.rotuloOpcional ?? [],
  );
  const [notaTexto, setNotaTexto] = useState<string>(
    editingRecord?.notaTexto ?? '',
  );
  const [notaAudioUrl, setNotaAudioUrl] = useState<string | undefined>(
    editingRecord?.notaAudioUrl,
  );
  const [datetimeLocal, setDatetimeLocal] = useState<string>(() =>
    editingRecord
      ? toLocalDatetimeInputValue(new Date(editingRecord.timestamp))
      : toLocalDatetimeInputValue(new Date()),
  );
  const [seloPrecisao, setSeloPrecisao] = useState<PrecisionStamp>(
    editingRecord && editingRecord.seloPrecisao !== 'ajustado'
      ? editingRecord.seloPrecisao
      : 'tempo_real',
  );

  // Voice recording state
  const recorderRef = useRef<AudioRecorderAdapter | null>(null);
  const audioPreviewRef = useRef<HTMLAudioElement | null>(null);
  const [isRecording, setIsRecording] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [micUnavailable, setMicUnavailable] = useState(false);
  const [isPlayingPreview, setIsPlayingPreview] = useState(false);

  // Validation and post-checkin JITAI state
  const [validationNotice, setValidationNotice] = useState('');
  const [savedEvaluation, setSavedEvaluation] = useState<{
    record: CheckinRecord;
    wasEdit: boolean;
    jitai: JitaiEvaluationResult;
  } | null>(null);

  const postSaveHeadingRef = useRef<HTMLHeadingElement | null>(null);

  // Sync mode or editingRecord changes when URL query changes
  useEffect(() => {
    if (editingRecord) {
      setMode(editingRecord.mode);
      setEnergia(editingRecord.energia);
      setCargaSensorial(editingRecord.cargaSensorial);
      setSinaisCorporais(editingRecord.sinaisCorporais);
      setContexto(editingRecord.contexto);
      setEsforcoMasking(editingRecord.esforcoMasking);
      setEstadoResposta(editingRecord.estadoResposta);
      setRecuperacao(editingRecord.recuperacao);
      setRotuloOpcional(editingRecord.rotuloOpcional ?? []);
      setNotaTexto(editingRecord.notaTexto ?? '');
      setNotaAudioUrl(editingRecord.notaAudioUrl);
      setDatetimeLocal(
        toLocalDatetimeInputValue(new Date(editingRecord.timestamp)),
      );
      setSeloPrecisao(
        editingRecord.seloPrecisao === 'ajustado'
          ? 'memoria'
          : editingRecord.seloPrecisao,
      );
      setSavedEvaluation(null);
      setValidationNotice('');
    } else {
      const paramMode = searchParams.get('modo');
      if (
        paramMode === 'relampago' ||
        paramMode === 'corpo_ambiente' ||
        paramMode === 'energia_masking'
      ) {
        setMode(paramMode);
      }
    }
  }, [editingRecord, searchParams]);

  // Cleanup recorder on unmount
  useEffect(() => {
    return () => {
      recorderRef.current?.cancel();
    };
  }, []);

  // Move focus smoothly to JITAI post-save heading after saving
  useEffect(() => {
    if (savedEvaluation && postSaveHeadingRef.current) {
      postSaveHeadingRef.current.focus();
    }
  }, [savedEvaluation]);

  const hasAlexithymiaOption = sinaisCorporais.includes('nao_identifico');

  const toggleArrayItem = (
    list: string[],
    setter: React.Dispatch<React.SetStateAction<string[]>>,
    code: string,
  ) => {
    setValidationNotice('');
    if (list.includes(code)) {
      setter(list.filter((item) => item !== code));
    } else {
      setter([...list, code]);
    }
  };

  const handleStartRecording = async () => {
    setValidationNotice('');
    if (!recorderRef.current) {
      recorderRef.current = new AudioRecorderAdapter();
    }
    const started = await recorderRef.current.start({
      onTick: (seconds) => setRecordingSeconds(seconds),
      onStop: (dataUrl) => {
        setIsRecording(false);
        setNotaAudioUrl(dataUrl);
        announcePolite(t('checkin.voice_ready_real'));
      },
      onError: () => {
        setIsRecording(false);
        setMicUnavailable(true);
        announcePolite(t('checkin.voice_permission_notice'));
      },
    });
    if (started) {
      setIsRecording(true);
    }
  };

  const handleStopRecording = () => {
    recorderRef.current?.stop();
    setIsRecording(false);
  };

  const handleUseDemoVoiceNote = () => {
    setValidationNotice('');
    const demoUrl = createDemoVoiceNoteDataUrl();
    setNotaAudioUrl(demoUrl);
    announcePolite(t('checkin.voice_ready_demo'));
  };

  const handleRemoveVoiceNote = () => {
    if (audioPreviewRef.current) {
      audioPreviewRef.current.pause();
    }
    setIsPlayingPreview(false);
    setNotaAudioUrl(undefined);
    announcePolite(t('checkin.voice_removed_status'));
  };

  const handleToggleAudioPreview = () => {
    const audio = audioPreviewRef.current;
    if (!audio) return;
    if (audio.paused) {
      void audio.play();
      setIsPlayingPreview(true);
    } else {
      audio.pause();
      setIsPlayingPreview(false);
    }
  };

  const handleResetForNewCheckin = () => {
    setSavedEvaluation(null);
    setValidationNotice('');
    setEnergia(undefined);
    setCargaSensorial(undefined);
    setSinaisCorporais([]);
    setContexto([]);
    setEsforcoMasking(undefined);
    setEstadoResposta(undefined);
    setRecuperacao(undefined);
    setRotuloOpcional([]);
    setNotaTexto('');
    setNotaAudioUrl(undefined);
    setDatetimeLocal(toLocalDatetimeInputValue(new Date()));
    setSeloPrecisao('tempo_real');
    if (editId) {
      setSearchParams({});
    }
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();

    if (isRecording) {
      recorderRef.current?.stop();
      setIsRecording(false);
    }

    const effectiveSignals = mode === 'corpo_ambiente' ? sinaisCorporais : editingRecord ? sinaisCorporais : [];
    const effectiveContexts = mode === 'corpo_ambiente' ? contexto : editingRecord ? contexto : [];
    const effectiveStates =
      mode === 'corpo_ambiente' && !effectiveSignals.includes('nao_identifico')
        ? rotuloOpcional
        : [];
    const effectiveSensory =
      mode === 'relampago' || mode === 'corpo_ambiente'
        ? cargaSensorial
        : editingRecord
          ? cargaSensorial
          : undefined;
    const effectiveMasking =
      mode === 'energia_masking'
        ? esforcoMasking
        : editingRecord
          ? esforcoMasking
          : undefined;
    const effectiveReaction =
      mode === 'energia_masking'
        ? estadoResposta
        : editingRecord
          ? estadoResposta
          : undefined;
    const effectiveRecovery =
      mode === 'energia_masking'
        ? recuperacao
        : editingRecord
          ? recuperacao
          : undefined;
    const trimmedNote = mode === 'relampago' && !editingRecord ? '' : notaTexto.trim();
    const effectiveAudio = mode === 'relampago' && !editingRecord ? undefined : notaAudioUrl;

    const hasAnyInput =
      energia !== undefined ||
      effectiveSensory !== undefined ||
      effectiveSignals.length > 0 ||
      effectiveContexts.length > 0 ||
      effectiveMasking !== undefined ||
      effectiveReaction !== undefined ||
      effectiveRecovery !== undefined ||
      effectiveStates.length > 0 ||
      trimmedNote.length > 0 ||
      Boolean(effectiveAudio);

    if (!hasAnyInput) {
      const msg = t('checkin.validation_empty');
      setValidationNotice(msg);
      announcePolite(msg);
      return;
    }

    setValidationNotice('');

    const parsedDate = datetimeLocal ? new Date(datetimeLocal) : new Date();
    const isoTimestamp = Number.isNaN(parsedDate.getTime())
      ? new Date().toISOString()
      : parsedDate.toISOString();

    let savedRecord: CheckinRecord;
    let wasEdit = false;

    if (editingRecord) {
      const updated = updateCheckin(editingRecord.id, {
        timestamp: isoTimestamp,
        mode,
        energia,
        cargaSensorial: effectiveSensory,
        sinaisCorporais: effectiveSignals,
        contexto: effectiveContexts,
        esforcoMasking: effectiveMasking,
        estadoResposta: effectiveReaction,
        recuperacao: effectiveRecovery,
        rotuloOpcional: effectiveStates.length > 0 ? effectiveStates : undefined,
        notaTexto: trimmedNote || undefined,
        notaAudioUrl: effectiveAudio,
      });
      savedRecord = updated ?? editingRecord;
      wasEdit = true;
    } else {
      savedRecord = addCheckin({
        timestamp: isoTimestamp,
        mode,
        energia,
        cargaSensorial: effectiveSensory,
        sinaisCorporais: effectiveSignals,
        contexto: effectiveContexts,
        esforcoMasking: effectiveMasking,
        estadoResposta: effectiveReaction,
        recuperacao: effectiveRecovery,
        rotuloOpcional: effectiveStates.length > 0 ? effectiveStates : undefined,
        notaTexto: trimmedNote || undefined,
        notaAudioUrl: effectiveAudio,
        seloPrecisao: mode === 'relampago' ? 'tempo_real' : seloPrecisao,
      });
    }

    const latestCheckins = useAppStore.getState().checkins;
    const jitaiResult = defaultJitaiEngine.evaluate({
      current: savedRecord,
      allCheckinsIncludingCurrent: latestCheckins,
      libraryFeedback,
      preferredStyle: preferences.communicationStyle,
    });

    setSavedEvaluation({
      record: savedRecord,
      wasEdit,
      jitai: jitaiResult,
    });

    announcePolite(
      wasEdit ? t('checkin.jitai.updated_title') : t('checkin.jitai.saved_title'),
    );
  };

  const triggerSummaryText = useMemo(() => {
    if (!savedEvaluation) return '';
    return savedEvaluation.jitai.triggerReasons
      .slice(0, 3)
      .map((reason) => t(reason.labelKey))
      .join(', ');
  }, [savedEvaluation, t]);

  return (
    <div className="space-y-6">
      <header className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
        <div className="space-y-2 max-w-2xl">
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-text">
            {t('checkin.title')}
          </h1>
          <p className="text-base text-text-muted leading-relaxed">
            {t('checkin.subtitle')}
          </p>
        </div>

        <Link
          to="/historico"
          className="min-h-[3rem] px-4 py-2.5 rounded-xl border border-border-strong bg-surface text-text font-semibold inline-flex items-center justify-center gap-2 shrink-0 hover:bg-surface-muted"
        >
          <History className="w-4 h-4 text-primary shrink-0" aria-hidden="true" />
          <span>{t('checkin.history_link')}</span>
        </Link>
      </header>

      {editingRecord && !savedEvaluation && (
        <div
          role="status"
          className="sinalia-card rounded-2xl border-2 border-border-strong bg-surface-muted p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
        >
          <p className="text-sm sm:text-base font-medium text-text">
            {t('checkin.edit_banner')}
          </p>
          <Link
            to="/historico"
            className="min-h-[2.75rem] px-4 py-2 rounded-xl border border-border-strong bg-surface text-text font-semibold inline-flex items-center justify-center shrink-0 hover:bg-bg"
          >
            {t('checkin.edit_cancel')}
          </Link>
        </div>
      )}

      {savedEvaluation ? (
        <section
          aria-labelledby="post-checkin-jitai-heading"
          className="sinalia-card rounded-2xl border-2 border-border-strong bg-surface p-5 sm:p-6 space-y-5 shadow-sm"
        >
          <div className="flex items-start gap-3">
            <CheckCircle2
              className="w-6 h-6 text-primary shrink-0 mt-0.5"
              aria-hidden="true"
            />
            <div className="space-y-1">
              <h2
                id="post-checkin-jitai-heading"
                ref={postSaveHeadingRef}
                tabIndex={-1}
                className="text-xl sm:text-2xl font-bold text-text focus:outline-none"
              >
                {savedEvaluation.wasEdit
                  ? t('checkin.jitai.updated_title')
                  : t('checkin.jitai.saved_title')}
              </h2>
              {savedEvaluation.jitai.recommendations.length > 0 &&
              triggerSummaryText ? (
                <p className="text-base text-text leading-relaxed">
                  {t('checkin.jitai.explain_intro', {
                    triggers: triggerSummaryText,
                  })}
                </p>
              ) : (
                <p className="text-base text-text-muted leading-relaxed">
                  {t('checkin.jitai.calm_no_trigger')}
                </p>
              )}
            </div>
          </div>

          {savedEvaluation.jitai.exploratoryTone && (
            <div className="rounded-xl border border-border bg-surface-muted p-4 text-sm sm:text-base text-text">
              {t('checkin.jitai.exploratory_note')}
            </div>
          )}

          {savedEvaluation.jitai.showCumulativeWearNote && (
            <div className="rounded-xl border-2 border-border-strong bg-surface-muted p-4 text-sm sm:text-base text-text font-medium">
              {t('checkin.jitai.cumulative_wear_note')}
            </div>
          )}

          {savedEvaluation.jitai.forcedDirectStyle &&
            savedEvaluation.jitai.recommendations.length > 0 && (
              <p className="text-sm text-text-muted">
                {t('checkin.jitai.forced_direct_note')}
              </p>
            )}

          {savedEvaluation.jitai.recommendations.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {savedEvaluation.jitai.recommendations.map((rec) => {
                const card = getLibraryCardById(rec.cardId);
                if (!card) return null;
                const instructionKey =
                  card.styleKeys[savedEvaluation.jitai.effectiveStyle];

                return (
                  <article
                    key={card.id}
                    className="rounded-xl border border-border-strong bg-bg p-4 sm:p-5 flex flex-col justify-between gap-4"
                  >
                    <div className="space-y-2.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-surface-muted text-text border border-border">
                          {t('library.card_number_prefix', {
                            number: card.number,
                          })}
                        </span>
                        <span className="text-xs font-medium text-text-muted inline-flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                          {t(card.durationKey)}
                        </span>
                        {rec.markedHelpfulBefore && (
                          <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-primary text-primary-fg">
                            {t('checkin.jitai.helpful_before_badge')}
                          </span>
                        )}
                      </div>

                      <h3 className="text-lg font-bold text-text">
                        {t(card.titleKey)}
                      </h3>

                      <p className="text-sm sm:text-base text-text leading-relaxed">
                        {t(instructionKey)}
                      </p>

                      {rec.adaptationNoteKey && (
                        <p className="text-sm font-medium text-text bg-surface-muted rounded-lg p-3 border border-border">
                          {t(rec.adaptationNoteKey)}
                        </p>
                      )}
                    </div>

                    <Link
                      to={`/biblioteca?carta=${card.id}&origem=checkin`}
                      className="min-h-[3rem] px-4 py-2.5 rounded-xl bg-primary text-primary-fg font-semibold inline-flex items-center justify-center gap-2 hover:opacity-95"
                    >
                      <Sparkles className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>{t('checkin.jitai.open_card_cta')}</span>
                      <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                    </Link>
                  </article>
                );
              })}
            </div>
          )}

          {/* JITAI Receptivity: Equal visual weight between exploring library and calm silence / returning home */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
            <Link
              to="/biblioteca"
              className="min-h-[3.25rem] px-5 py-3 rounded-xl border-2 border-border-strong bg-surface text-text font-semibold inline-flex items-center justify-center gap-2 hover:bg-surface-muted"
            >
              <BookOpen className="w-5 h-5 text-primary shrink-0" aria-hidden="true" />
              <span>{t('checkin.jitai.view_all_library_cta')}</span>
            </Link>

            <button
              type="button"
              onClick={() => navigate('/')}
              className="min-h-[3.25rem] px-5 py-3 rounded-xl border-2 border-border-strong bg-surface text-text font-semibold inline-flex items-center justify-center gap-2 hover:bg-surface-muted"
            >
              <Home className="w-5 h-5 text-primary shrink-0" aria-hidden="true" />
              <span>{t('checkin.jitai.not_now_home_cta')}</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-4 pt-1">
            <button
              type="button"
              onClick={handleResetForNewCheckin}
              className="min-h-[2.75rem] px-3 py-1.5 rounded-lg text-sm font-semibold text-primary underline underline-offset-4"
            >
              {t('checkin.jitai.new_checkin_cta')}
            </button>
            <Link
              to="/historico"
              className="min-h-[2.75rem] px-3 py-1.5 rounded-lg text-sm font-semibold text-primary underline underline-offset-4 inline-flex items-center"
            >
              {t('checkin.history_link')}
            </Link>
          </div>
        </section>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-6" noValidate>
          {/* 1.1 Mode Selector */}
          <section className="sinalia-card rounded-2xl border border-border bg-surface p-5 sm:p-6">
            <SegmentedScale<CheckinMode>
              legend={t('checkin.mode_legend')}
              value={mode}
              onChange={(nextMode) => {
                setMode(nextMode);
                setValidationNotice('');
              }}
              columnsClassName="grid-cols-1 lg:grid-cols-3"
              options={[
                {
                  value: 'relampago',
                  label: t('checkin.mode_relampago_label'),
                  description: t('checkin.mode_relampago_desc'),
                },
                {
                  value: 'corpo_ambiente',
                  label: t('checkin.mode_corpo_ambiente_label'),
                  description: t('checkin.mode_corpo_ambiente_desc'),
                },
                {
                  value: 'energia_masking',
                  label: t('checkin.mode_energia_masking_label'),
                  description: t('checkin.mode_energia_masking_desc'),
                },
              ]}
            />
          </section>

          {/* 2.1 Battery / Energy (shown in all 3 modes) */}
          <section className="sinalia-card rounded-2xl border border-border bg-surface p-5 sm:p-6">
            <SegmentedScale<1 | 2 | 3 | 4 | 5>
              legend={t('checkin.energy_legend')}
              value={energia}
              onChange={(val) => {
                setEnergia(val);
                setValidationNotice('');
              }}
              columnsClassName="grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5"
              options={[
                { value: 1, numberBadge: 1, label: t('checkin.energy_1') },
                { value: 2, numberBadge: 2, label: t('checkin.energy_2') },
                { value: 3, numberBadge: 3, label: t('checkin.energy_3') },
                { value: 4, numberBadge: 4, label: t('checkin.energy_4') },
                { value: 5, numberBadge: 5, label: t('checkin.energy_5') },
              ]}
            />
          </section>

          {/* 2.2 Sensory / Environment Weight (Modes A & B) */}
          {(mode === 'relampago' || mode === 'corpo_ambiente') && (
            <section className="sinalia-card rounded-2xl border border-border bg-surface p-5 sm:p-6">
              <SegmentedScale<1 | 2 | 3 | 4 | 5>
                legend={t('checkin.sensory_legend')}
                value={cargaSensorial}
                onChange={(val) => {
                  setCargaSensorial(val);
                  setValidationNotice('');
                }}
                columnsClassName="grid-cols-1 sm:grid-cols-5"
                options={[
                  { value: 1, numberBadge: 1, label: t('checkin.sensory_1') },
                  { value: 2, numberBadge: 2, label: t('checkin.sensory_2') },
                  { value: 3, numberBadge: 3, label: t('checkin.sensory_3') },
                  { value: 4, numberBadge: 4, label: t('checkin.sensory_4') },
                  { value: 5, numberBadge: 5, label: t('checkin.sensory_5') },
                ]}
              />
            </section>
          )}

          {/* Mode B: 2.3 Body-First, 2.4 CIF Context, 2.6 Optional State */}
          {mode === 'corpo_ambiente' && (
            <>
              <section className="sinalia-card rounded-2xl border border-border bg-surface p-5 sm:p-6">
                <fieldset className="w-full border-0 p-0 m-0">
                  <legend className="text-base font-bold text-text mb-1">
                    {t('checkin.body_legend')}
                  </legend>
                  <p className="text-sm text-text-muted mb-3">
                    {t('checkin.body_helper')}
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {BODY_SIGNAL_CODES.map((code) => (
                      <SelectableChip
                        key={code}
                        label={t(`checkin.signals.${code}`)}
                        selected={sinaisCorporais.includes(code)}
                        onToggle={() =>
                          toggleArrayItem(
                            sinaisCorporais,
                            setSinaisCorporais,
                            code,
                          )
                        }
                      />
                    ))}
                  </div>
                </fieldset>
              </section>

              <section className="sinalia-card rounded-2xl border border-border bg-surface p-5 sm:p-6">
                <fieldset className="w-full border-0 p-0 m-0">
                  <legend className="text-base font-bold text-text mb-1">
                    {t('checkin.context_legend')}
                  </legend>
                  <p className="text-sm text-text-muted mb-3">
                    {t('checkin.context_helper')}
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-2.5">
                    {CONTEXT_CODES.map((code) => (
                      <SelectableChip
                        key={code}
                        label={t(`checkin.contexts.${code}`)}
                        selected={contexto.includes(code)}
                        onToggle={() =>
                          toggleArrayItem(contexto, setContexto, code)
                        }
                      />
                    ))}
                  </div>
                </fieldset>
              </section>

              {hasAlexithymiaOption ? (
                <div
                  role="status"
                  className="sinalia-card rounded-2xl border border-border bg-surface-muted p-4 text-sm sm:text-base text-text"
                >
                  {t('checkin.alexithymia_calm_note')}
                </div>
              ) : (
                <section className="sinalia-card rounded-2xl border border-border bg-surface p-5 sm:p-6">
                  <fieldset className="w-full border-0 p-0 m-0">
                    <legend className="text-base font-bold text-text mb-1">
                      {t('checkin.state_legend')}
                    </legend>
                    <p className="text-sm text-text-muted mb-3">
                      {t('checkin.state_helper')}
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-2.5">
                      {OPTIONAL_STATE_CODES.map((code) => (
                        <SelectableChip
                          key={code}
                          label={t(`checkin.states.${code}`)}
                          selected={rotuloOpcional.includes(code)}
                          onToggle={() =>
                            toggleArrayItem(
                              rotuloOpcional,
                              setRotuloOpcional,
                              code,
                            )
                          }
                        />
                      ))}
                    </div>
                  </fieldset>
                </section>
              )}
            </>
          )}

          {/* Mode C: 2.5 Masking, Body Reaction & Recovery */}
          {mode === 'energia_masking' && (
            <section className="sinalia-card rounded-2xl border border-border bg-surface p-5 sm:p-6 space-y-6">
              <SegmentedScale<0 | 1 | 2 | 3 | 4>
                legend={t('checkin.masking_legend')}
                value={esforcoMasking}
                onChange={(val) => {
                  setEsforcoMasking(val);
                  setValidationNotice('');
                }}
                columnsClassName="grid-cols-1 sm:grid-cols-5"
                options={[
                  { value: 0, numberBadge: 0, label: t('checkin.masking_0') },
                  { value: 1, numberBadge: 1, label: t('checkin.masking_1') },
                  { value: 2, numberBadge: 2, label: t('checkin.masking_2') },
                  { value: 3, numberBadge: 3, label: t('checkin.masking_3') },
                  { value: 4, numberBadge: 4, label: t('checkin.masking_4') },
                ]}
              />

              <SegmentedScale<BodyResponseState>
                legend={t('checkin.reaction_legend')}
                value={estadoResposta}
                onChange={(val) => {
                  setEstadoResposta(val);
                  setValidationNotice('');
                }}
                columnsClassName="grid-cols-1 sm:grid-cols-2 lg:grid-cols-3"
                options={[
                  { value: 'estavel', label: t('checkin.reaction_estavel') },
                  { value: 'agitado', label: t('checkin.reaction_agitado') },
                  {
                    value: 'desligando',
                    label: t('checkin.reaction_desligando'),
                  },
                ]}
              />

              <SegmentedScale<RecoveryStatus>
                legend={t('checkin.recovery_legend')}
                value={recuperacao}
                onChange={(val) => {
                  setRecuperacao(val);
                  setValidationNotice('');
                }}
                columnsClassName="grid-cols-1 sm:grid-cols-2 lg:grid-cols-3"
                options={[
                  { value: 'sim', label: t('checkin.recovery_sim') },
                  { value: 'pouco', label: t('checkin.recovery_pouco') },
                  { value: 'nao', label: t('checkin.recovery_nao') },
                ]}
              />
            </section>
          )}

          {/* Multimodal Personal Diary & Precision Stamp (Modes B & C) */}
          {mode !== 'relampago' && (
            <>
              <details
                open={Boolean(notaTexto || notaAudioUrl)}
                className="sinalia-card rounded-2xl border border-border bg-surface p-5 sm:p-6"
              >
                <summary className="cursor-pointer font-bold text-base text-text min-h-[2.75rem] flex items-center gap-2">
                  <FileText
                    className="w-5 h-5 text-primary shrink-0"
                    aria-hidden="true"
                  />
                  <span>{t('checkin.diary_summary')}</span>
                </summary>

                <div className="pt-4 space-y-5">
                  <div className="space-y-1.5">
                    <label
                      htmlFor="checkin-diary-textarea"
                      className="block text-base font-semibold text-text"
                    >
                      {t('checkin.diary_text_label')}
                    </label>
                    <p
                      id="checkin-diary-helper"
                      className="text-sm text-text-muted"
                    >
                      {t('checkin.diary_text_helper')}
                    </p>
                    <textarea
                      id="checkin-diary-textarea"
                      aria-describedby="checkin-diary-helper"
                      rows={3}
                      value={notaTexto}
                      onChange={(e) => {
                        setNotaTexto(e.target.value);
                        setValidationNotice('');
                      }}
                      placeholder={t('checkin.diary_text_placeholder')}
                      className="w-full rounded-xl border border-border bg-bg px-4 py-3 text-base text-text placeholder:text-text-muted/75"
                    />
                  </div>

                  {/* Voice Note Recorder + Explicit Prototype Fallback */}
                  <div className="space-y-3 pt-2 border-t border-border">
                    <p className="text-base font-semibold text-text">
                      {t('checkin.voice_section_label')}
                    </p>

                    {micUnavailable && !notaAudioUrl && (
                      <div
                        role="status"
                        className="rounded-xl border border-border-strong bg-surface-muted p-3.5 text-sm text-text"
                      >
                        {t('checkin.voice_permission_notice')}
                      </div>
                    )}

                    {isRecording ? (
                      <div className="rounded-xl border-2 border-border-strong bg-surface-muted p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                        <span className="text-base font-semibold text-text">
                          {t('checkin.voice_recording_timer', {
                            seconds: recordingSeconds,
                          })}
                        </span>
                        <button
                          type="button"
                          onClick={handleStopRecording}
                          className="min-h-[3rem] px-4 py-2.5 rounded-xl bg-primary text-primary-fg font-semibold inline-flex items-center justify-center gap-2"
                        >
                          <Square
                            className="w-4 h-4 shrink-0"
                            aria-hidden="true"
                          />
                          <span>{t('checkin.voice_stop_btn')}</span>
                        </button>
                      </div>
                    ) : notaAudioUrl ? (
                      <div className="rounded-xl border border-border-strong bg-surface-muted p-4 space-y-3">
                        <div className="flex items-center gap-2 text-sm font-semibold text-text">
                          <Volume2
                            className="w-4 h-4 text-primary shrink-0"
                            aria-hidden="true"
                          />
                          <span>
                            {isDemoVoiceNoteUrl(notaAudioUrl)
                              ? t('checkin.voice_ready_demo')
                              : t('checkin.voice_ready_real')}
                          </span>
                        </div>

                        <audio
                          ref={audioPreviewRef}
                          src={notaAudioUrl}
                          controls
                          onPlay={() => setIsPlayingPreview(true)}
                          onPause={() => setIsPlayingPreview(false)}
                          onEnded={() => setIsPlayingPreview(false)}
                          className="w-full"
                        />

                        <div className="flex flex-wrap gap-2.5">
                          <button
                            type="button"
                            onClick={handleToggleAudioPreview}
                            className="min-h-[3rem] px-4 py-2.5 rounded-xl border border-border-strong bg-surface text-text font-semibold inline-flex items-center justify-center gap-2 hover:bg-bg"
                          >
                            {isPlayingPreview ? (
                              <Pause
                                className="w-4 h-4 shrink-0"
                                aria-hidden="true"
                              />
                            ) : (
                              <Play
                                className="w-4 h-4 shrink-0"
                                aria-hidden="true"
                              />
                            )}
                            <span>
                              {isPlayingPreview
                                ? t('checkin.voice_pause_btn')
                                : t('checkin.voice_listen_btn')}
                            </span>
                          </button>

                          <button
                            type="button"
                            onClick={handleRemoveVoiceNote}
                            className="min-h-[3rem] px-4 py-2.5 rounded-xl border border-border bg-surface text-text font-semibold inline-flex items-center justify-center gap-2 hover:border-border-strong"
                          >
                            <Trash2
                              className="w-4 h-4 shrink-0"
                              aria-hidden="true"
                            />
                            <span>{t('checkin.voice_remove_btn')}</span>
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="flex flex-wrap gap-3">
                        <button
                          type="button"
                          onClick={() => void handleStartRecording()}
                          className="min-h-[3rem] px-4 py-2.5 rounded-xl border border-border-strong bg-surface text-text font-semibold inline-flex items-center justify-center gap-2 hover:bg-surface-muted"
                        >
                          <Mic
                            className="w-4 h-4 text-primary shrink-0"
                            aria-hidden="true"
                          />
                          <span>{t('checkin.voice_record_btn')}</span>
                        </button>

                        <button
                          type="button"
                          onClick={handleUseDemoVoiceNote}
                          className={`min-h-[3rem] px-4 py-2.5 rounded-xl font-semibold inline-flex items-center justify-center gap-2 ${
                            micUnavailable
                              ? 'bg-primary text-primary-fg'
                              : 'border border-border bg-surface-muted text-text hover:border-border-strong'
                          }`}
                        >
                          <Volume2
                            className="w-4 h-4 shrink-0"
                            aria-hidden="true"
                          />
                          <span>{t('checkin.voice_demo_fallback_btn')}</span>
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </details>

              {/* Precision Stamp & Optional Timestamp */}
              <details
                open={Boolean(editingRecord || seloPrecisao !== 'tempo_real')}
                className="sinalia-card rounded-2xl border border-border bg-surface p-5 sm:p-6"
              >
                <summary className="cursor-pointer font-bold text-base text-text min-h-[2.75rem] flex items-center gap-2">
                  <Clock
                    className="w-5 h-5 text-primary shrink-0"
                    aria-hidden="true"
                  />
                  <span>{t('checkin.precision_summary')}</span>
                </summary>

                <div className="pt-4 space-y-5">
                  <div className="space-y-1.5 max-w-sm">
                    <label
                      htmlFor="checkin-datetime-input"
                      className="block text-base font-semibold text-text"
                    >
                      {t('checkin.datetime_label')}
                    </label>
                    <input
                      id="checkin-datetime-input"
                      type="datetime-local"
                      value={datetimeLocal}
                      onChange={(e) => setDatetimeLocal(e.target.value)}
                      className="min-h-[3rem] w-full rounded-xl border border-border bg-bg px-4 py-2.5 text-base text-text"
                    />
                  </div>

                  {!editingRecord && (
                    <SegmentedScale<PrecisionStamp>
                      legend={t('checkin.precision_legend')}
                      value={seloPrecisao}
                      onChange={setSeloPrecisao}
                      columnsClassName="grid-cols-1 sm:grid-cols-3"
                      options={[
                        {
                          value: 'tempo_real',
                          label: t('checkin.precision.tempo_real'),
                        },
                        {
                          value: 'memoria',
                          label: t('checkin.precision.memoria'),
                        },
                        {
                          value: 'estimativa',
                          label: t('checkin.precision.estimativa'),
                        },
                      ]}
                    />
                  )}
                </div>
              </details>
            </>
          )}

          {validationNotice && (
            <div
              role="status"
              className="rounded-xl border-2 border-border-strong bg-surface-muted p-4 text-base font-medium text-text"
            >
              {validationNotice}
            </div>
          )}

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            <button
              type="submit"
              className="min-h-[3.5rem] px-6 py-3.5 rounded-xl bg-primary text-primary-fg font-bold text-base inline-flex items-center justify-center gap-2 shadow-sm hover:opacity-95"
            >
              <CheckCircle2 className="w-5 h-5 shrink-0" aria-hidden="true" />
              <span>
                {editingRecord
                  ? t('checkin.update_btn')
                  : t('checkin.save_btn')}
              </span>
            </button>
          </div>
        </form>
      )}
    </div>
  );
};
