import React from 'react';
import { useText } from '../../hooks/useText';

export const SkipLink: React.FC = () => {
  const label = useText('a11y.skip_to_main');

  return (
    <a
      href="#conteudo-principal"
      className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:min-h-[3rem] focus:px-5 focus:py-3 focus:rounded-lg focus:bg-primary focus:text-primary-fg focus:font-semibold focus:shadow-lg"
    >
      {label}
    </a>
  );
};
