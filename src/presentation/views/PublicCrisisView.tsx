import React from 'react';
import { useParams } from 'react-router-dom';
import { Phone } from 'lucide-react';
import { SkipLink } from '../components/a11y/SkipLink';
import { useText } from '../hooks/useText';
import { useThemeSync } from '../hooks/useThemeSync';
import { useAppStore } from '../store/useAppStore';

/**
 * Rota pública estritamente isolada (/crise/demo e /crise/:token):
 * Renderizada FORA do AppShell (zero barra de navegação do aplicativo) e
 * lê exclusivamente state.crisisPlan (jamais acessa checkins, diário, áudios ou sessão).
 */
export const PublicCrisisView: React.FC = () => {
  const { token } = useParams<{ token?: string }>();
  const resolvedToken = token ?? 'demo';

  // Alto contraste garantido para leitura rápida por terceiros em situação de crise
  useThemeSync(true);

  const crisisPlan = useAppStore((state) => state.crisisPlan);

  const title = useText('placeholders.public_crisis_title');
  const subtitle = useText('placeholders.public_crisis_body');
  const inactiveNotice = useText('placeholders.public_crisis_inactive');
  const helpsTitle = useText('home.crisis_modal_helps_title');
  const avoidTitle = useText('home.crisis_modal_avoid_title');
  const contactTitle = useText('home.crisis_modal_contact_title');
  const medicalTitle = useText('home.crisis_modal_medical_title');

  const isTokenValid =
    crisisPlan.tokenActive && crisisPlan.publicToken === resolvedToken;

  return (
    <div className="min-h-screen bg-bg text-text">
      <SkipLink />

      <main
        id="conteudo-principal"
        tabIndex={-1}
        className="max-w-2xl mx-auto px-4 sm:px-6 py-8 space-y-6 focus:outline-none"
      >
        <header className="space-y-2 border-b border-border pb-4">
          <h1 className="text-2xl sm:text-3xl font-bold text-text">
            {crisisPlan.contextHeader && isTokenValid
              ? crisisPlan.contextHeader
              : title}
          </h1>
          <p className="text-sm sm:text-base text-text-muted">{subtitle}</p>
        </header>

        {!isTokenValid ? (
          <section className="sinalia-card rounded-2xl border-2 border-border-strong bg-surface p-6">
            <p className="text-lg font-semibold text-text">{inactiveNotice}</p>
          </section>
        ) : (
          <>
            <section className="sinalia-card rounded-2xl border-2 border-border-strong bg-surface p-5 sm:p-6 space-y-3">
              {crisisPlan.displayName && (
                <p className="text-base font-bold text-primary">
                  {crisisPlan.displayName}
                  {crisisPlan.pronouns ? ` (${crisisPlan.pronouns})` : ''}
                </p>
              )}
              <p className="text-xl sm:text-2xl font-bold leading-relaxed text-text">
                {crisisPlan.supportMessage}
              </p>
            </section>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {crisisPlan.whatHelps.length > 0 && (
                <section className="sinalia-card rounded-2xl border border-border bg-surface p-5 space-y-2">
                  <h2 className="text-lg font-bold text-primary">{helpsTitle}</h2>
                  <ul className="list-disc pl-5 space-y-1.5 text-base text-text">
                    {crisisPlan.whatHelps.map((item, idx) => (
                      <li key={idx}>{item}</li>
                    ))}
                  </ul>
                </section>
              )}

              {crisisPlan.whatToAvoid.length > 0 && (
                <section className="sinalia-card rounded-2xl border border-border bg-surface p-5 space-y-2">
                  <h2 className="text-lg font-bold text-primary">{avoidTitle}</h2>
                  <ul className="list-disc pl-5 space-y-1.5 text-base text-text">
                    {crisisPlan.whatToAvoid.map((item, idx) => (
                      <li key={idx}>{item}</li>
                    ))}
                  </ul>
                </section>
              )}
            </div>

            {crisisPlan.trustedContacts.length > 0 && (
              <section className="sinalia-card rounded-2xl border border-border bg-surface p-5 space-y-3">
                <h2 className="text-lg font-bold text-primary">{contactTitle}</h2>
                {crisisPlan.trustedContacts.map((contact, idx) => (
                  <div
                    key={idx}
                    className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
                  >
                    <span className="text-base font-semibold text-text">
                      {contact.name} ({contact.relation}) — {contact.phone}
                    </span>
                    <a
                      href={`tel:${contact.phone}`}
                      className="min-h-[3.5rem] px-5 py-3 rounded-xl bg-primary text-primary-fg font-bold inline-flex items-center justify-center gap-2"
                    >
                      <Phone className="w-5 h-5 shrink-0" aria-hidden="true" />
                      <span>{contact.phone}</span>
                    </a>
                  </div>
                ))}
              </section>
            )}

            {crisisPlan.medicalAlerts && (
              <section className="sinalia-card rounded-2xl border border-border bg-surface p-5 space-y-1.5">
                <h2 className="text-lg font-bold text-primary">{medicalTitle}</h2>
                <p className="text-base text-text">{crisisPlan.medicalAlerts}</p>
              </section>
            )}
          </>
        )}
      </main>
    </div>
  );
};
