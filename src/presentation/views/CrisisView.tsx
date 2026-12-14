import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { useText } from '../hooks/useText';

export const CrisisView: React.FC = () => {
  const title = useText('placeholders.crisis_title');
  const body = useText('placeholders.crisis_body');
  const backHome = useText('placeholders.back_home');

  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-text">
          {title}
        </h1>
      </header>

      <section className="sinalia-card rounded-2xl border-2 border-border-strong bg-surface p-5 sm:p-6 space-y-4">
        <p className="text-base sm:text-lg text-text leading-relaxed">{body}</p>
        <Link
          to="/"
          className="min-h-[3.5rem] px-5 py-3.5 rounded-xl bg-primary text-primary-fg font-bold inline-flex items-center gap-2.5"
        >
          <ArrowLeft className="w-5 h-5 shrink-0" aria-hidden="true" />
          <span>{backHome}</span>
        </Link>
      </section>
    </div>
  );
};
