import React, { useId, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Check,
  Eye,
  EyeOff,
  Fingerprint,
  Globe,
  KeyRound,
  Mail,
  ShieldCheck,
  Smartphone,
} from 'lucide-react';
import { useLiveAnnouncer } from '../components/a11y/LiveAnnouncer';
import { SelectableChip } from '../components/primitives/SelectableChip';
import { useText } from '../hooks/useText';
import { useAppStore } from '../store/useAppStore';

function isValidEmailFormat(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed) return false;
  const atIndex = trimmed.indexOf('@');
  if (atIndex <= 0) return false;
  const domain = trimmed.slice(atIndex + 1);
  return domain.includes('.') && !domain.startsWith('.') && !domain.endsWith('.');
}

export const AuthView: React.FC = () => {
  const navigate = useNavigate();
  const { announcePolite } = useLiveAnnouncer();

  const session = useAppStore((state) => state.session);
  const onboarding = useAppStore((state) => state.onboarding);
  const enterOfflineMode = useAppStore((state) => state.enterOfflineMode);
  const enterSimulatedAccount = useAppStore((state) => state.enterSimulatedAccount);
  const setSharedDevice = useAppStore((state) => state.setSharedDevice);

  const [displayName, setDisplayName] = useState(session.displayName);
  const [pronouns, setPronouns] = useState(session.pronouns ?? '');
  const [email, setEmail] = useState(session.email ?? '');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [emailErrorVisible, setEmailErrorVisible] = useState(false);

  const nameId = useId();
  const pronounsId = useId();
  const emailId = useId();
  const emailErrorId = useId();
  const passwordId = useId();

  const title = useText('auth.title');
  const subtitle = useText('auth.subtitle');
  const offlineCardTitle = useText('auth.offline_card_title');
  const offlineCta = useText('auth.offline_cta');
  const offlineSupport = useText('auth.offline_support');
  const accountSectionTitle = useText('auth.account_section_title');
  const nameLabel = useText('auth.name_label');
  const namePlaceholder = useText('auth.name_placeholder');
  const pronounsToggle = useText('auth.pronouns_toggle');
  const pronounsLabel = useText('auth.pronouns_label');
  const pronounsPlaceholder = useText('auth.pronouns_placeholder');
  const emailLabel = useText('auth.email_label');
  const emailPlaceholder = useText('auth.email_placeholder');
  const emailErrorText = useText('auth.email_error');
  const methodsLegend = useText('auth.methods_legend');
  const methodOtp = useText('auth.method_otp');
  const methodBiometric = useText('auth.method_biometric');
  const biometricNote = useText('auth.biometric_note');
  const methodGoogle = useText('auth.method_google');
  const methodPasswordSummary = useText('auth.method_password_summary');
  const passwordLabel = useText('auth.password_label');
  const passwordShow = useText('auth.password_show');
  const passwordHide = useText('auth.password_hide');
  const passwordSubmit = useText('auth.password_submit');
  const statusSimulatedLogin = useText('auth.status_simulated_login');
  const statusOfflineLogin = useText('auth.status_offline_login');
  const sharedDeviceTitle = useText('auth.shared_device_title');
  const sharedDeviceLabel = useText('auth.shared_device_label');
  const sharedDeviceDescription = useText('auth.shared_device_description');
  const lgpdNotice = useText('auth.lgpd_notice');
  const comparisonSummary = useText('auth.comparison_summary');
  const colLocal = useText('auth.comparison_col_local');
  const colAccount = useText('auth.comparison_col_account');
  const row1Local = useText('auth.comparison_row_1_local');
  const row1Account = useText('auth.comparison_row_1_account');
  const row2Local = useText('auth.comparison_row_2_local');
  const row2Account = useText('auth.comparison_row_2_account');
  const row3Local = useText('auth.comparison_row_3_local');
  const row3Account = useText('auth.comparison_row_3_account');
  const row4Local = useText('auth.comparison_row_4_local');
  const row4Account = useText('auth.comparison_row_4_account');

  const nextRoute = !onboarding.completed && !onboarding.skipped ? '/inicio' : '/';

  const handleUseWithoutAccount = () => {
    enterOfflineMode(session.sharedDevice);
    announcePolite(statusOfflineLogin);
    navigate(nextRoute);
  };

  const handleSimulatedLogin = (requireEmail: boolean) => {
    if (requireEmail && !isValidEmailFormat(email)) {
      setEmailErrorVisible(true);
      announcePolite(emailErrorText);
      return;
    }

    setEmailErrorVisible(false);
    enterSimulatedAccount({
      displayName,
      pronouns,
      email: email.trim() || undefined,
      sharedDevice: session.sharedDevice,
    });
    announcePolite(statusSimulatedLogin);
    navigate(nextRoute);
  };

  const comparisonRows = [
    { local: row1Local, account: row1Account },
    { local: row2Local, account: row2Account },
    { local: row3Local, account: row3Account },
    { local: row4Local, account: row4Account },
  ];

  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-text">
          {title}
        </h1>
        <p className="text-base text-text-muted leading-relaxed">{subtitle}</p>
      </header>

      {/* Bloco 1 — Cartão de acesso imediato (destaque no topo) */}
      <section
        aria-labelledby="auth-offline-heading"
        className="sinalia-card rounded-2xl border-2 border-border-strong bg-surface p-5 sm:p-6 space-y-4 shadow-sm"
      >
        <div className="flex items-center gap-2.5">
          <Smartphone className="w-6 h-6 text-primary shrink-0" aria-hidden="true" />
          <h2 id="auth-offline-heading" className="text-xl font-bold text-text">
            {offlineCardTitle}
          </h2>
        </div>

        <button
          type="button"
          onClick={handleUseWithoutAccount}
          className="w-full min-h-[3.25rem] px-5 py-3.5 rounded-xl bg-primary text-primary-fg font-bold text-base sm:text-lg inline-flex items-center justify-center gap-2.5 shadow-sm hover:opacity-95"
        >
          <Check className="w-5 h-5 shrink-0" aria-hidden="true" />
          <span>{offlineCta}</span>
        </button>

        <p className="text-sm text-text-muted leading-relaxed">{offlineSupport}</p>
      </section>

      {/* Bloco 2 — Entrar ou criar conta (simulado, minimização LGPD) */}
      <section
        aria-labelledby="auth-account-heading"
        className="sinalia-card rounded-2xl border border-border bg-surface p-5 sm:p-6 space-y-5"
      >
        <h2 id="auth-account-heading" className="text-xl font-bold text-text">
          {accountSectionTitle}
        </h2>

        <div className="space-y-4">
          <div>
            <label
              htmlFor={nameId}
              className="block text-base font-semibold text-text mb-1.5"
            >
              {nameLabel}
            </label>
            <input
              id={nameId}
              type="text"
              autoComplete="given-name"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder={namePlaceholder}
              className="w-full min-h-[3rem] px-4 py-2.5 rounded-xl border border-border bg-bg text-text text-base"
            />
          </div>

          <details className="rounded-xl border border-border bg-bg p-3.5">
            <summary className="cursor-pointer font-semibold text-text min-h-[2.5rem] flex items-center">
              {pronounsToggle}
            </summary>
            <div className="mt-3">
              <label
                htmlFor={pronounsId}
                className="block text-sm font-semibold text-text mb-1.5"
              >
                {pronounsLabel}
              </label>
              <input
                id={pronounsId}
                type="text"
                value={pronouns}
                onChange={(e) => setPronouns(e.target.value)}
                placeholder={pronounsPlaceholder}
                className="w-full min-h-[3rem] px-4 py-2.5 rounded-xl border border-border bg-surface text-text text-base"
              />
            </div>
          </details>

          <div>
            <label
              htmlFor={emailId}
              className="block text-base font-semibold text-text mb-1.5"
            >
              {emailLabel}
            </label>
            <input
              id={emailId}
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (emailErrorVisible && isValidEmailFormat(e.target.value)) {
                  setEmailErrorVisible(false);
                }
              }}
              placeholder={emailPlaceholder}
              aria-invalid={emailErrorVisible}
              aria-describedby={emailErrorVisible ? emailErrorId : undefined}
              className={`w-full min-h-[3rem] px-4 py-2.5 rounded-xl border bg-bg text-text text-base ${
                emailErrorVisible ? 'border-2 border-danger' : 'border-border'
              }`}
            />
            {emailErrorVisible && (
              <p
                id={emailErrorId}
                role="alert"
                className="mt-2 text-sm font-semibold text-danger"
              >
                {emailErrorText}
              </p>
            )}
          </div>
        </div>

        <fieldset className="border-0 p-0 m-0 space-y-3">
          <legend className="text-base font-bold text-text mb-2">
            {methodsLegend}
          </legend>

          <button
            type="button"
            onClick={() => handleSimulatedLogin(true)}
            className="w-full min-h-[3rem] px-4 py-3 rounded-xl border-2 border-border-strong bg-surface text-text font-semibold text-left inline-flex items-center gap-3 hover:bg-surface-muted"
          >
            <Mail className="w-5 h-5 text-primary shrink-0" aria-hidden="true" />
            <span>{methodOtp}</span>
          </button>

          <div className="rounded-xl border border-border bg-bg p-3.5 space-y-2">
            <button
              type="button"
              onClick={() => handleSimulatedLogin(false)}
              className="w-full min-h-[3rem] px-4 py-3 rounded-xl border border-border bg-surface text-text font-semibold text-left inline-flex items-center gap-3 hover:border-border-strong"
            >
              <Fingerprint
                className="w-5 h-5 text-primary shrink-0"
                aria-hidden="true"
              />
              <span>{methodBiometric}</span>
            </button>
            <p className="text-xs sm:text-sm text-text-muted px-1">
              {biometricNote}
            </p>
          </div>

          <button
            type="button"
            onClick={() => handleSimulatedLogin(false)}
            className="w-full min-h-[3rem] px-4 py-3 rounded-xl border border-border bg-surface text-text font-semibold text-left inline-flex items-center gap-3 hover:border-border-strong"
          >
            <Globe className="w-5 h-5 text-primary shrink-0" aria-hidden="true" />
            <span>{methodGoogle}</span>
          </button>

          <details className="rounded-xl border border-border bg-bg p-3.5">
            <summary className="cursor-pointer font-semibold text-text min-h-[2.75rem] flex items-center gap-2">
              <KeyRound className="w-4 h-4 text-primary shrink-0" aria-hidden="true" />
              <span>{methodPasswordSummary}</span>
            </summary>

            <div className="mt-3 space-y-3">
              <div>
                <label
                  htmlFor={passwordId}
                  className="block text-sm font-semibold text-text mb-1.5"
                >
                  {passwordLabel}
                </label>
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    id={passwordId}
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="flex-1 min-w-0 min-h-[3rem] px-4 py-2.5 rounded-xl border border-border bg-surface text-text text-base"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-pressed={showPassword}
                    className="min-h-[3rem] px-4 py-2.5 rounded-xl border border-border bg-surface text-text font-semibold inline-flex items-center justify-center gap-2 hover:border-border-strong"
                  >
                    {showPassword ? (
                      <EyeOff className="w-4 h-4 shrink-0" aria-hidden="true" />
                    ) : (
                      <Eye className="w-4 h-4 shrink-0" aria-hidden="true" />
                    )}
                    <span>{showPassword ? passwordHide : passwordShow}</span>
                  </button>
                </div>
              </div>

              <button
                type="button"
                onClick={() => handleSimulatedLogin(true)}
                className="w-full min-h-[3rem] px-4 py-3 rounded-xl bg-primary text-primary-fg font-bold inline-flex items-center justify-center gap-2"
              >
                <span>{passwordSubmit}</span>
              </button>
            </div>
          </details>
        </fieldset>
      </section>

      {/* Bloco 3 — Segurança do dispositivo */}
      <section
        aria-labelledby="auth-device-heading"
        className="sinalia-card rounded-2xl border border-border bg-surface p-5 sm:p-6 space-y-3"
      >
        <h2 id="auth-device-heading" className="text-xl font-bold text-text">
          {sharedDeviceTitle}
        </h2>
        <SelectableChip
          label={sharedDeviceLabel}
          description={sharedDeviceDescription}
          selected={session.sharedDevice}
          onToggle={() => setSharedDevice(!session.sharedDevice)}
          showBadgeText
        />
      </section>

      {/* Bloco 4 — Rodapé LGPD e Fronteira Regulatória */}
      <section
        aria-labelledby="auth-lgpd-heading"
        className="sinalia-card rounded-2xl border border-border bg-surface-muted p-5 sm:p-6 space-y-4"
      >
        <div className="flex items-start gap-3">
          <ShieldCheck
            className="w-6 h-6 text-primary shrink-0 mt-0.5"
            aria-hidden="true"
          />
          <p id="auth-lgpd-heading" className="text-sm sm:text-base text-text leading-relaxed">
            {lgpdNotice}
          </p>
        </div>

        <details className="rounded-xl border border-border bg-surface p-4">
          <summary className="cursor-pointer font-semibold text-text min-h-[2.75rem] flex items-center">
            {comparisonSummary}
          </summary>

          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm sm:text-base">
              <thead>
                <tr className="border-b-2 border-border-strong">
                  <th scope="col" className="py-2.5 pr-4 font-bold text-text w-1/2">
                    {colLocal}
                  </th>
                  <th scope="col" className="py-2.5 pl-4 font-bold text-text w-1/2">
                    {colAccount}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {comparisonRows.map((row, index) => (
                  <tr key={index}>
                    <td className="py-3 pr-4 align-top text-text">{row.local}</td>
                    <td className="py-3 pl-4 align-top text-text-muted">
                      {row.account}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </details>
      </section>
    </div>
  );
};
