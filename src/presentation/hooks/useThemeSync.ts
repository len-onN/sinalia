import { useEffect } from 'react';
import { useAppStore } from '../store/useAppStore';

/**
 * Sincroniza variáveis sensoriais (tema, escala tipográfica em rem e movimento reduzido)
 * diretamente no elemento <html> e monitora timeout de 20 min quando sharedDevice está ativo.
 */
export function useThemeSync(forceHighContrast = false): void {
  const theme = useAppStore((state) => state.preferences.theme);
  const fontSize = useAppStore((state) => state.preferences.fontSize);
  const reducedMotion = useAppStore((state) => state.preferences.reducedMotion);
  const sharedDevice = useAppStore((state) => state.session.sharedDevice);
  const clearAllLocalData = useAppStore((state) => state.clearAllLocalData);
  const touchActivity = useAppStore((state) => state.touchActivity);

  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute('data-theme', forceHighContrast ? 'high_contrast' : theme);
    root.setAttribute('data-font-scale', fontSize);
    root.setAttribute('data-reduced-motion', reducedMotion ? 'true' : 'false');
  }, [theme, fontSize, reducedMotion, forceHighContrast]);

  useEffect(() => {
    if (!sharedDevice) {
      return;
    }

    const TWENTY_MINUTES_MS = 20 * 60 * 1000;
    let inactivityTimer = window.setTimeout(() => {
      clearAllLocalData();
    }, TWENTY_MINUTES_MS);

    const resetTimer = () => {
      window.clearTimeout(inactivityTimer);
      touchActivity();
      inactivityTimer = window.setTimeout(() => {
        clearAllLocalData();
      }, TWENTY_MINUTES_MS);
    };

    window.addEventListener('pointerdown', resetTimer, { passive: true });
    window.addEventListener('keydown', resetTimer);

    return () => {
      window.clearTimeout(inactivityTimer);
      window.removeEventListener('pointerdown', resetTimer);
      window.removeEventListener('keydown', resetTimer);
    };
  }, [sharedDevice, clearAllLocalData, touchActivity]);
}
