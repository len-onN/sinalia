import React from 'react';
import { Check } from 'lucide-react';

export interface SegmentedOption<T extends string | number> {
  value: T;
  label: string;
  description?: string;
  numberBadge?: string | number;
}

interface SegmentedScaleProps<T extends string | number> {
  legend: string;
  helperText?: string;
  options: Array<SegmentedOption<T>>;
  value: T | undefined;
  onChange: (value: T) => void;
  crisisSize?: boolean;
  columnsClassName?: string;
}

/**
 * Substituto acessível a sliders (Zero Sliders — WCAG 2.2 / W3C COGA):
 * Usa <fieldset> + <legend> + botões segmentados com alvo >= 48x48px (>= 56px em crise)
 * e dupla indicação visual (borda reforçada + ícone ✓ + aria-checked).
 */
export function SegmentedScale<T extends string | number>({
  legend,
  helperText,
  options,
  value,
  onChange,
  crisisSize = false,
  columnsClassName = 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3',
}: SegmentedScaleProps<T>): React.ReactElement {
  return (
    <fieldset className="w-full min-w-0 border-0 p-0 m-0">
      <legend className="text-base font-bold text-text mb-1">{legend}</legend>
      {helperText && (
        <p className="text-sm text-text-muted mb-3">{helperText}</p>
      )}
      <div
        role="radiogroup"
        className={`grid gap-2.5 ${columnsClassName}`}
      >
        {options.map((option) => {
          const isSelected = value === option.value;
          return (
            <button
              key={String(option.value)}
              type="button"
              role="radio"
              aria-checked={isSelected}
              onClick={() => onChange(option.value)}
              className={`w-full min-w-0 text-left rounded-xl px-3.5 py-3 flex items-start justify-between gap-2.5 transition-colors ${
                crisisSize ? 'min-h-[3.5rem]' : 'min-h-[3rem]'
              } ${
                isSelected
                  ? 'border-2 border-border-strong bg-primary text-primary-fg font-semibold shadow-sm'
                  : 'border border-border bg-surface text-text hover:border-border-strong'
              }`}
            >
              <span className="flex flex-col gap-0.5 min-w-0 flex-1 break-words">
                <span className="inline-flex items-start gap-2 text-base leading-snug min-w-0">
                  {option.numberBadge !== undefined && (
                    <span
                      className={`inline-flex items-center justify-center shrink-0 w-6 h-6 rounded-md text-sm font-bold mt-0.5 ${
                        isSelected
                          ? 'bg-primary-fg text-primary'
                          : 'bg-surface-muted text-text'
                      }`}
                    >
                      {option.numberBadge}
                    </span>
                  )}
                  <span className="min-w-0 break-words">{option.label}</span>
                </span>
                {option.description && (
                  <span
                    className={`text-sm font-normal break-words ${
                      isSelected ? 'text-primary-fg/95' : 'text-text-muted'
                    }`}
                  >
                    {option.description}
                  </span>
                )}
              </span>
              {isSelected && (
                <span
                  aria-hidden="true"
                  className="inline-flex items-center justify-center shrink-0 w-6 h-6 rounded-full bg-primary-fg text-primary mt-0.5"
                >
                  <Check className="w-4 h-4 stroke-[3]" />
                </span>
              )}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}
