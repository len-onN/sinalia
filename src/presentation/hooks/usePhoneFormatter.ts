import { useMemo } from 'react';
import {
  formatPhoneDisplay,
  sanitizePhoneForTel,
  spellPhoneDigitsInWords,
} from '../../domain/services/CrisisPlanService';
import { useTranslator } from './useText';

export interface FormattedPhoneInfo {
  telHref: string;
  display: string;
  spelled: string;
}

export function usePhoneFormatter(): (phone: string) => FormattedPhoneInfo {
  const t = useTranslator();

  const digitWords = useMemo<Record<string, string>>(
    () => ({
      '0': t('digits.0'),
      '1': t('digits.1'),
      '2': t('digits.2'),
      '3': t('digits.3'),
      '4': t('digits.4'),
      '5': t('digits.5'),
      '6': t('digits.6'),
      '7': t('digits.7'),
      '8': t('digits.8'),
      '9': t('digits.9'),
    }),
    [t],
  );

  const plusWord = t('digits.plus');

  return (phone: string): FormattedPhoneInfo => {
    const cleanTel = sanitizePhoneForTel(phone);
    return {
      telHref: cleanTel ? `tel:${cleanTel}` : '',
      display: formatPhoneDisplay(phone),
      spelled: spellPhoneDigitsInWords(phone, digitWords, plusWord),
    };
  };
}
