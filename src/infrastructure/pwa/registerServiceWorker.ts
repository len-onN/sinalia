/**
 * Registra o Service Worker do Sinalia apenas em ambiente de produção (HTTPS / localhost preview)
 * para garantir funcionamento offline integral (Modo Crise, Cartões no Modo Balcão e Check-ins locais)
 * sem interferir no HMR durante `npm run dev`.
 */
export function registerServiceWorker(): void {
  if (!import.meta.env.PROD) return;
  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return;

  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js', { scope: '/' }).catch(() => {
      // Falha silenciosa e não bloqueante caso o navegador restrinja Service Workers (ex.: aba anônima restrita).
    });
  });
}
