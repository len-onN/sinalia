export type FontSizeScale = 'normal' | 'large' | 'xlarge';
export type ThemeMode = 'soft' | 'high_contrast' | 'calm_dark';
export type CommunicationStyle = 'direto' | 'tecnico' | 'tatil';
export type CheckinMode = 'relampago' | 'corpo_ambiente' | 'energia_masking';
export type NeedCardId = 'masking' | 'body_first' | 'sensory' | 'crisis_cards' | 'low_demand';
export type PrecisionStamp = 'tempo_real' | 'memoria' | 'estimativa' | 'ajustado';
export type BodyResponseState = 'estavel' | 'agitado' | 'desligando';
export type RecoveryStatus = 'sim' | 'pouco' | 'nao';
export type LibraryRating = 'ajudou' | 'neutro' | 'nao_funcionou';
export type CardCategory =
  | 'alimentacao'
  | 'estetica'
  | 'saude'
  | 'trabalho'
  | 'educacao'
  | 'geral'
  | 'viagem'
  | 'personalizado';

export interface SafeWindow {
  start: string;
  end: string;
}

export interface SessionState {
  mode: 'offline_local' | 'simulated_account';
  displayName: string;
  pronouns?: string;
  email?: string;
  sharedDevice: boolean;
  lastActiveAt: string;
}

export interface PreferencesState {
  fontSize: FontSizeScale;
  theme: ThemeMode;
  reducedMotion: boolean;
  communicationStyle: CommunicationStyle;
  pauseModeActive: boolean;
  remindersEnabled: boolean;
  safeWindows: SafeWindow[];
}

export interface OnboardingState {
  completed: boolean;
  skipped: boolean;
  selectedNeeds: NeedCardId[];
  recommendedCheckinMode: CheckinMode;
  transitionNotice?: string;
}

export interface CheckinRecord {
  id: string;
  timestamp: string;
  mode: CheckinMode;
  energia?: 1 | 2 | 3 | 4 | 5;
  cargaSensorial?: 1 | 2 | 3 | 4 | 5;
  sinaisCorporais: string[];
  contexto: string[];
  esforcoMasking?: 0 | 1 | 2 | 3 | 4;
  estadoResposta?: BodyResponseState;
  recuperacao?: RecoveryStatus;
  rotuloOpcional?: string[];
  notaTexto?: string;
  notaAudioUrl?: string;
  seloPrecisao: PrecisionStamp;
}

export interface LibraryFeedbackItem {
  rating?: LibraryRating;
  helpfulCount: number;
  contextsHelpful: string[];
  savedInCrisis: boolean;
}

export interface PreferenceCard {
  id: string;
  titulo: string;
  categoria: CardCategory;
  origem: 'modelo' | 'personalizado';
  mencionarAutismo: boolean;
  tom: 'cordial' | 'direto';
  preferenciasMarcadas: string[];
  gatilhosEvitar: string[];
  notaLivre?: string;
  mensagemFinalEditada: string;
  fixadoNaHome: boolean;
}

export interface TrustedContact {
  name: string;
  relation: string;
  phone: string;
}

export interface CrisisPlanState {
  publicToken: string;
  tokenActive: boolean;
  contextHeader?: string;
  displayName?: string;
  pronouns?: string;
  warningSigns: string[];
  step1CardIds: string[];
  trustedContacts: TrustedContact[];
  supportMessage: string;
  whatHelps: string[];
  whatToAvoid: string[];
  medicalAlerts?: string;
  updatedAt: string;
}

export interface SeenHintsState {
  historicoHintDismissed: boolean;
  bibliotecaHintDismissed: boolean;
}

export interface SinaliaAppState {
  version: 1;
  session: SessionState;
  preferences: PreferencesState;
  onboarding: OnboardingState;
  checkins: CheckinRecord[];
  libraryFeedback: Record<string, LibraryFeedbackItem>;
  preferenceCards: PreferenceCard[];
  crisisPlan: CrisisPlanState;
  lexiconOverrides: Record<string, string>;
  seenHints: SeenHintsState;
}
