import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { LiveAnnouncerProvider } from './presentation/components/a11y/LiveAnnouncer';
import { AppShell } from './presentation/components/layout/AppShell';
import { AuthView } from './presentation/views/AuthView';
import { CheckinView } from './presentation/views/CheckinView';
import { CrisisView } from './presentation/views/CrisisView';
import { HistoryView } from './presentation/views/HistoryView';
import { HomeView } from './presentation/views/HomeView';
import { LibraryView } from './presentation/views/LibraryView';
import { OnboardingView } from './presentation/views/OnboardingView';
import { PreferenceCardsView } from './presentation/views/PreferenceCardsView';
import { PublicCrisisView } from './presentation/views/PublicCrisisView';
import { SettingsGuideView } from './presentation/views/SettingsGuideView';

export const App: React.FC = () => {
  return (
    <LiveAnnouncerProvider>
      <BrowserRouter>
        <Routes>
          {/* Rotas públicas isoladas (LGPD — zero AppShell, zero navegação privada) */}
          <Route path="/crise/demo" element={<PublicCrisisView />} />
          <Route path="/crise/:token" element={<PublicCrisisView />} />

          {/* Rotas privadas dentro do AppShell acessível */}
          <Route element={<AppShell />}>
            <Route path="/" element={<HomeView />} />
            <Route path="/entrar" element={<AuthView />} />
            <Route path="/inicio" element={<OnboardingView />} />
            <Route path="/ajustes" element={<SettingsGuideView />} />
            <Route path="/checkin" element={<CheckinView />} />
            <Route path="/historico" element={<HistoryView />} />
            <Route path="/biblioteca" element={<LibraryView />} />
            <Route path="/cartoes" element={<PreferenceCardsView />} />
            <Route path="/crise" element={<CrisisView />} />
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </LiveAnnouncerProvider>
  );
};
