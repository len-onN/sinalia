import React from 'react';
import type { CheckinRecord } from '../../../domain/entities/AppState';
import { useTranslator } from '../../hooks/useText';

interface LongitudinalHtmlTableProps {
  records: CheckinRecord[];
  caption: string;
}

function formatDateTimePtBr(isoTimestamp: string): string {
  const date = new Date(isoTimestamp);
  if (Number.isNaN(date.getTime())) {
    return isoTimestamp;
  }
  const dd = String(date.getDate()).padStart(2, '0');
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const yyyy = date.getFullYear();
  const hh = String(date.getHours()).padStart(2, '0');
  const min = String(date.getMinutes()).padStart(2, '0');
  return `${dd}/${mm}/${yyyy} ${hh}:${min}`;
}

export const LongitudinalHtmlTable: React.FC<LongitudinalHtmlTableProps> = ({
  records,
  caption,
}) => {
  const t = useTranslator();
  const emptyCell = t('history.table_empty_cell');

  const resolveList = (codes: string[], prefix: string): string => {
    if (codes.length === 0) return emptyCell;
    return codes
      .map((code) => {
        const key = `${prefix}.${code}`;
        const resolved = t(key);
        return resolved !== key ? resolved : code;
      })
      .join(', ');
  };

  return (
    <div className="w-full overflow-x-auto rounded-xl border border-border">
      <table className="w-full text-left border-collapse text-sm sm:text-base">
        <caption className="text-left font-semibold text-text p-4 bg-surface-muted border-b border-border">
          {caption}
        </caption>
        <thead>
          <tr className="bg-surface-muted border-b border-border text-text">
            <th scope="col" className="p-3.5 font-bold whitespace-nowrap">
              {t('history.table_col_datetime')}
            </th>
            <th scope="col" className="p-3.5 font-bold whitespace-nowrap">
              {t('history.table_col_energy')}
            </th>
            <th scope="col" className="p-3.5 font-bold whitespace-nowrap">
              {t('history.table_col_sensory')}
            </th>
            <th scope="col" className="p-3.5 font-bold whitespace-nowrap">
              {t('history.table_col_masking')}
            </th>
            <th scope="col" className="p-3.5 font-bold">
              {t('history.table_col_signals')}
            </th>
            <th scope="col" className="p-3.5 font-bold">
              {t('history.table_col_context')}
            </th>
            <th scope="col" className="p-3.5 font-bold whitespace-nowrap">
              {t('history.table_col_precision')}
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border bg-surface">
          {records.map((rec) => (
            <tr key={rec.id} className="align-top">
              <td className="p-3.5 font-medium text-text whitespace-nowrap">
                {formatDateTimePtBr(rec.timestamp)}
              </td>
              <td className="p-3.5 text-text">
                {rec.energia !== undefined
                  ? `${rec.energia} — ${t(`checkin.energy_${rec.energia}`)}`
                  : emptyCell}
              </td>
              <td className="p-3.5 text-text">
                {rec.cargaSensorial !== undefined
                  ? `${rec.cargaSensorial} — ${t(`checkin.sensory_${rec.cargaSensorial}`)}`
                  : emptyCell}
              </td>
              <td className="p-3.5 text-text">
                {rec.esforcoMasking !== undefined
                  ? `${rec.esforcoMasking} — ${t(`checkin.masking_${rec.esforcoMasking}`)}`
                  : emptyCell}
              </td>
              <td className="p-3.5 text-text">
                {resolveList(rec.sinaisCorporais, 'checkin.signals')}
              </td>
              <td className="p-3.5 text-text">
                {resolveList(rec.contexto, 'checkin.contexts')}
              </td>
              <td className="p-3.5 text-text-muted whitespace-nowrap">
                {t(`checkin.precision.${rec.seloPrecisao}`)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};
