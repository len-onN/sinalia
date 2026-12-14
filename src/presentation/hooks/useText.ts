import { useCallback } from 'react';
import { defaultLexiconResolver } from '../../infrastructure/i18n/LexiconResolver';
import { useAppStore } from '../store/useAppStore';

export function useText(
  key: string,
  params?: Record<string, string | number>,
): string {
  const lexiconOverrides = useAppStore((state) => state.lexiconOverrides);
  return defaultLexiconResolver.resolve(key, lexiconOverrides, params);
}

export function useTranslator(): (
  key: string,
  params?: Record<string, string | number>,
) => string {
  const lexiconOverrides = useAppStore((state) => state.lexiconOverrides);
  return useCallback(
    (key: string, params?: Record<string, string | number>) =>
      defaultLexiconResolver.resolve(key, lexiconOverrides, params),
    [lexiconOverrides],
  );
}
