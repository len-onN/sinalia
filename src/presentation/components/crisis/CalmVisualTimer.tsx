import React, { useEffect, useState } from 'react';
import { Pause, Play, Square } from 'lucide-react';
import { useLiveAnnouncer } from '../a11y/LiveAnnouncer';
import { useTranslator } from '../../hooks/useText';

const TOTAL_SECONDS = 180; // 3 minutos

type TimerStatus = 'idle' | 'running' | 'paused' | 'done';

/**
 * Temporizador visual calmo de 3 minutos para o Degrau 1 de Crise Agora:
 * - Zero som, zero dígitos piscando ou contagem regressiva ansiogênica.
 * - Barra contínua silenciosa.
 * - Anuncia via aria-live="polite" apenas início, conclusão e ações explícitas do usuário.
 * - Alvos >= 56x56 px (min-h-[3.5rem]).
 */
export const CalmVisualTimer: React.FC = () => {
  const t = useTranslator();
  const { announcePolite } = useLiveAnnouncer();

  const [status, setStatus] = useState<TimerStatus>('idle');
  const [elapsedSeconds, setElapsedSeconds] = useState<number>(0);

  useEffect(() => {
    if (status !== 'running') {
      return;
    }

    const interval = window.setInterval(() => {
      setElapsedSeconds((prev) => {
        const next = prev + 1;
        if (next >= TOTAL_SECONDS) {
          setStatus('done');
          announcePolite(t('crisis.timer.completed_announce'));
          return TOTAL_SECONDS;
        }
        return next;
      });
    }, 1000);

    return () => window.clearInterval(interval);
  }, [status, announcePolite, t]);

  const handleStart = () => {
    setElapsedSeconds(0);
    setStatus('running');
    announcePolite(t('crisis.timer.started_announce'));
  };

  const handleTogglePause = () => {
    if (status === 'running') {
      setStatus('paused');
      announcePolite(t('crisis.timer.paused_announce'));
    } else if (status === 'paused') {
      setStatus('running');
      announcePolite(t('crisis.timer.started_announce'));
    }
  };

  const handleStop = () => {
    setStatus('idle');
    setElapsedSeconds(0);
    announcePolite(t('crisis.timer.stopped_announce'));
  };

  const progressPercentage = Math.min(
    100,
    Math.round((elapsedSeconds / TOTAL_SECONDS) * 100),
  );

  const statusText =
    status === 'running'
      ? t('crisis.timer.state_running')
      : status === 'paused'
        ? t('crisis.timer.state_paused')
        : status === 'done'
          ? t('crisis.timer.state_done')
          : t('crisis.timer.state_idle');

  return (
    <div className="rounded-2xl border-2 border-border-strong bg-surface p-5 space-y-4">
      <div className="space-y-1">
        <h3 className="text-lg sm:text-xl font-bold text-text">
          {t('crisis.timer.title')}
        </h3>
        <p className="text-sm sm:text-base text-text-muted">
          {t('crisis.timer.desc')}
        </p>
      </div>

      {/* Barra de progresso contínua e silenciosa (sem números piscando) */}
      <div className="space-y-2">
        <div
          role="progressbar"
          aria-label={t('crisis.timer.progress_aria')}
          aria-valuemin={0}
          aria-valuemax={TOTAL_SECONDS}
          aria-valuenow={elapsedSeconds}
          className="w-full h-5 rounded-full border-2 border-border-strong bg-bg overflow-hidden"
        >
          <div
            className="h-full bg-primary"
            style={{ width: `${progressPercentage}%` }}
          />
        </div>
        <p className="text-base font-semibold text-text">{statusText}</p>
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        {status === 'idle' || status === 'done' ? (
          <button
            type="button"
            onClick={handleStart}
            className="min-h-[3.5rem] min-w-[3.5rem] px-5 py-3.5 rounded-xl border-2 border-border-strong bg-primary text-primary-fg font-bold text-base inline-flex items-center justify-center gap-2.5"
          >
            <Play className="w-5 h-5 shrink-0" aria-hidden="true" />
            <span>{t('crisis.timer.start_cta')}</span>
          </button>
        ) : (
          <>
            <button
              type="button"
              onClick={handleTogglePause}
              className="min-h-[3.5rem] min-w-[3.5rem] px-5 py-3.5 rounded-xl border-2 border-border-strong bg-primary text-primary-fg font-bold text-base inline-flex items-center justify-center gap-2.5"
            >
              {status === 'running' ? (
                <>
                  <Pause className="w-5 h-5 shrink-0" aria-hidden="true" />
                  <span>{t('crisis.timer.pause_cta')}</span>
                </>
              ) : (
                <>
                  <Play className="w-5 h-5 shrink-0" aria-hidden="true" />
                  <span>{t('crisis.timer.resume_cta')}</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleStop}
              className="min-h-[3.5rem] min-w-[3.5rem] px-5 py-3.5 rounded-xl border-2 border-border-strong bg-surface text-text font-bold text-base inline-flex items-center justify-center gap-2.5"
            >
              <Square className="w-5 h-5 shrink-0" aria-hidden="true" />
              <span>{t('crisis.timer.stop_cta')}</span>
            </button>
          </>
        )}
      </div>
    </div>
  );
};
