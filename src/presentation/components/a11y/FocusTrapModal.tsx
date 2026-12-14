import React, { useEffect, useId, useRef } from 'react';
import { X } from 'lucide-react';
import { useText } from '../../hooks/useText';

interface FocusTrapModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  fullscreen?: boolean;
  highContrast?: boolean;
  children: React.ReactNode;
}

const FOCUSABLE_SELECTOR =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

export const FocusTrapModal: React.FC<FocusTrapModalProps> = ({
  isOpen,
  onClose,
  title,
  fullscreen = false,
  highContrast = false,
  children,
}) => {
  const titleId = useId();
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const previousActiveRef = useRef<HTMLElement | null>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  const closeLabel = useText('a11y.close_modal');

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    previousActiveRef.current = document.activeElement as HTMLElement | null;

    const focusTimer = window.setTimeout(() => {
      const container = dialogRef.current;
      if (!container) return;
      const focusables = container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR);
      if (focusables.length > 0) {
        focusables[0].focus();
      } else {
        container.focus();
      }
    }, 10);

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onCloseRef.current();
        return;
      }

      if (event.key === 'Tab' && dialogRef.current) {
        const focusables = Array.from(
          dialogRef.current.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR),
        );
        if (focusables.length === 0) {
          event.preventDefault();
          return;
        }
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        const active = document.activeElement as HTMLElement | null;

        if (event.shiftKey) {
          if (active === first || !dialogRef.current.contains(active)) {
            event.preventDefault();
            last.focus();
          }
        } else if (active === last || !dialogRef.current.contains(active)) {
          event.preventDefault();
          first.focus();
        }
      }
    };

    document.addEventListener('keydown', handleKeyDown);

    return () => {
      window.clearTimeout(focusTimer);
      document.removeEventListener('keydown', handleKeyDown);
      if (previousActiveRef.current && typeof previousActiveRef.current.focus === 'function') {
        previousActiveRef.current.focus();
      }
    };
  }, [isOpen]);

  if (!isOpen) {
    return null;
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/75 p-3 sm:p-6 overflow-y-auto"
      role="presentation"
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className={`w-full my-auto border-2 shadow-2xl ${
          highContrast
            ? 'bg-black text-white border-white'
            : 'bg-surface text-text border-border-strong'
        } ${
          fullscreen
            ? 'min-h-[92vh] max-w-3xl rounded-2xl p-5 sm:p-8 flex flex-col justify-between'
            : 'max-w-lg rounded-2xl p-5 sm:p-6'
        }`}
      >
        <div>
          <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-border">
            <h2 id={titleId} className="text-xl sm:text-2xl font-bold leading-snug min-w-0 break-words">
              {title}
            </h2>
            <button
              type="button"
              onClick={onClose}
              className={`inline-flex items-center gap-2 min-h-[3rem] min-w-[3rem] px-3.5 py-2 rounded-xl border-2 font-semibold shrink-0 ${
                highContrast
                  ? 'border-white bg-neutral-900 text-white hover:bg-neutral-800'
                  : 'border-border bg-surface-muted text-text hover:border-border-strong'
              }`}
            >
              <X className="w-5 h-5 shrink-0" aria-hidden="true" />
              <span>{closeLabel}</span>
            </button>
          </div>
          <div className="mt-5">{children}</div>
        </div>
      </div>
    </div>
  );
};
