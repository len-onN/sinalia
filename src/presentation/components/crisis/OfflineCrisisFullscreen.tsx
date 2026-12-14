import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, Phone, ShieldAlert } from 'lucide-react';
import type { CrisisPlanState } from '../../../domain/entities/AppState';
import { FocusTrapModal } from '../a11y/FocusTrapModal';
import { useLiveAnnouncer } from '../a11y/LiveAnnouncer';
import { usePhoneFormatter } from '../../hooks/usePhoneFormatter';
import { useTranslator } from '../../hooks/useText';

type QuickReplyChoice = 'yes' | 'no' | 'leave';

interface OfflineCrisisFullscreenProps {
  isOpen: boolean;
  onClose: () => void;
  crisisPlan: CrisisPlanState;
  showOpenCrisisModeLink?: boolean;
}

/**
 * Camada 4 — Cartão Digital no App (100% Offline, Tela Cheia AAA >= 7:1):
 * Integrado tanto ao atalho da Home (/) quanto às Abas 1 e 2 de /crise.
 * Inclui os 3 botões grandes interativos (SIM · NÃO · PRECISO SAIR DAQUI)
 * que ampliam a resposta escolhida na tela e anunciam via aria-live="assertive".
 */
export const OfflineCrisisFullscreen: React.FC<OfflineCrisisFullscreenProps> = ({
  isOpen,
  onClose,
  crisisPlan,
  showOpenCrisisModeLink = false,
}) => {
  const t = useTranslator();
  const { announceAssertive } = useLiveAnnouncer();
  const formatPhone = usePhoneFormatter();

  const [selectedReply, setSelectedReply] = useState<QuickReplyChoice | null>(null);

  useEffect(() => {
    if (!isOpen) {
      setSelectedReply(null);
    }
  }, [isOpen]);

  const handleSelectReply = (choice: QuickReplyChoice) => {
    setSelectedReply(choice);
    const announcement =
      choice === 'yes'
        ? t('crisis.offline.announce_yes')
        : choice === 'no'
          ? t('crisis.offline.announce_no')
          : t('crisis.offline.announce_leave');
    announceAssertive(announcement);
  };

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

  const validContacts = crisisPlan.trustedContacts.filter(
    (c) => c.name.trim() || c.phone.trim(),
  );

  const amplifiedText =
    selectedReply === 'yes'
      ? t('crisis.offline.btn_yes')
      : selectedReply === 'no'
        ? t('crisis.offline.btn_no')
        : selectedReply === 'leave'
          ? t('crisis.offline.btn_leave')
          : '';

  return (
    <FocusTrapModal
      isOpen={isOpen}
      onClose={onClose}
      title={t('crisis.offline.title')}
      fullscreen
      highContrast
    >
      <div className="space-y-6">
        <p className="text-base text-neutral-200">{t('crisis.offline.subtitle')}</p>

        {/* Cabeçalho de contexto e identificação */}
        <div className="rounded-2xl border-2 border-[#FFD60A] bg-neutral-950 p-5 sm:p-6 space-y-2">
          {crisisPlan.displayName?.trim() && (
            <p className="text-base font-extrabold uppercase tracking-wide text-[#FFD60A]">
              {crisisPlan.displayName.trim()}
              {crisisPlan.pronouns?.trim()
                ? ` · ${crisisPlan.pronouns.trim()}`
                : ''}
            </p>
          )}
          <p className="text-xl sm:text-2xl font-bold leading-relaxed text-white">
            {crisisPlan.supportMessage.trim() || t('crisis.offline.context_default')}
          </p>
        </div>

        {/* 3 Botões Grandes Interativos (SIM / NÃO / PRECISO SAIR DAQUI) */}
        <section
          aria-labelledby="offline-crisis-quick-reply-heading"
          className="space-y-4"
        >
          <h3
            id="offline-crisis-quick-reply-heading"
            className="text-base font-extrabold uppercase tracking-wide text-[#FFD60A]"
          >
            {t('crisis.offline.quick_reply_heading')}
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {(
              [
                { id: 'yes', label: t('crisis.offline.btn_yes') },
                { id: 'no', label: t('crisis.offline.btn_no') },
                { id: 'leave', label: t('crisis.offline.btn_leave') },
              ] as const
            ).map((btn) => {
              const isSelected = selectedReply === btn.id;
              return (
                <button
                  key={btn.id}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => handleSelectReply(btn.id)}
                  className={`min-h-[4rem] px-4 py-3.5 rounded-xl border-2 font-extrabold text-lg sm:text-xl inline-flex items-center justify-center gap-2 ${
                    isSelected
                      ? 'border-[#FFD60A] bg-[#FFD60A] text-black'
                      : btn.id === 'leave'
                        ? 'border-[#FFD60A] bg-neutral-900 text-[#FFD60A] hover:bg-neutral-800'
                        : 'border-white bg-neutral-900 text-white hover:border-[#FFD60A]'
                  }`}
                >
                  {isSelected && (
                    <Check className="w-6 h-6 shrink-0 stroke-[3]" aria-hidden="true" />
                  )}
                  <span>{btn.label}</span>
                </button>
              );
            })}
          </div>

          {selectedReply && (
            <div
              role="alert"
              aria-live="assertive"
              className="rounded-2xl border-4 border-[#FFD60A] bg-black p-6 text-center space-y-3"
            >
              <p className="text-sm font-bold uppercase tracking-wider text-neutral-200">
                {t('crisis.offline.amplified_prefix')}
              </p>
              <p className="text-3xl sm:text-5xl font-extrabold tracking-tight text-[#FFD60A] break-words">
                {amplifiedText}
              </p>
              <div>
                <button
                  type="button"
                  onClick={() => setSelectedReply(null)}
                  className="min-h-[3.5rem] px-4 py-2.5 rounded-xl border-2 border-white bg-neutral-900 text-white text-sm font-bold"
                >
                  {t('crisis.offline.clear_reply_cta')}
                </button>
              </div>
            </div>
          )}
        </section>

        {/* O que AJUDA agora & O que EVITAR */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="rounded-xl border-2 border-white bg-neutral-950 p-5 space-y-2.5">
            <h3 className="text-lg font-extrabold text-[#FFD60A]">
              {t('crisis.offline.helps_title')}
            </h3>
            <ul className="list-disc pl-5 space-y-1.5 text-base text-white">
              {helpsList.map((item, idx) => (
                <li key={idx}>{item}</li>
              ))}
            </ul>
          </div>

          <div className="rounded-xl border-2 border-white bg-neutral-950 p-5 space-y-2.5">
            <h3 className="text-lg font-extrabold text-[#FFD60A]">
              {t('crisis.offline.avoid_title')}
            </h3>
            <ul className="list-disc pl-5 space-y-1.5 text-base text-white">
              {avoidList.map((item, idx) => (
                <li key={idx}>{item}</li>
              ))}
            </ul>
          </div>
        </div>

        {/* Contatos de confiança */}
        {validContacts.length > 0 && (
          <div className="rounded-xl border-2 border-white bg-neutral-950 p-5 space-y-4">
            <h3 className="text-lg font-extrabold text-[#FFD60A]">
              {t('crisis.offline.contact_title')}
            </h3>
            {validContacts.map((contact, idx) => {
              const phoneInfo = formatPhone(contact.phone);
              return (
                <div
                  key={idx}
                  className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-t border-white/30 first:border-t-0 pt-3 first:pt-0"
                >
                  <div className="space-y-1">
                    <p className="text-lg font-bold text-white">
                      {contact.name}
                      {contact.relation ? ` (${contact.relation})` : ''}
                    </p>
                    {phoneInfo.display && (
                      <p className="text-xl font-extrabold text-[#FFD60A]">
                        {phoneInfo.display}
                      </p>
                    )}
                    {phoneInfo.spelled && (
                      <p className="text-sm text-neutral-200">
                        <span className="font-bold">
                          {t('crisis.step2.spelled_prefix')}
                        </span>{' '}
                        {phoneInfo.spelled}
                      </p>
                    )}
                  </div>

                  {phoneInfo.telHref && (
                    <a
                      href={phoneInfo.telHref}
                      aria-label={t('crisis.step2.call_now_aria', {
                        name: contact.name,
                        relation: contact.relation,
                        phone: phoneInfo.display,
                      })}
                      className="min-h-[3.5rem] px-5 py-3.5 rounded-xl border-2 border-[#FFD60A] bg-[#FFD60A] text-black font-extrabold text-base inline-flex items-center justify-center gap-2 shrink-0"
                    >
                      <Phone className="w-5 h-5 shrink-0" aria-hidden="true" />
                      <span>{t('crisis.step2.call_now_cta')}</span>
                    </a>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* Alertas médicos críticos */}
        {crisisPlan.medicalAlerts?.trim() && (
          <div className="rounded-xl border-2 border-[#FFD60A] bg-neutral-950 p-5 space-y-1.5">
            <h3 className="text-lg font-extrabold text-[#FFD60A]">
              {t('crisis.offline.medical_title')}
            </h3>
            <p className="text-base font-semibold text-white">
              {crisisPlan.medicalAlerts.trim()}
            </p>
          </div>
        )}

        {/* Ações inferiores */}
        <div className="flex flex-col sm:flex-row gap-3 pt-2">
          {showOpenCrisisModeLink && (
            <Link
              to="/crise"
              onClick={onClose}
              className="min-h-[3.5rem] px-5 py-3.5 rounded-xl border-2 border-[#FFD60A] bg-neutral-900 text-[#FFD60A] font-bold text-base inline-flex items-center justify-center gap-2"
            >
              <ShieldAlert className="w-5 h-5 shrink-0" aria-hidden="true" />
              <span>{t('crisis.offline.open_crisis_mode_cta')}</span>
            </Link>
          )}

          <button
            type="button"
            onClick={onClose}
            className="min-h-[3.5rem] px-5 py-3.5 rounded-xl border-2 border-white bg-neutral-900 text-white font-bold text-base inline-flex items-center justify-center"
          >
            {t('crisis.offline.close_cta')}
          </button>
        </div>
      </div>
    </FocusTrapModal>
  );
};
