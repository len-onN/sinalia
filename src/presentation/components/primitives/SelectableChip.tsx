import React from 'react';
import { Check } from 'lucide-react';
import { useText } from '../../hooks/useText';

interface SelectableChipProps {
  label: string;
  description?: string;
  selected: boolean;
  onToggle: () => void;
  showBadgeText?: boolean;
  crisisSize?: boolean;
}

export const SelectableChip: React.FC<SelectableChipProps> = ({
  label,
  description,
  selected,
  onToggle,
  showBadgeText = false,
  crisisSize = false,
}) => {
  const selectedBadge = useText('a11y.selected_badge');

  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={selected}
      onClick={onToggle}
      className={`w-full text-left rounded-xl px-4 py-3.5 flex items-start justify-between gap-3 transition-colors ${
        crisisSize ? 'min-h-[3.5rem]' : 'min-h-[3rem]'
      } ${
        selected
          ? 'border-2 border-border-strong bg-primary text-primary-fg font-semibold shadow-sm'
          : 'border border-border bg-surface text-text hover:border-border-strong'
      }`}
    >
      <span className="flex flex-col gap-1">
        <span className="text-base leading-snug">{label}</span>
        {description && (
          <span
            className={`text-sm font-normal ${
              selected ? 'text-primary-fg/95' : 'text-text-muted'
            }`}
          >
            {description}
          </span>
        )}
      </span>
      <span className="shrink-0 flex items-center gap-1.5 mt-0.5">
        {selected && showBadgeText && (
          <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-primary-fg text-primary whitespace-nowrap">
            {selectedBadge}
          </span>
        )}
        {selected && !showBadgeText && (
          <span
            aria-hidden="true"
            className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-primary-fg text-primary"
          >
            <Check className="w-4 h-4 stroke-[3]" />
          </span>
        )}
      </span>
    </button>
  );
};
