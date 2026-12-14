import React, { useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { AlertTriangle, Phone } from 'lucide-react';
import { isPublicCrisisTokenValid } from '../../domain/services/CrisisPlanService';
import { SkipLink } from '../components/a11y/SkipLink';
import { usePhoneFormatter } from '../hooks/usePhoneFormatter';
import { useTranslator } from '../hooks/useText';
import { useAppStore } from '../store/useAppStore';

/**
 * Tela 10 — Página Pública Isolada (/crise/demo e /crise/:token):
 * - Renderizada FORA do AppShell (zero barra de navegação, zero menu do aplicativo).
 * - Isolamento Estrutural LGPD: lê EXCLUSIVAMENTE `state.crisisPlan`
 *   (jamais importa ou acessa `checkins`, `preferenceCards`, notas de diário, áudios ou `session`).
 * - Contraste AAA >= 7:1 forçado para leitura rápida em emergências e suporte a zoom até 400%.
 */
export const PublicCrisisView: React.FC = () => {
  const { token } = useParams<{ token?: string }>();
  const resolvedToken = token ?? 'demo';

  const t = useTranslator();
  const formatPhone = usePhoneFormatter();

  // Acesso estritamente isolado a crisisPlan (LGPD)
  const crisisPlan = useAppStore((state) => state.crisisPlan);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', 'high_contrast');
  }, []);

  const isTokenValid = isPublicCrisisTokenValid(crisisPlan, resolvedToken);

  const defaultHelps = [
    t('public_crisis.helps_default_1'),
    t('public_crisis.helps_default_2'),
    t('public_crisis.helps_default_3'),
    t('public_crisis.helps_default_4'),
  ];

  const defaultAvoid = [
    t('public_crisis.avoid_default_1'),
    t('public_crisis.avoid_default_2'),
    t('public_crisis.avoid_default_3'),
  ];

  const helpsList =
    crisisPlan.whatHelps.length > 0 ? crisisPlan.whatHelps : defaultHelps;
  const avoidList =
    crisisPlan.whatToAvoid.length > 0 ? crisisPlan.whatToAvoid : defaultAvoid;

  const holderName = crisisPlan.displayName?.trim() ?? '';
  const holderPronouns = crisisPlan.pronouns?.trim() ?? '';
  const medicalAlerts = crisisPlan.medicalAlerts?.trim() ?? '';
  const validContacts = crisisPlan.trustedContacts.filter(
    (c) => c.name.trim() || c.phone.trim(),
  );

  return (
    <div className="min-h-screen bg-bg text-text">
      <SkipLink />

      <main
        id="conteudo-principal"
        tabIndex={-1}
        className="max-w-2xl mx-auto px-4 sm:px-6 py-8 space-y-6 focus:outline-none"
      >
        <header className="border-b-2 border-border pb-4">
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-primary leading-snug">
            {t('public_crisis.title')}
          </h1>
        </header>

        {!isTokenValid ? (
          /* Estado Calmo de Token Revogado — Zero vazamento de dados do titular */
          <section
            aria-label={t('public_crisis.title')}
            className="sinalia-card rounded-2xl border-2 border-border-strong bg-surface p-6 space-y-5"
          >
            <p className="text-lg sm:text-xl font-bold text-text leading-relaxed">
              {t('public_crisis.revoked_message')}
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <a
                href="tel:192"
                className="min-h-[3.5rem] px-5 py-3.5 rounded-xl border-2 border-border-strong bg-primary text-primary-fg font-extrabold text-base inline-flex items-center justify-center gap-2.5"
              >
                <Phone className="w-5 h-5 shrink-0" aria-hidden="true" />
                <span>{t('public_crisis.revoked_samu_cta')}</span>
              </a>

              <a
                href="tel:193"
                className="min-h-[3.5rem] px-5 py-3.5 rounded-xl border-2 border-border-strong bg-surface text-text font-extrabold text-base inline-flex items-center justify-center gap-2.5"
              >
                <Phone className="w-5 h-5 shrink-0" aria-hidden="true" />
                <span>{t('public_crisis.revoked_fire_cta')}</span>
              </a>
            </div>
          </section>
        ) : (
          <>
            {/* 1. Cabeçalho de Contexto (Low-Arousal) */}
            <section
              aria-label={t('public_crisis.title')}
              className="sinalia-card rounded-2xl border-2 border-border-strong bg-surface p-5 sm:p-6 space-y-3"
            >
              <p className="text-xl sm:text-2xl font-bold leading-relaxed text-text">
                {t('public_crisis.context_header')}
              </p>
            </section>

            {/* 5a. Identificação opcional do titular (apenas se preenchida) */}
            {holderName && (
              <section
                aria-labelledby="public-holder-heading"
                className="sinalia-card rounded-2xl border-2 border-border bg-surface p-5 space-y-1.5"
              >
                <h2
                  id="public-holder-heading"
                  className="text-base font-extrabold uppercase tracking-wider text-primary"
                >
                  {t('public_crisis.holder_section_title')}
                </h2>
                <p className="text-lg sm:text-xl font-extrabold text-text break-words">
                  {t('public_crisis.holder_name_prefix')} {holderName}
                  {holderPronouns ? ` · ${holderPronouns}` : ''}
                </p>
              </section>
            )}

            {/* 2. O que AJUDA agora */}
            <section
              aria-labelledby="public-helps-heading"
              className="sinalia-card rounded-2xl border-2 border-border-strong bg-surface p-5 sm:p-6 space-y-3"
            >
              <h2
                id="public-helps-heading"
                className="text-xl font-extrabold text-primary"
              >
                {t('public_crisis.helps_title')}
              </h2>
              <ul className="list-disc pl-6 space-y-2 text-base sm:text-lg font-medium text-text leading-relaxed">
                {helpsList.map((item, idx) => (
                  <li key={idx}>{item}</li>
                ))}
              </ul>
            </section>

            {/* 3. O que EVITAR */}
            <section
              aria-labelledby="public-avoid-heading"
              className="sinalia-card rounded-2xl border-2 border-border bg-surface p-5 sm:p-6 space-y-3"
            >
              <h2
                id="public-avoid-heading"
                className="text-xl font-extrabold text-primary"
              >
                {t('public_crisis.avoid_title')}
              </h2>
              <ul className="list-disc pl-6 space-y-2 text-base sm:text-lg font-medium text-text leading-relaxed">
                {avoidList.map((item, idx) => (
                  <li key={idx}>{item}</li>
                ))}
              </ul>
            </section>

            {/* 4. Como se comunicar comigo agora */}
            <section
              aria-labelledby="public-comm-heading"
              className="sinalia-card rounded-2xl border-2 border-border bg-surface p-5 sm:p-6 space-y-2.5"
            >
              <h2
                id="public-comm-heading"
                className="text-xl font-extrabold text-primary"
              >
                {t('public_crisis.comm_title')}
              </h2>
              <p className="text-base sm:text-lg text-text leading-relaxed">
                {t('public_crisis.comm_body')}
              </p>
            </section>

            {/* 5b. Contatos de Confiança (apenas se preenchidos) */}
            {validContacts.length > 0 && (
              <section
                aria-labelledby="public-contacts-heading"
                className="sinalia-card rounded-2xl border-2 border-border-strong bg-surface p-5 sm:p-6 space-y-4"
              >
                <h2
                  id="public-contacts-heading"
                  className="text-xl font-extrabold text-primary"
                >
                  {t('public_crisis.contacts_title')}
                </h2>

                <div className="space-y-4">
                  {validContacts.map((contact, idx) => {
                    const phoneInfo = formatPhone(contact.phone);
                    const relationText = contact.relation.trim() || '—';
                    return (
                      <div
                        key={idx}
                        className="rounded-xl border-2 border-border bg-bg p-4 space-y-3"
                      >
                        <div className="space-y-1">
                          <p className="text-lg font-extrabold text-text break-words">
                            {contact.name}
                            {contact.relation ? ` (${contact.relation})` : ''}
                          </p>
                          {phoneInfo.display && (
                            <p className="text-xl sm:text-2xl font-extrabold text-primary break-words">
                              <span className="text-base font-bold text-text mr-1.5">
                                {t('public_crisis.phone_label')}
                              </span>
                              {phoneInfo.display}
                            </p>
                          )}
                          {phoneInfo.spelled && (
                            <p className="text-sm sm:text-base text-text-muted leading-snug break-words">
                              <span className="font-bold text-text">
                                {t('public_crisis.phone_spelled_label')}
                              </span>{' '}
                              {phoneInfo.spelled}
                            </p>
                          )}
                        </div>

                        {phoneInfo.telHref && (
                          <a
                            href={phoneInfo.telHref}
                            aria-label={t('public_crisis.call_contact_aria', {
                              name: contact.name,
                              relation: relationText,
                              phone: phoneInfo.display,
                            })}
                            className="w-full min-h-[3.5rem] px-5 py-3.5 rounded-xl border-2 border-border-strong bg-primary text-primary-fg font-extrabold text-base sm:text-lg inline-flex items-center justify-center gap-2.5"
                          >
                            <Phone
                              className="w-5 h-5 shrink-0"
                              aria-hidden="true"
                            />
                            <span>
                              {t('public_crisis.call_contact_cta', {
                                name: contact.name,
                                relation: relationText,
                              })}
                            </span>
                          </a>
                        )}
                      </div>
                    );
                  })}
                </div>
              </section>
            )}

            {/* 5c. Alertas médicos críticos (apenas se preenchidos) */}
            {medicalAlerts && (
              <section
                aria-labelledby="public-medical-heading"
                className="sinalia-card rounded-2xl border-2 border-border-strong bg-surface p-5 sm:p-6 space-y-2"
              >
                <h2
                  id="public-medical-heading"
                  className="text-xl font-extrabold text-primary"
                >
                  {t('public_crisis.medical_title')}
                </h2>
                <p className="text-base sm:text-lg font-semibold text-text leading-relaxed break-words">
                  {medicalAlerts}
                </p>
              </section>
            )}

            {/* 6. Quando chamar o SAMU 192 */}
            <section
              aria-labelledby="public-samu-heading"
              className="sinalia-card rounded-2xl border-2 border-border bg-surface p-5 sm:p-6 space-y-4"
            >
              <div className="flex items-center gap-2.5">
                <AlertTriangle
                  className="w-6 h-6 text-primary shrink-0"
                  aria-hidden="true"
                />
                <h2
                  id="public-samu-heading"
                  className="text-xl font-extrabold text-primary"
                >
                  {t('public_crisis.samu_section_title')}
                </h2>
              </div>

              <p className="text-base sm:text-lg text-text leading-relaxed">
                {t('public_crisis.samu_section_body')}
              </p>

              <a
                href="tel:192"
                className="w-full sm:w-auto min-h-[3.5rem] px-6 py-3.5 rounded-xl border-2 border-border-strong bg-primary text-primary-fg font-extrabold text-base inline-flex items-center justify-center gap-2.5"
              >
                <Phone className="w-5 h-5 shrink-0" aria-hidden="true" />
                <span>{t('public_crisis.samu_call_cta')}</span>
              </a>
            </section>
          </>
        )}

        {/* 7. Rodapé de limite e privacidade LGPD */}
        <footer className="pt-4 border-t border-border">
          <p className="text-sm text-text-muted leading-relaxed">
            {t('public_crisis.lgpd_footer')}
          </p>
        </footer>
      </main>
    </div>
  );
};
