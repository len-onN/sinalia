import React from 'react';
import { useText } from '../../hooks/useText';

interface SinaliaLogoProps {
  compact?: boolean;
  className?: string;
}

/**
 * Vetor oficial do logotipo Sinalia:
 * Conceito não infantilizado (zero peças de quebra-cabeça) — ondas concêntricas
 * serenas e núcleo estável representando percepção do sinal interno e acolhimento.
 */
export const SinaliaLogo: React.FC<SinaliaLogoProps> = ({
  compact = false,
  className = '',
}) => {
  const brandName = useText('brand.name');
  const brandTagline = useText('brand.subtitle');

  return (
    <span className={`inline-flex items-center gap-2.5 select-none ${className}`}>
      <svg
        width="36"
        height="36"
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect
          x="2"
          y="2"
          width="60"
          height="60"
          rx="16"
          fill="var(--color-primary)"
          stroke="var(--color-border-strong)"
          strokeWidth="2"
        />
        <circle cx="32" cy="32" r="6.5" fill="var(--color-primary-fg)" />
        <path
          d="M19 32C19 24.8203 24.8203 19 32 19C39.1797 19 45 24.8203 45 32"
          stroke="var(--color-primary-fg)"
          strokeWidth="4"
          strokeLinecap="round"
        />
        <path
          d="M45 32C45 39.1797 39.1797 45 32 45C27.2 45 23.1 42.5 20.9 38.8"
          stroke="var(--logo-accent)"
          strokeWidth="4"
          strokeLinecap="round"
        />
        <path
          d="M12 32C12 20.9543 20.9543 12 32 12C43.0457 12 52 20.9543 52 32"
          stroke="var(--color-primary-fg)"
          strokeOpacity="0.82"
          strokeWidth="3.2"
          strokeLinecap="round"
        />
      </svg>
      <span className="flex flex-col leading-tight">
        <span className="text-lg font-bold tracking-tight text-text">{brandName}</span>
        {!compact && (
          <span className="text-xs text-text-muted hidden sm:inline">
            {brandTagline}
          </span>
        )}
      </span>
    </span>
  );
};
