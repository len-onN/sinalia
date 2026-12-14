import React from 'react';
import { QRCodeSVG } from 'qrcode.react';
import type { CrisisPlanState } from '../../../domain/entities/AppState';
import { usePhoneFormatter } from '../../hooks/usePhoneFormatter';
import { useTranslator } from '../../hooks/useText';

interface CrisisPrintSheetA4Props {
  crisisPlan: CrisisPlanState;
  publicUrl: string;
  visibleOnScreen?: boolean;
}

/**
 * Camada 1 — Documento Físico Autossuficiente (Folha A4 para Recorte):
 * (a) Cartão Rígido Frente e Verso (formato cartão de crédito / crachá / cordão de girassol)
 *     com leitura em 5s, instruções Low-Arousal, telefone por extenso, QR Code nível M e dica de plastificação fosca.
 * (b) Folheto Dobrável de Bolso ("sanfoninha" 100% analógica em 4 painéis) com acolhimento,
 *     o que evitar, alertas médicos, critério SAMU 192 e mini quadro físico SIM / NÃO / PRECISO SAIR / ÁGUA.
 */
export const CrisisPrintSheetA4: React.FC<CrisisPrintSheetA4Props> = ({
  crisisPlan,
  publicUrl,
  visibleOnScreen = false,
}) => {
  const t = useTranslator();
  const formatPhone = usePhoneFormatter();

  const defaultHelps = [
    t('public_crisis.helps_default_1'),
    t('public_crisis.helps_default_2'),
    t('public_crisis.helps_default_3'),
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

  const primaryContact = crisisPlan.trustedContacts.find(
    (c) => c.name.trim() || c.phone.trim(),
  );
  const primaryPhone = primaryContact ? formatPhone(primaryContact.phone) : null;

  return (
    <div
      className={`${
        visibleOnScreen
          ? 'block rounded-2xl border-2 border-black bg-white text-black p-4 sm:p-6 shadow-sm'
          : 'sinalia-print-only bg-white text-black'
      } space-y-5`}
    >
      <div className="border-b-2 border-black pb-2">
        <p className="text-base font-extrabold text-black">
          {t('crisis.print.sheet_title')}
        </p>
        <p className="text-xs text-black mt-0.5">{t('crisis.print.cut_guide')}</p>
      </div>

      {/* (a) Cartão Rígido Frente e Verso */}
      <div className="space-y-2">
        <p className="text-sm font-bold text-black">
          {t('crisis.print.card_section_title')}
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 print:grid-cols-2 gap-4">
          {/* FRENTE */}
          <div className="border-2 border-dashed border-black rounded-xl p-3.5 bg-white text-black flex flex-col justify-between space-y-2">
            <div className="space-y-1.5">
              <p className="text-[0.7rem] font-bold uppercase tracking-wider text-black">
                <span aria-hidden="true">✂ </span>
                {t('crisis.print.card_front_label')}
              </p>
              <div className="border-2 border-black bg-black text-white px-2.5 py-1 rounded">
                <p className="text-xs font-extrabold tracking-wide">
                  {t('crisis.print.card_front_badge')}
                </p>
              </div>

              {crisisPlan.displayName?.trim() && (
                <p className="text-xs font-bold text-black">
                  {t('public_crisis.holder_name_prefix')}{' '}
                  {crisisPlan.displayName.trim()}
                  {crisisPlan.pronouns?.trim()
                    ? ` (${crisisPlan.pronouns.trim()})`
                    : ''}
                </p>
              )}

              <p className="text-xs font-bold text-black leading-snug">
                {t('crisis.print.card_front_mutism')}
              </p>

              <ul className="list-disc pl-4 space-y-0.5 text-[0.72rem] leading-tight text-black">
                {helpsList.slice(0, 2).map((item, idx) => (
                  <li key={idx}>{item}</li>
                ))}
                <li className="font-semibold">{avoidList[0]}</li>
              </ul>
            </div>

            {primaryContact && primaryPhone && (
              <div className="border-t-2 border-black pt-1.5 space-y-0.5">
                <p className="text-xs font-extrabold text-black">
                  {primaryContact.name}
                  {primaryContact.relation ? ` (${primaryContact.relation})` : ''}:{' '}
                  {primaryPhone.display}
                </p>
                {primaryPhone.spelled && (
                  <p className="text-[0.68rem] leading-tight text-black">
                    <span className="font-bold">
                      {t('public_crisis.phone_spelled_label')}
                    </span>{' '}
                    {primaryPhone.spelled}
                  </p>
                )}
              </div>
            )}
          </div>

          {/* VERSO */}
          <div className="border-2 border-dashed border-black rounded-xl p-3.5 bg-white text-black flex flex-col justify-between space-y-2">
            <p className="text-[0.7rem] font-bold uppercase tracking-wider text-black">
              <span aria-hidden="true">✂ </span>
              {t('crisis.print.card_back_label')}
            </p>

            <div className="flex items-center gap-3">
              <div
                role="img"
                aria-label={t('crisis.layer5.qr_aria', { url: publicUrl })}
                className="p-2 bg-white border border-black rounded shrink-0"
              >
                <QRCodeSVG
                  value={publicUrl}
                  size={88}
                  level="M"
                  marginSize={2}
                  bgColor="#FFFFFF"
                  fgColor="#000000"
                />
              </div>

              <div className="space-y-1 min-w-0">
                <p className="text-[0.72rem] font-bold text-black leading-tight">
                  {t('crisis.layer5.qr_caption')}
                </p>
                <p className="text-xs font-extrabold text-black break-all">
                  {publicUrl}
                </p>
                <p className="text-[0.68rem] font-semibold text-black leading-tight">
                  {t('crisis.layer2.canvas_emergency')}
                </p>
              </div>
            </div>

            <p className="text-[0.68rem] italic border-t border-black pt-1 text-black leading-tight">
              {t('crisis.print.card_matte_tip')}
            </p>
          </div>
        </div>
      </div>

      {/* (b) Folheto Dobrável de Bolso ("Sanfoninha" 100% Analógica em 4 Painéis) */}
      <div className="space-y-2 pt-2">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <p className="text-sm font-bold text-black">
            {t('crisis.print.booklet_section_title')}
          </p>
          <p className="text-xs font-semibold text-black">
            <span aria-hidden="true">✂ </span>
            {t('crisis.print.fold_hint')}
          </p>
        </div>

        <div className="border-2 border-black rounded-xl overflow-hidden grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 print:grid-cols-4 bg-white text-black">
          {/* Painel 1: Acolhimento + O que Ajuda */}
          <div className="p-3 border-b-2 sm:border-b-2 lg:border-b-0 print:border-b-0 sm:border-r-2 print:border-r-2 border-dashed border-black space-y-2">
            <p className="text-xs font-extrabold uppercase border-b border-black pb-1 text-black">
              {t('crisis.print.panel1_title')}
            </p>
            <p className="text-[0.72rem] font-semibold leading-snug text-black">
              {t('public_crisis.context_header')}
            </p>
            <p className="text-xs font-extrabold text-black">
              {t('public_crisis.helps_title')}:
            </p>
            <ul className="list-disc pl-4 space-y-1 text-[0.7rem] leading-tight text-black">
              {helpsList.slice(0, 4).map((item, idx) => (
                <li key={idx}>{item}</li>
              ))}
            </ul>
          </div>

          {/* Painel 2: O que Evitar + Contato */}
          <div className="p-3 border-b-2 lg:border-b-0 print:border-b-0 lg:border-r-2 print:border-r-2 border-dashed border-black space-y-2">
            <p className="text-xs font-extrabold uppercase border-b border-black pb-1 text-black">
              {t('crisis.print.panel2_title')}
            </p>
            <p className="text-xs font-extrabold text-black">
              {t('public_crisis.avoid_title')}:
            </p>
            <ul className="list-disc pl-4 space-y-1 text-[0.7rem] leading-tight text-black">
              {avoidList.slice(0, 4).map((item, idx) => (
                <li key={idx}>{item}</li>
              ))}
            </ul>

            {primaryContact && primaryPhone && (
              <div className="border-t border-black pt-1.5 space-y-0.5">
                <p className="text-xs font-extrabold text-black">
                  {t('public_crisis.contacts_title')}:
                </p>
                <p className="text-xs font-bold text-black">
                  {primaryContact.name}
                  {primaryContact.relation ? ` (${primaryContact.relation})` : ''}
                </p>
                <p className="text-xs font-extrabold text-black">
                  {primaryPhone.display}
                </p>
                {primaryPhone.spelled && (
                  <p className="text-[0.68rem] leading-tight text-black">
                    {primaryPhone.spelled}
                  </p>
                )}
              </div>
            )}
          </div>

          {/* Painel 3: Alertas Médicos + Critério SAMU 192 */}
          <div className="p-3 border-b-2 sm:border-b-0 print:border-b-0 sm:border-r-2 print:border-r-2 border-dashed border-black space-y-2">
            <p className="text-xs font-extrabold uppercase border-b border-black pb-1 text-black">
              {t('crisis.print.panel3_title')}
            </p>
            {crisisPlan.medicalAlerts?.trim() && (
              <div className="space-y-0.5">
                <p className="text-xs font-extrabold text-black">
                  {t('public_crisis.medical_title')}:
                </p>
                <p className="text-[0.72rem] font-semibold leading-snug text-black">
                  {crisisPlan.medicalAlerts.trim()}
                </p>
              </div>
            )}
            <div className="space-y-0.5 pt-1">
              <p className="text-xs font-extrabold text-black">
                {t('public_crisis.samu_section_title')}:
              </p>
              <p className="text-[0.7rem] leading-tight text-black">
                {t('public_crisis.samu_section_body')}
              </p>
            </div>
          </div>

          {/* Painel 4: Mini Quadro Físico SIM / NÃO / PRECISO SAIR / ÁGUA */}
          <div className="p-3 space-y-2">
            <p className="text-xs font-extrabold uppercase border-b border-black pb-1 text-black">
              {t('crisis.print.panel4_title')}
            </p>
            <p className="text-[0.7rem] font-semibold text-black">
              {t('crisis.print.board_instruction')}
            </p>
            <div className="grid grid-cols-2 gap-2 pt-0.5">
              <div className="border-2 border-black rounded-lg py-3 px-2 text-center font-extrabold text-sm text-black">
                {t('crisis.print.board_yes')}
              </div>
              <div className="border-2 border-black rounded-lg py-3 px-2 text-center font-extrabold text-sm text-black">
                {t('crisis.print.board_no')}
              </div>
              <div className="border-2 border-black rounded-lg py-3 px-2 text-center font-extrabold text-xs text-black">
                {t('crisis.print.board_leave')}
              </div>
              <div className="border-2 border-black rounded-lg py-3 px-2 text-center font-extrabold text-sm text-black">
                {t('crisis.print.board_water')}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
