import React from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  BookOpen,
  ClipboardCheck,
  CreditCard,
  History,
  Home,
  LogOut,
  Settings,
  ShieldAlert,
  UserCircle,
} from 'lucide-react';
import { SkipLink } from '../a11y/SkipLink';
import { useLiveAnnouncer } from '../a11y/LiveAnnouncer';
import { SinaliaLogo } from '../brand/SinaliaLogo';
import { useText } from '../../hooks/useText';
import { useThemeSync } from '../../hooks/useThemeSync';
import { useAppStore } from '../../store/useAppStore';

export const AppShell: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { announcePolite } = useLiveAnnouncer();

  const sharedDevice = useAppStore((state) => state.session.sharedDevice);
  const clearAllLocalData = useAppStore((state) => state.clearAllLocalData);

  // When on /crise and not explicitly on ?aba=montar, treat as Crise Agora active (AAA contrast & >=56px targets)
  const searchParams = new URLSearchParams(location.search);
  const isCrisisNowActive =
    location.pathname === '/crise' && searchParams.get('aba') !== 'montar';

  useThemeSync(isCrisisNowActive);

  const navAria = useText('nav.aria_primary');
  const homeLabel = useText('nav.home');
  const checkinLabel = useText('nav.checkin');
  const historyLabel = useText('nav.history');
  const libraryShortLabel = useText('nav.library');
  const libraryFullLabel = useText('nav.library_full');
  const cardsShortLabel = useText('nav.cards');
  const cardsFullLabel = useText('nav.cards_full');
  const crisisShortLabel = useText('nav.crisis');
  const crisisFullLabel = useText('nav.crisis_full');
  const settingsGuideLabel = useText('nav.settings_guide');
  const accountSessionLabel = useText('nav.account_session');
  const sharedDeviceClearLabel = useText('nav.shared_device_clear');
  const sharedDeviceClearedMsg = useText('nav.shared_device_cleared');

  const mobileItems = [
    { to: '/', label: homeLabel, icon: Home, end: true },
    { to: '/checkin', label: checkinLabel, icon: ClipboardCheck, end: false },
    { to: '/biblioteca', label: libraryShortLabel, icon: BookOpen, end: false },
    { to: '/cartoes', label: cardsShortLabel, icon: CreditCard, end: false },
    { to: '/crise', label: crisisShortLabel, icon: ShieldAlert, end: false },
  ];

  const desktopItems = [
    { to: '/', label: homeLabel, icon: Home, end: true },
    { to: '/checkin', label: checkinLabel, icon: ClipboardCheck, end: false },
    { to: '/historico', label: historyLabel, icon: History, end: false },
    { to: '/biblioteca', label: libraryFullLabel, icon: BookOpen, end: false },
    { to: '/cartoes', label: cardsFullLabel, icon: CreditCard, end: false },
    { to: '/crise', label: crisisFullLabel, icon: ShieldAlert, end: false },
    { to: '/ajustes', label: settingsGuideLabel, icon: Settings, end: false },
    { to: '/entrar', label: accountSessionLabel, icon: UserCircle, end: false },
  ];

  const handleQuickSharedClear = () => {
    clearAllLocalData();
    announcePolite(sharedDeviceClearedMsg);
    navigate('/entrar');
  };

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-bg text-text">
      <SkipLink />

      {/* Mobile Top Header (< 768px) — Zero Hamburger Menu */}
      <header className="md:hidden sticky top-0 z-30 bg-surface border-b border-border px-3 py-2.5 flex flex-wrap items-center justify-between gap-2">
        <Link
          to="/"
          className="inline-flex items-center min-h-[3rem] px-1 rounded-lg"
        >
          <SinaliaLogo compact />
        </Link>

        <div className="flex flex-wrap items-center gap-2">
          {sharedDevice && (
            <button
              type="button"
              onClick={handleQuickSharedClear}
              className="inline-flex items-center gap-1.5 min-h-[3rem] px-3 py-2 rounded-xl border border-danger text-danger font-semibold text-xs bg-surface"
            >
              <LogOut className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{sharedDeviceClearLabel}</span>
            </button>
          )}

          {!isCrisisNowActive && (
            <NavLink
              to="/ajustes"
              className={({ isActive }) =>
                `inline-flex items-center gap-1.5 min-h-[3rem] px-3 py-2 rounded-xl text-sm font-semibold transition-colors ${
                  isActive
                    ? 'border-2 border-border-strong bg-primary text-primary-fg'
                    : 'border border-border bg-surface-muted text-text hover:border-border-strong'
                }`
              }
            >
              <Settings className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{settingsGuideLabel}</span>
            </NavLink>
          )}
        </div>
      </header>

      {/* Tablet & Desktop Left Sidebar (>= 768px) */}
      {!isCrisisNowActive && (
        <aside className="hidden md:flex md:flex-col md:w-56 lg:w-64 xl:w-72 md:shrink-0 md:sticky md:top-0 md:h-screen bg-surface border-r border-border p-3.5 lg:p-4 justify-between overflow-y-auto">
          <div>
            <header className="pb-4 mb-4 border-b border-border">
              <Link
                to="/"
                className="inline-flex items-center min-h-[3rem] px-1 rounded-xl max-w-full"
              >
                <SinaliaLogo />
              </Link>
            </header>

            <nav aria-label={navAria}>
              <ul className="space-y-1.5">
                {desktopItems.map((item) => {
                  const Icon = item.icon;
                  return (
                    <li key={item.to}>
                      <NavLink
                        to={item.to}
                        end={item.end}
                        className={({ isActive }) =>
                          `w-full min-h-[3rem] px-3 py-2.5 rounded-xl flex items-center justify-between gap-2 text-sm lg:text-base transition-colors ${
                            isActive
                              ? 'border-2 border-border-strong bg-primary text-primary-fg font-bold shadow-sm'
                              : 'border border-transparent text-text hover:bg-surface-muted hover:border-border font-medium'
                          }`
                        }
                      >
                        {({ isActive }) => (
                          <>
                            <span className="inline-flex items-center gap-2.5 min-w-0">
                              <Icon className="w-5 h-5 shrink-0" aria-hidden="true" />
                              <span className="min-w-0 break-words leading-snug">{item.label}</span>
                            </span>
                            {isActive && (
                              <span aria-hidden="true" className="text-sm font-bold shrink-0">
                                ✓
                              </span>
                            )}
                          </>
                        )}
                      </NavLink>
                    </li>
                  );
                })}
              </ul>
            </nav>
          </div>

          {sharedDevice && (
            <div className="pt-4 mt-4 border-t border-border">
              <button
                type="button"
                onClick={handleQuickSharedClear}
                className="w-full min-h-[3rem] px-3 py-2.5 rounded-xl border-2 border-danger text-danger font-semibold inline-flex items-center justify-center gap-2 hover:bg-surface-muted text-sm"
              >
                <LogOut className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span className="min-w-0 break-words">{sharedDeviceClearLabel}</span>
              </button>
            </div>
          )}
        </aside>
      )}

      {/* Main Content Landmark */}
      <div className="flex-1 min-w-0 flex flex-col">
        <main
          id="conteudo-principal"
          tabIndex={-1}
          className="flex-1 w-full min-w-0 max-w-[60rem] mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-28 md:pb-12 focus:outline-none"
        >
          <Outlet />
        </main>
      </div>

      {/* Mobile Fixed Bottom Navigation (< 768px) — 5 Permanent Destinations */}
      {!isCrisisNowActive && (
        <nav
          aria-label={navAria}
          className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-surface border-t border-border px-1 py-1.5"
        >
          <ul className="grid grid-cols-5 gap-1">
            {mobileItems.map((item) => {
              const Icon = item.icon;
              return (
                <li key={item.to} className="min-w-0">
                  <NavLink
                    to={item.to}
                    end={item.end}
                    className={({ isActive }) =>
                      `min-h-[3.25rem] px-0.5 py-1.5 rounded-xl flex flex-col items-center justify-center text-center transition-colors ${
                        isActive
                          ? 'border-2 border-border-strong bg-primary text-primary-fg font-bold'
                          : 'border border-transparent text-text-muted hover:text-text font-medium'
                      }`
                    }
                  >
                    {({ isActive }) => (
                      <>
                        <Icon className="w-5 h-5 shrink-0" aria-hidden="true" />
                        <span className="text-[0.7rem] sm:text-xs leading-tight mt-0.5 max-w-full break-words">
                          <span>{item.label}</span>
                          {isActive && <span aria-hidden="true"> ✓</span>}
                        </span>
                      </>
                    )}
                  </NavLink>
                </li>
              );
            })}
          </ul>
        </nav>
      )}
    </div>
  );
};
