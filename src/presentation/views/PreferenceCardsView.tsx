import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { useText } from '../hooks/useText';

export const PreferenceCardsView: React.FC = () => {
  const title = useText('placeholders.cards_title');
  const body = useText('placeholders.cards_body');
  const backHome = useText('placeholders.back_home');

  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-text">
          {title}
        </h1>
      </header>

      <section className="sinalia-card rounded-2xl border border-border bg-surface p-5 sm:p-6 space-y-4">
        <p className="text-base text-text leading-relaxed">{body}</p>
        <Link
          to="/"
          className="min-h-[3rem] px-4 py-2.5 rounded-xl bg-primary text-primary-fg font-semibold inline-flex items-center gap-2"
        >
          <ArrowLeft className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{backHome}</span>
        </Link>
      </section>
    </div>
  );
};
