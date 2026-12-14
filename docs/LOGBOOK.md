# Diário de Bordo do Desenvolvimento — Sinalia

Registro cronológico conciso das decisões arquiteturais (ADRs), entregas por sessão e estado de transição entre chats.

---

## [2026-12-14 12:35] Fase 0 — Fundação, Arquitetura e Governança de Tokens

- **Status:** Concluída (`100%`)
- **Branch:** `main` (commit fundacional direto na `main` + `push origin main`)
- **Modelo utilizado:** Gemini 4 Carbon (High)

### Decisões Arquiteturais Registradas (ADRs)
1. **ADR-01 (Stack Frontend):** Adotado **React + TypeScript + Vite + Tailwind CSS + Zustand + React Router + `lucide-react` (MIT) + `qrcode.react` + Vitest**. Maximiza precisão de geração por IA, aderência 1:1 ao schema `localStorage` (`sinalia_app_state_v1`) e controle direto de HTML5 semântico (WCAG 2.2 AA/AAA e W3C COGA).
2. **ADR-02 (Hospedagem Gratuita com HTTPS e Rotas Limpas):** Adotada **Vercel (Plano Hobby gratuito)** como hospedagem primária (`vercel.json`), com `public/_redirects` espelhado para **Cloudflare Pages** como contingência imediata. Garante HTTPS nativo (`MediaRecorder`, `navigator.share`, Clipboard) e URLs curtas limpas (`/crise/demo`) sem erro 404 ao escanear o QR Code em celulares de terceiros.
3. **ADR-03 (Arquitetura Limpa Pragmática em 3 Camadas):** Separação estrita entre `src/domain/` (regras determinísticas puras testáveis com Vitest: `JitaiEngine`, `HistoryAnalyzer`, `SummaryBuilder`, `CardMessageBuilder`), `src/infrastructure/` (adapters de `localStorage`, áudio, Canvas PNG e dicionário `pt-BR.json`) e `src/presentation/` (Store Zustand, primitivos acessíveis e as 10 Views).
4. **ADR-04 (Engenharia de Contexto e Economia de Tokens):** Os dois PDFs originais (68 páginas somadas) foram integralmente destilados em especificações modulares enxutas por Épico (`docs/specs/epic-1...`, `epic-2...`, `epic-3...`) e listados no `.gitignore`. Criado `AGENTS.md` na raiz para injeção automática das restrições inegociáveis e definida matriz de modelos em `docs/TASKS.md` (delegando massas estáticas de JSON para subagentes `flash`).

### Artefatos Entregues na Fase 0
- `.gitignore`
- `AGENTS.md`
- `README.md`
- `docs/ARCHITECTURE.md`
- `docs/specs/epic-1-shell-and-screens-1-4.md`
- `docs/specs/epic-2-ema-and-screens-5-7.md`
- `docs/specs/epic-3-cards-crisis-screens-8-10.md`
- `docs/TASKS.md`
- `docs/SESSION_PROMPT.md`
- `docs/LOGBOOK.md`

### Handoff para a Próxima Sessão (Épico 1)
- **Próximo passo imediato:** Abrir o chat do **Épico 1** usando o bloco 1 de `docs/SESSION_PROMPT.md` com modelo **Carbon (Medium)** ou **Pro**.
- **Pendências externas paralelas (sem bloqueio para o Épico 1):**
  - Geração opcional do conceito visual do logotipo Sinalia no Gemini Web / Nano Banana (o Épico 1 já criará `<SinaliaLogo />` vetorial funcional desde o primeiro build).
  - Rascunho em paralelo do roteiro do Vídeo Pitch (até 3 min) e tópicos do Pitch Deck.

---

## [2026-12-14 12:58] Épico 1 — Fundação de Código, Shell Acessível, Persona Alex e Telas 1–4

- **Status:** Concluído (`100%` — T1.1 a T1.5)
- **Branch:** `feat/epic-1-shell-onboarding` → merge `--no-ff` na `main`
- **Modelo utilizado:** Gemini 4 Carbon (Medium) + Subagente `flash` (`alexDemoSeed.ts` + `pt-BR.json`)

### Entregas Realizadas
1. **Scaffolding & Deploy Config (T1.1):** Projeto Vite + React 18 + TypeScript estrito + Tailwind CSS + Zustand + React Router + Lucide + `qrcode.react` + Vitest, além de `vercel.json` e `public/_redirects` para SPA routing sem 404.
2. **Domínio, Persistência Local & i18n (T1.2):** Contratos canônicos em `src/domain/entities/AppState.ts`, `LocalStorageRepository` sob chave única `sinalia_app_state_v1`, `LexiconResolver` com interpolação e suporte a `lexiconOverrides`, dicionário `src/infrastructure/i18n/pt-BR.json` (100% sem hardcode no JSX) e factory `alexDemoSeed.ts` (6 check-ins em 7 dias com lacuna neutra no dia `-4`, 3 dias recentes de alta demanda, 3 cartões de preferências e plano de crise `demo`), cobertos por testes Vitest (`alexDemoSeed.test.ts`).
3. **Temas Sensoriais, Marca & AppShell Acessível (T1.3):** Sistema de temas CSS (`soft`, `calm_dark`, `high_contrast`), escalas `rem` (`100% / 115% / 130%`), suporte a `prefers-reduced-motion` e timeout de 20 min em dispositivo compartilhado (`useThemeSync`). Implementados `<SinaliaLogo />` vetorial sem quebra-cabeça + `public/favicon.svg`, `SkipLink`, `LiveAnnouncer` (`polite`/`assertive`), `FocusTrapModal` (`Esc` + devolução de foco), `SegmentedScale` (zero sliders), `SelectableChip` e `AppShell` responsivo (BottomNav `<768px` e Sidebar `>=768px`, zero menu hambúrguer, ocultação automática de navegação secundária em `/crise`).
4. **Telas 1 a 4 & Isolamento LGPD das Rotas Públicas (T1.4):**
   - `AuthView` (`/entrar`): acesso sem cadastro em 1 clique, login simulado (OTP, biometria/PIN, Google, senha mostrar/ocultar), validação literal de e-mail com `aria-describedby`, modo aparelho compartilhado e tabela semântica offline vs. conta.
   - `OnboardingView` (`/inicio`): botão pular sem culpa, 5 cartões `role="checkbox"` com badge `Selecionado ✓`, seletor de estilo comunicacional e guia opcional de 1 minuto.
   - `HomeView` (`/`): saudação dinâmica, banner pós-mapeamento dispensável, priorização automática de Crise/Cartões quando `crisis_cards` selecionado, Modo Pausa/Hiperfoco, acesso imediato ao Cartão Digital de Crise offline com botões assertivos (`SIM / NÃO / PRECISO SAIR DAQUI`) e Modo Balcão em tela cheia para os cartões fixados.
   - `SettingsGuideView` (`/ajustes`): ajustes sensoriais ao vivo, Guia Multimodal `#guia` com diagramas lineares COGA, janelas seguras de lembretes, exportação JSON, restauração em 1 clique da Persona Alex e modal seguro para limpeza local.
   - Placeholders acessíveis para Telas 5–9 e `PublicCrisisView` (`/crise/demo` e `/crise/:token`) fora do `AppShell`, lendo estritamente `crisisPlan`.
5. **Validação (T1.5):** `npm run typecheck`, `npm run test` (3/3) e `npm run build` aprovados sem erros.

### Handoff para a Próxima Sessão (Épico 2)
- **Próximo passo imediato:** Executar o **Épico 2** (`feat/epic-2-ema-library`) lendo apenas `docs/ARCHITECTURE.md`, `docs/LOGBOOK.md` e `docs/specs/epic-2-ema-and-screens-5-7.md` para implementar `JitaiEngine`, `HistoryAnalyzer`, `SummaryBuilder`, `AudioRecorderAdapter` e as Telas 5 (`/checkin`), 6 (`/historico`) e 7 (`/biblioteca`).
