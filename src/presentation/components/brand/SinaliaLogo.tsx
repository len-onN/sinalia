import React from 'react';
import { useText } from '../../hooks/useText';

interface SinaliaLogoProps {
  compact?: boolean;
  className?: string;
}

/**
 * Vetor oficial da identidade visual Sinalia (docs/brand/sinalia-logo-oficial.jpg):
 * Dois semiarcos abertos em simetria rotacional formando um "S" acolhedor ao redor
 * de um ponto central estável (zero peças de quebra-cabeça, baixa carga visual W3C COGA).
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
        width="38"
        height="38"
        viewBox="10 12 80 76"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        {/* Semiarco superior-direito (180°) */}
        <path
          d="M 33.5 45 A 24 24 0 0 1 81.5 45"
          stroke="var(--logo-arc)"
          strokeWidth="7.4"
          strokeLinecap="round"
        />
        {/* Semiarco inferior-esquerdo em simetria rotacional de 180° */}
        <path
          d="M 66.5 55 A 24 24 0 0 1 18.5 55"
          stroke="var(--logo-arc)"
          strokeWidth="7.4"
          strokeLinecap="round"
        />
        {/* Núcleo central sereno */}
        <circle cx="50" cy="50" r="7.4" fill="var(--logo-core)" />
      </svg>
      <span className="flex flex-col leading-tight">
        <span className="text-lg font-bold tracking-tight text-text">
          {brandName}
        </span>
        {!compact && (
          <span className="text-xs text-text-muted hidden sm:inline">
            {brandTagline}
          </span>
        )}
      </span>
    </span>
  );
};
