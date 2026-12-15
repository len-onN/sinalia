# Arquitetura de Software e Diretrizes Técnicas — Sinalia

Este documento estabelece o desenho arquitetural do protótipo navegável **Sinalia**, equilibrando **Código Limpo, Orientação a Objetos, Design Patterns e Escalabilidade** com pragmatismo para entrega rápida e baixa taxa de defeitos.

---

## 1. Arquitetura Limpa Pragmática (3 Camadas)

O código-fonte em `src/` é estritamente dividido em três camadas com fluxo unidirecional de dependência (`presentation` → `infrastructure` → `domain`):

```text
src/
├── domain/                          # Camada Pura de Negócio (Zero React / Zero DOM)
│   ├── entities/
│   │   ├── AppState.ts              # Contratos canônicos do estado e entidades
│   │   ├── ConsultationDossier.ts   # Contratos de curadoria seletiva LGPD para consulta (Épico 5)
│   │   ├── LibraryCard.ts           # Modelo das 8 cartas multidimensionais
│   │   └── PreferenceTemplate.ts    # Modelo dos 7 templates e cartões do usuário
│   ├── services/
│   │   ├── JitaiEngine.ts           # Specification + Strategy Pattern (6 classes pós-check-in)
│   │   ├── HistoryAnalyzer.ts       # Coocorrências, sinais frequentes e desgaste acumulado
│   │   ├── SummaryBuilder.ts        # Builder Pattern para o resumo clínico rápido (.txt 8 linhas)
│   │   ├── ConsultationDossierBuilder.ts # Curadoria por dias/notas/áudios + transparência de recorte (Épico 5)
│   │   ├── DossierStaticSvgBuilder.ts    # Serializador SVG puro de alto contraste p/ HTML e A4 (Épico 5)
│   │   ├── CrisisPlanService.ts     # Regras determinísticas de token público, telefones e Degrau 1
│   │   └── CardMessageBuilder.ts    # Builder Pattern para mensagem de preferência (tom + autismo)
│   └── data/
│       ├── libraryCardsCatalog.ts   # Metadados estruturais das 8 cartas (chaves i18n + regras)
│       ├── preferenceTemplates.ts   # Metadados dos 7 modelos de cartões
│       └── alexDemoSeed.ts          # Factory do estado inicial da Persona Demonstrativa (Alex)
│
├── infrastructure/                  # Adaptadores de Plataforma e Recursos Externos
│   ├── storage/
│   │   ├── IStateRepository.ts      # Interface de repositório (preparada para futuro Backend/API)
│   │   └── LocalStorageRepository.ts# Implementação local sob chave única 'sinalia_app_state_v1'
│   ├── audio/
│   │   └── AudioRecorderAdapter.ts  # MediaRecorder API (60s) + fallback WAV demonstrativo seguro
│   ├── canvas/
│   │   └── LockScreenCanvasExporter.ts # Gerador HTML5 Canvas → PNG vertical 1080×1920
│   ├── dossier/                     # Exportadores offline do Dossiê de Consulta (Épico 5)
│   │   ├── DossierHtmlExporter.ts   # Gera HTML5 único autossuficiente (SVG + <audio> DataURL + anti-XSS)
│   │   └── DossierFileDownloader.ts # Download local de .html, .txt detalhado e áudio individual
│   ├── pwa/
│   │   └── registerServiceWorker.ts # Registro de Service Worker offline em produção
│   └── i18n/
│       ├── pt-BR.json               # Dicionário único estruturado por namespaces semânticos
│       └── LexiconResolver.ts       # Resolvedor em 2 camadas: lexiconOverrides[k] ?? ptBR[k]
│
├── presentation/                    # Interface React Acessível (WCAG 2.2 AA/AAA + W3C COGA)
│   ├── store/
│   │   └── useAppStore.ts           # Store Zustand acoplado ao IStateRepository + actions limpas
│   ├── hooks/
│   │   ├── useText.ts               # Hook de acesso ao LexiconResolver
│   │   └── useThemeSync.ts          # Sincroniza tema, escala rem e reduced-motion no <html>
│   ├── components/
│   │   ├── a11y/                    # SkipLink, LiveAnnouncer (polite/assertive), FocusTrapModal
│   │   ├── primitives/              # SegmentedScale (zero slider), SelectableChip
│   │   ├── brand/                   # SinaliaLogo (SVG vetorial adaptável a variáveis de tema)
│   │   ├── history/                 # LongitudinalSvgChart + LongitudinalHtmlTable
│   │   ├── dossier/                 # DossierBuilderPanel, DossierScreenModal, DossierPrintSheetA4 (Épico 5)
│   │   ├── crisis/                  # CalmVisualTimer, OfflineCrisisFullscreen, CrisisPrintSheetA4
│   │   └── layout/                  # AppShell (Header + BottomNav <768px / Sidebar >=768px)
│   └── views/                       # As 10 Telas (1 componente de rota por tela)
│       ├── AuthView.tsx             # 1. /entrar
│       ├── OnboardingView.tsx       # 2. /inicio
│       ├── HomeView.tsx             # 3. /
│       ├── SettingsGuideView.tsx    # 4. /ajustes
│       ├── CheckinView.tsx          # 5. /checkin
│       ├── HistoryView.tsx          # 6. /historico
│       ├── LibraryView.tsx          # 7. /biblioteca
│       ├── PreferenceCardsView.tsx  # 8. /cartoes
│       ├── CrisisView.tsx           # 9. /crise
│       └── PublicCrisisView.tsx     # 10. /crise/demo e /crise/:token (isolada, fora do AppShell)
└── main.tsx
```

---

## 2. Design Patterns Aplicados (Onde Agregam Valor Real)

1. **Specification & Strategy Pattern (`JitaiEngine`):**
   - Cada uma das 6 classes de estado pós-check-in (*Hiperativação*, *Sobrecarga Sensorial*, *Neblina/Alexitimia*, *Inquietação*, *Bateria Crítica*, *Desgaste Acumulado*) é encapsulada como uma regra determinística (`IJitaiRule`) com `matches(current, recentHistory)` e `recommend(context, feedback)`.
   - Aplica travas de segurança explícitas (ex.: ocultar *Água fria* `#2` quando `contexto` inclui `transporte` ou `sem_espaco_privado`; ocultar esforço motor `#3`/`#6` em bateria crítica; forçar texto curto em `cargaSensorial >= 4`) e retorna a frase literal de explicabilidade.
2. **Builder Pattern (`SummaryBuilder`, `CardMessageBuilder`, `ConsultationDossierBuilder` e `DossierHtmlExporter`):**
   - Constrói saídas textuais e documentais determinísticas passo a passo: o resumo clínico rápido `.txt` (8 linhas), a mensagem pré-preenchida dos cartões de preferência (tom `cordial | direto` + abertura opcional de autismo + chips) e o **Dossiê Seletivo para Consulta** (recorte granular de dias/episódios com declaração explícita de escopo contra viés clínico, inclusão *Opt-In* LGPD de anotações escritas e notas de voz, SVG vetorial estático e pacote `.html` único autossuficiente 100% offline com sanitização anti-XSS).
3. **Repository & Adapter Pattern (`IStateRepository`, `AudioRecorderAdapter`):**
   - Os componentes React jamais chamam `window.localStorage` ou `MediaRecorder` diretamente. Isso permite substituir a persistência local por sincronização em nuvem (Fase 1/2) sem tocar nas telas, além de garantir fallback funcional imediato em navegadores sem permissão de microfone.
4. **Two-Tier Dictionary Resolver (`LexiconResolver` / `useText`):**
   - Resolve `lexiconOverrides[key] ?? ptBR[key]` com interpolação simples `{variavel}`, preparando tradução futura (`i18n`) e vocabulário neurodiverso customizável (*"Meu Vocabulário"* na Fase 1).

---

## 3. Contrato Canônico de Estado (`sinalia_app_state_v1`)

Todas as 10 telas consomem exclusivamente o schema abaixo (fiel ao Apêndice C da especificação):

```typescript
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
  safeWindows: Array<{ start: string; end: string }>;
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
  timestamp: string; // ISO 8601
  mode: CheckinMode;
  energia?: 1 | 2 | 3 | 4 | 5;
  cargaSensorial?: 1 | 2 | 3 | 4 | 5;
  sinaisCorporais: string[]; // inclui 'nao_identifico' como opção de 1ª classe
  contexto: string[];
  esforcoMasking?: 0 | 1 | 2 | 3 | 4;
  estadoResposta?: BodyResponseState;
  recuperacao?: RecoveryStatus;
  rotuloOpcional?: string[];
  notaTexto?: string;
  notaAudioUrl?: string; // Data URL/Blob URL ou 'demo:sample-voice-note'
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
  publicToken: string; // inicial: 'demo'
  tokenActive: boolean;
  contextHeader?: string;
  displayName?: string;
  pronouns?: string;
  warningSigns: string[];
  step1CardIds: string[]; // 2 a 3 IDs das cartas da Biblioteca Segura
  trustedContacts: TrustedContact[];
  supportMessage: string;
  whatHelps: string[];
  whatToAvoid: string[];
  medicalAlerts?: string;
  updatedAt: string;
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
  seenHints: {
    historicoHintDismissed: boolean;
    bibliotecaHintDismissed: boolean;
  };
}
```
*(Nota: na tipagem real de `SinaliaAppState`, `session: SessionState` sem caracteres estranhos.)*

---

## 4. Sistema Visual, Temas Sensoriais e Diretrizes de Logotipo

### 4.1 Variáveis CSS de Tema (aplicadas em `document.documentElement`)
- **`soft` (Padrão Suave — baixo ofuscamento):**
  - Fundo principal: `#F7F6F2` (off-white quente) | Superfície/Card: `#FFFFFF`
  - Texto primário: `#1C2423` | Texto secundário: `#435250`
  - Cor primária da marca: `#1B5E5A` (Verde-Petróleo sereno, contraste `> 7:1` com branco)
  - Acento de foco (`:focus-visible`): anel sólido `3px` em `#0F4C81` / `#D97706`
- **`calm_dark` (Escuro Calmo — ideal para fotofobia):**
  - Fundo principal: `#161A1D` | Superfície/Card: `#20262B`
  - Texto primário: `#E7ECEF` (sem branco `100%` estourado) | Primária: `#5AB1AA`
- **`high_contrast` (Alto Contraste AAA `≥ 7:1` — acionado também automaticamente na aba `Crise Agora`):**
  - Fundo: `#000000` (ou `#FFFFFF` em impressão) | Superfície: `#0A0A0A` com bordas `2px solid #FFFFFF`
  - Texto: `#FFFFFF` | Destaques/Foco/ Estado selecionado: `#FFD60A` (amarelo de altíssima visibilidade)

### 4.2 Escalonamento Tipográfico
- Aplicado no `<html>` (`font-size`): `normal` = `100%` (`16px`), `large` = `115%` (`18.4px`), `xlarge` = `130%` (`20.8px`). Todas as medidas de espaçamento e fonte em `rem`.

### 4.3 Diretrizes Técnicas para o Logotipo Sinalia
Para compatibilidade total entre cabeçalho responsivo, 3 temas sensoriais, `@media print`, PWA e Pitch Deck:
1. **Conceito Visual Recomendado (Design Não Infantilizado):**
   - **Evitar peças de quebra-cabeça** (símbolo rejeitado por grande parte da comunidade autista adulta).
   - **Símbolo ideal (*Isotipo*):** ondas concêntricas suaves, farol/pulso sereno ou formas orgânicas geométricas representando *sinal interno → acolhimento e equilíbrio*.
2. **Como Gerar no Gemini Web / Nano Banana:**
   - Pedir **apenas o símbolo (isotipo) sem texto dentro da imagem**, proporção **1:1 (`1024×1024 px`)**, estilo **flat vetorial minimalista**, **2 cores sólidas** (`#1B5E5A` verde-petróleo e `#D98A3C` âmbar suave ou `#66B2AC` água-marinha), centralizado com **15% de margem livre** sobre fundo sólido claro (`#FFFFFF`).
3. **Arquivos Finais na Aplicação (`public/` + Componente SVG):**
   - `<SinaliaLogo />` (`src/presentation/components/brand/SinaliaLogo.tsx`): versão SVG limpa usando `currentColor`/variáveis CSS + *wordmark* tipográfico `Sinalia` ao lado (garante contraste `≥ 7:1` no Alto Contraste e nitidez na impressão A4).
   - `public/favicon.svg` (`32×32` vetorial)
   - `public/apple-touch-icon.png` (`180×180 px`, fundo sólido sem transparência)
   - `public/pwa-192x192.png` (`192×192 px`) e `public/pwa-512x512.png` (`512×512 px`)

---

## 5. Publicação Gratuita (SPA Routing + HTTPS)

Para que o QR Code (`https://<dominio>/crise/demo` ou `/crise/:token`) abra instantaneamente no celular de qualquer terceiro sem erro `404`:
- **Vercel (Principal):** arquivo `vercel.json` na raiz:
  ```json
  {
    "rewrites": [{ "source": "/(.*)", "destination": "/index.html" }]
  }
  ```
- **Cloudflare Pages / Netlify (Redundância):** arquivo `public/_redirects`:
  ```text
  /* /index.html 200
  ```
