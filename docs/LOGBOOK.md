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

---

## [2026-12-14 14:18] Épico 2 — Núcleo Longitudinal, Motor JITAI e Biblioteca Segura (Telas 5–7)

- **Status:** Concluído (`100%` — T2.1 a T2.6)
- **Branch:** `feat/epic-2-ema-library` → merge `--no-ff` na `main`
- **Modelo utilizado:** Gemini 4 Carbon (High) + Subagente `flash` (`libraryCardsCatalog.ts` + 8 cartas × 3 estilos em `pt-BR.json`)

### Entregas Realizadas
1. **Motores Determinísticos de Domínio & Testes Unitários (T2.1):**
   - `JitaiEngine` (`src/domain/services/JitaiEngine.ts`): avaliação determinística das 6 classes fisiológicas/sensoriais com travas globais de segurança (ocultação de `card-2` sem pia em `transporte`/`sem_espaco_privado`, bloqueio de esforço motor `card-3`/`card-6` em bateria crítica, bloqueio de silêncio fechado `card-5` em ruminação, adaptação automática para estilo `direto` em carga sensorial `>= 4`, nota calma de desgaste acumulado e priorização explicável de cartas marcadas como `Ajudou`).
   - `HistoryAnalyzer` (`src/domain/services/HistoryAnalyzer.ts`): agregação diária com lacunas neutras (`null` em dias sem registro, jamais queda para zero), top sinais corporais (excluindo meta-opções como `nao_identifico`), coocorrência sinal × contexto com trava anti-falso-positivo (`count >= 2`) e cálculo de sequência consecutiva de desgaste acumulado com guarda temporal de 72h.
   - `SummaryBuilder` (`src/domain/services/SummaryBuilder.ts`): geração literal em 8 linhas do Resumo Estruturado para Consulta (`.txt`).
   - Suíte Vitest expandida para 5 arquivos / 15 testes (`JitaiEngine.test.ts`, `HistoryAnalyzer.test.ts`, `SummaryBuilder.test.ts`, `libraryCardsCatalog.test.ts`, `alexDemoSeed.test.ts`).
2. **Catálogo das 8 Cartas, Léxico Externalizado & Áudio (T2.2):**
   - `LibraryCard.ts` + `libraryCardsCatalog.ts` populado via subagente `flash` junto às chaves literais das 8 cartas × 3 estilos (`direto`, `tecnico`, `tatil`), durações, indicações, contraindicações, estados paralelos e bloco universal `"E se eu testei e piorou?"` em `pt-BR.json`.
   - `AudioRecorderAdapter` (`src/infrastructure/audio/AudioRecorderAdapter.ts`): gravação via `MediaRecorder` até 60s persistida em Data URL + gerador offline de WAV suave (`createDemoVoiceNoteDataUrl`) como fallback demonstrativo explícito.
3. **Telas 5, 6 e 7 Completas e Acessíveis (T2.3 a T2.5):**
   - `CheckinView` (`/checkin`): 3 modos unificados (`Relâmpago 10s`, `Corpo & Ambiente`, `Energia & Esforço Social`), zero sliders (`SegmentedScale` + `SelectableChip`), tratamento de 1ª classe para alexitimia (`Não consigo identificar agora` suprimindo o bloco de nomear estado), diário multimodal texto/voz com fallback de protótipo, selo de precisão + edição retroativa (`?edit=<id>` → `ajustado`), validação gentil e painel pós-registro JITAI com transferência de foco e botão de igual peso visual `"Agora não — só voltar ao início"`.
   - `HistoryView` (`/historico`): micro-cartão *Just-in-Time*, faixa fixa sempre visível de ressalva clínica, filtros `7d / 14d / Todos`, alternância 1 toque entre `LongitudinalSvgChart` (linha com quebra neutra em dias em branco + barras tracejadas/hachuradas) e `LongitudinalHtmlTable` (`<caption>` + `<th scope="col">`), síntese de padrões com integração direta para `crisisPlan.warningSigns` (`/crise?aba=montar`), cópia/download `.txt` e Timeline em cartões com `Editar` e `Excluir` + barra `Desfazer` (5s).
   - `LibraryView` (`/biblioteca`): micro-cartão *Just-in-Time*, banner vindo do Check-in, filtros por contexto (`Todas (8)`, `Em público`, `Trabalho`, `Em casa`, `Baixa energia`, `Marquei "Ajudou"`), busca normalizada sem acentos, seletor ao vivo dos 3 estilos comunicacionais, ordenação explicável, bloco universal `"E se eu testei e piorou?"`, redirecionamento de estados paralelos limpando filtros bloqueantes e movendo foco para o `<h3>` de destino, avaliação pós-uso e toggle `Salvar no meu Plano de Crise`.
4. **Validação (T2.6):** `npm run typecheck`, `npm run test` (15/15) e `npm run build` aprovados `100%`.

### Handoff para a Próxima Sessão (Épico 3A → Épico 3B)
- **ADR-05 (Fatiamento do Épico 3 para Controle de Contexto e Cota):** O Épico 3 foi dividido em duas sessões independentes (`3A` e `3B`) para evitar crescimento quadrático de histórico em um único chat longo e permitir uso de modelos `Medium` sem perda de precisão.
- **Identidade Visual Oficial Consolidada:** A arte oficial do logotipo (`docs/brand/sinalia-logo-oficial.jpg`) já foi vetorizada 1:1 em `<SinaliaLogo />` (com adaptação automática aos temas `soft`, `calm_dark`, `high_contrast` e `@media print`) e em `public/favicon.svg`, restando apenas os ícones PNG (`180/192/512px`) e `manifest.webmanifest` para a `T4.1`.
- **Próximo passo imediato:** Executar o **Épico 3A** (`feat/epic-3a-preference-cards`, modelo **Neon Medium** ou **Carbon Medium** + subagente `flash`) lendo apenas a Seção 1 de `docs/specs/epic-3-cards-crisis-screens-8-10.md` (Tela 8 `/cartoes`), seguido do **Épico 3B** (`feat/epic-3b-crisis-plan-qr`, modelo **Carbon Medium** ou **Pro**) para as Seções 2 e 3 (Telas 9 `/crise` e 10 `/crise/:token`). Os ajustes levantados na revisão humana em produção ficam agrupados na task `T4.0` do **Épico 4**.

---

## [2026-12-14 17:37] Épico 3A — Domínio de Cartões, 7 Modelos e Tela 8 (`/cartoes` + Modo Balcão)

- **Status:** Concluído (`100%` — T3A.1 a T3A.3)
- **Branch:** `feat/epic-3a-preference-cards` → merge `--no-ff` na `main`
- **Modelo utilizado:** Gemini 4 Neon (Medium) + Subagente `flash` (`preferenceTemplates.ts` + chaves `cards.*` em `pt-BR.json`)

### Entregas Realizadas
1. **Domínio de Cartões, 7 Modelos & Testes Unitários (T3A.1):**
   - `CardMessageBuilder` (`src/domain/services/CardMessageBuilder.ts`): combinação determinística pura de tom (`cordial | direto`), abertura opcional respeitosa de autismo (`"Sou uma pessoa autista e..."`), deduplicação/sanitização de chips `O que ajuda` e `O que evitar / gatilhos`, nota livre opcional e fallback seguro quando vazio.
   - `PREFERENCE_CARD_TEMPLATES` (`src/domain/data/preferenceTemplates.ts`) + 77 chaves literais dos 7 modelos (`alimentacao`, `estetica`, `saude`, `trabalho`, `educacao`, `geral`, `viagem`) e chaves de UI `cards.*` em `src/infrastructure/i18n/pt-BR.json` geradas via subagente `flash`.
   - Suíte Vitest expandida para 7 arquivos / 23 testes (`CardMessageBuilder.test.ts` com 6 cenários + `preferenceTemplates.test.ts` com validação de integridade das chaves i18n).
2. **CRUD na Store Zustand & Tela 8 (`/cartoes`) (T3A.2):**
   - `useAppStore.ts`: ações persistidas `addPreferenceCard`, `updatePreferenceCard`, `deletePreferenceCard`, `restorePreferenceCard`, `duplicatePreferenceCard` e `togglePinPreferenceCard`.
   - `PreferenceCardsView` (`src/presentation/views/PreferenceCardsView.tsx`):
     - **Seção A (`Meus Cartões`):** lista com estado vazio leve e rolagem/foco para os modelos; ações primárias `>= 48px` (`Copiar texto` com anúncio `polite`, `Compartilhar` via `navigator.share` com fallback para clipboard e `Mostrar na tela`); ações secundárias (`Fixar na Home` com `aria-pressed`, `Editar`, `Duplicar`, `Excluir` + barra `Desfazer` de 5s).
     - **Seção B (`Modelos Sugeridos e Criação Livre`):** grade de 8 blocos (7 modelos prontos + `+ Criar meu cartão do zero`).
     - **Seção C (`Construtor em 4 Blocos`):** identificação com validação literal (`aria-invalid`/`aria-describedby`), chips `SelectableChip` + `+ Adicionar item próprio`, switch `role="switch"` `Mencionar autismo no texto?` (Não por padrão) + `radiogroup` de tom (`Cordial` vs. `Direto e curto`), `<textarea>` 100% editável com botão de sincronização via `CardMessageBuilder` e opção `Fixar na tela inicial (Home)`.
     - **Modo Balcão (sem internet):** `FocusTrapModal` em tela cheia com contraste `>= 7:1`, fonte `>= 1.5rem` (`text-2xl sm:text-3xl`), botão `Copiar texto` e fechamento via `Fechar` ou `Esc` devolvendo foco ao acionador.
3. **Validação (T3A.3):** `npm run typecheck`, `npm run test` (23/23) e `npm run build` aprovados `100%`.

### Handoff para a Próxima Sessão (Épico 3B)
- **Próximo passo imediato:** Executar o **Épico 3B** (`feat/epic-3b-crisis-plan-qr`, modelo **Carbon Medium** ou **Pro**) lendo apenas `docs/LOGBOOK.md`, `AppState.ts`, `useAppStore.ts` e as Seções 2 e 3 de `docs/specs/epic-3-cards-crisis-screens-8-10.md` para implementar a Tela 9 (`/crise` — `Crise Agora` + `Montar na Calma` com as 5 Camadas de Contingência) e a Tela 10 (`/crise/demo` e `/crise/:token`).

---

## [2026-12-14 17:55] Épico 3B — Plano de Crise, 5 Camadas de Contingência e Página Pública QR (Telas 9–10)

- **Status:** Concluído (`100%` — T3B.1 a T3B.4)
- **Branch:** `feat/epic-3b-crisis-plan-qr` → merge `--no-ff` na `main`
- **Modelo utilizado:** Gemini 4 Carbon (Medium)

### Entregas Realizadas
1. **Domínio, Exportador Canvas & Store (T3B.1 / T3B.2):**
   - `CrisisPlanService` (`src/domain/services/CrisisPlanService.ts`): resolução segura de cartas do Degrau 1 (fallback `['card-5', 'card-4']`, limite de 3), geração de tokens curtos de 6 caracteres sem ambiguidade visual (`0/O/1/l/I`), validação determinística de token público, sanitização/formatação telefônica (`tel:`, deep-link WhatsApp, exibição formatada e escrita dos dígitos por extenso) e montagem da URL curta pública.
   - `LockScreenCanvasExporter` (`src/infrastructure/canvas/LockScreenCanvasExporter.ts`): exportação HTML5 Canvas PNG vertical `1080×1920` em alto contraste (`#000000` / `#FFD60A` / `#FFFFFF`) respeitando a área do relógio da tela de bloqueio, com aviso de mutismo, 3 ações imediatas, alerta a evitar, telefone de confiança ampliado + por extenso e link curto.
   - `useAppStore.ts`: ações `updateCrisisPlan` (salvamento modular sincronizado com `libraryFeedback[id].savedInCrisis`), `rotateCrisisPublicToken`, `setCrisisTokenActive` e `restoreDemoCrisisToken`.
   - `pt-BR.json` & `index.css`: 100% das chaves `crisis.*`, `public_crisis.*` e `digits.*` externalizadas e regras `@media print` A4 dedicadas (`.sinalia-print-only` / `.sinalia-screen-only`).
2. **Tela 9 (`/crise` — `Crise Agora` + `Montar na Calma` e 5 Camadas de Contingência) (T3B.1 e T3B.2):**
   - **Aba 1 (`Crise Agora`):** ocultação automática da navegação secundária via `AppShell`, contraste AAA `>= 7:1`, alvos `>= 56×56 px`, faixa superior fixa (`Sair do Modo Crise`, `Mostrar Cartão na Tela` e salto direto de foco para Emergência), **Degrau 1** (cartas salvas forçadas para estilo `Direto e curto` + `CalmVisualTimer` silencioso de 3 min com barra contínua sem dígitos piscando e anúncios apenas no início/conclusão), **Degrau 2** (envio WhatsApp 1 toque, compartilhamento nativo e `tel:` com dígitos por extenso) e **Degrau 3** (`SAMU 192`, `Bombeiros 193`, `CVV 188` voz e chat texto com igual destaque, e busca de `UPA/CAPS` com nota clínica sensorial em linha).
   - **Aba 2 (`Montar na Calma`, suportando `?aba=montar`):** salvamento modular nos 4 blocos (sinais de alerta sugeridos dos check-ins + campo livre, seleção de até 3 cartas da Biblioteca Segura, até 2 contatos + mensagem pronta e dados do cartão portátil com aviso LGPD contra CPF/endereço) + **Central das 5 Camadas de Contingência**:
     1. `CrisisPrintSheetA4` (`@media print` + prévia opcional em tela): Cartão Rígido Frente/Verso com telefone por extenso, QR nível `M` e dica de plastificação fosca + Folheto Dobrável de Bolso ("sanfoninha" 100% analógica) com mini quadro `SIM / NÃO / PRECISO SAIR / ÁGUA`.
     2. `LockScreenCanvasExporter`: download PNG `1080×1920`.
     3. Link curto digitável + cópia direta e envio preventivo.
     4. `OfflineCrisisFullscreen`: tela cheia `>= 7:1` com 3 botões interativos (`SIM / NÃO / PRECISO SAIR DAQUI`) ampliando a resposta na tela com `aria-live="assertive"`, integrado também ao atalho `"Mostrar meu cartão de crise"` da Home (`/`).
     5. `QRCodeSVG` (`qrcode.react`) nível `M`, sem logo central, margem branca preservada, `role="img"` + `aria-label` e controle LGPD de revogação/rotação do token em 1 clique.
3. **Tela 10 (`/crise/demo` e `/crise/:token` — `PublicCrisisView`) (T3B.3):**
   - Página pública ultraleve renderizada fora do `AppShell` e 100% isolada (lê exclusivamente `state.crisisPlan`, zero acesso a `checkins`, diário, áudios, cartões ou sessão), com contraste `>= 7:1`, suporte a zoom até 400%, os 7 blocos *Low-Arousal* obrigatórios, discagem rápida + telefone por extenso e estado calmo de token revogado sem vazamento de dados.
4. **Validação (T3B.4):** `npm run typecheck`, `npm run test` (9 arquivos / 31 testes) e `npm run build` aprovados `100%`.

### Handoff para a Próxima Sessão (Épico 4)
- **Próximo passo imediato:** Executar o **Épico 4** (`feat/epic-4-a11y-pwa-polish`) para ajustes consolidados da validação humana em produção (`T4.0`), geração dos ícones PNG `180/192/512px` + `manifest.webmanifest` (`T4.1`), auditoria pente-fino WCAG 2.2 / W3C COGA nas 10 telas (`T4.2`) e ensaio final do caminho feliz do Pitch (`T4.3`).

---

## [2026-12-14 19:22] Épico 4 — Ajustes da Validação Humana, Auditoria WCAG 2.2 / W3C COGA, Identidade PWA & Polimento Final

- **Status:** Concluído (`100%` — T4.0 a T4.3)
- **Branch:** `feat/epic-4-a11y-pwa-polish` → merge `--no-ff` na `main`
- **Modelo utilizado:** Gemini 4 Carbon (Medium) + Subagente `flash` (auditoria WCAG 2.2 / i18n / responsividade nas 10 rotas)

### Entregas Realizadas
1. **Ajustes da Revisão Humana em Telas Intermediárias e Zoom 200% (T4.0):**
   - Ajuste progressivo da Sidebar em `AppShell.tsx` (`md:w-56 lg:w-64 xl:w-72`) liberando largura útil para `<main>` entre `768px` e `1280px`, além de `flex-wrap` no cabeçalho mobile e quebra limpa sem truncamento agressivo nos rótulos da navegação inferior (`Check-in`, `Biblioteca`).
   - Eliminação de estouros de botões e cartões em viewports intermediárias e escala `130%` / zoom `200%`: regra global `fieldset { min-width: 0; }` em `index.css`, recalibração de breakpoints em `PreferenceCardsView` (`xl:grid-cols-2` nos cartões e ações `Copiar texto` / `Compartilhar` / `Mostrar na tela` sem esmagamento), `HomeView` (cartões fixados e CTAs), `CheckinView` (escalas de 5 pontos `sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5`), `HistoryView` + `LongitudinalSvgChart` (`min-w-[280px]`), `LibraryView` (filtros de contexto em grade `3×2`), `SettingsGuideView` (inputs `time` das janelas seguras), `CrisisView` (contatos e Central das 5 Camadas), `SegmentedScale` e `SelectableChip`.
2. **Ícones Oficiais PNG, Manifesto PWA & Cache Offline (T4.1):**
   - Gerados `public/apple-touch-icon.png` (`180×180`), `public/pwa-192x192.png` (`192×192`) e `public/pwa-512x512.png` (`512×512`) com supersampling 64x a partir da geometria vetorial oficial (`public/favicon.svg` / `docs/brand/sinalia-logo-oficial.jpg`), dentro da safe-zone *maskable* W3C.
   - Configurados `public/manifest.webmanifest` (com atalhos diretos para `/crise`, `/checkin` e `/cartoes`), metadados PWA em `index.html`, sincronização dinâmica de `<meta name="theme-color">` conforme o tema sensorial em `useThemeSync.ts` e Service Worker offline (`public/sw.js` + `registerServiceWorker.ts` + plugin Vite `sinaliaOfflineSwPlugin` injetando hash de versão e pré-cache automático dos bundles JS/CSS gerados em `dist/assets/`).
3. **Auditoria WCAG 2.2 / W3C COGA, Foco/Teclado, i18n e `@media print` (T4.2):**
   - Corrigida estabilidade de foco em `FocusTrapModal.tsx` (estabilização de `onClose` via `useRef` para não roubar o foco nem perder a referência do botão acionador ao clicar em `"Copiar texto"` dentro do Modo Balcão, além de `items-start` + `my-auto` contra corte vertical em zoom `200%`).
   - Reforçado `aria-hidden="true"` em símbolos decorativos (`✓`, `✂`) e layout explícito de impressão A4 (`print:grid-cols-2` no cartão frente/verso e `print:grid-cols-4` na sanfoninha de 4 painéis em `CrisisPrintSheetA4.tsx`).
   - Confirmadas as invariantes nas 10 rotas: único `<h1>` visível sem salto de nível (`h1 → h2 → h3`), `SkipLink` + `<main id="conteudo-principal">` em todas as telas, zero `<div/span onClick>`, `100%` das strings externalizadas em `pt-BR.json` e isolamento estrito LGPD em `PublicCrisisView`.
4. **Validação Automatizada & Ensaio do Caminho Feliz da Persona Alex (T4.3):**
   - Adicionada suíte `src/infrastructure/pwa/pwaAndA11yAudit.test.ts` cobrindo manifesto/ícones PWA, Service Worker, cobertura i18n, semântica de teclado/headings, isolamento LGPD e fluxo ponta a ponta da Persona Alex.
   - `npm run typecheck`, `npm run test` (10 arquivos / 35 testes) e `npm run build` aprovados `100%`.

### Status Final de Engenharia do Protótipo
- Todos os Épicos de software (**Fase 0, Épico 1, Épico 2, Épico 3A, Épico 3B e Épico 4**) concluídos e integrados na `main`.
- **Próximo passo (Fase Final):** Consolidação do Pitch Deck e gravação do Vídeo Pitch (até 3 minutos) demonstrando o caminho feliz da Persona Alex na URL pública HTTPS (incluindo leitura do QR Code `/crise/demo`).

---

## [2026-12-14 19:56] Projeto Arquitetural e Governança do Épico 5 — Dossiê Seletivo para Consulta (ADR-06)

- **Status:** Especificação e Governança Concluídas (`100%` — pronto para execução fatiada em `5A` e `5B`)
- **Branch:** `docs/epic-5-consultation-dossier`
- **Modelo utilizado:** Gemini 4 Carbon (High)

### Decisões Arquiteturais e de Produto Registradas (`ADR-06`)
1. **Divulgação Progressiva em `/historico` (Zero Inflação de Rotas W3C COGA):** A seção de exportação de `/historico` preserva o **Resumo Rápido (`.txt` — 8 linhas)** como modo padrão de 1 clique e adiciona a opção **Dossiê Detalhado e Seletivo** com construtor linear em 4 passos (`src/presentation/components/dossier/`), mantendo intactas as 10 rotas do `AppShell` e o schema persistido `sinalia_app_state_v1`.
2. **Privacidade por Padrão (*Opt-In* Granular LGPD) e Transparência Anti-Viés Clínico:** Todas as anotações escritas (`notaTexto`) e gravações de voz (`notaAudioUrl`) iniciam desmarcadas (`false`), exigindo seleção explícita item a item com pré-visualização/pré-escuta. O cabeçalho de todas as saídas declara explicitamente se os dados representam o período integral ou um recorte de dias específicos curado pelo titular.
3. **Pacote `.html` Autossuficiente 100% Offline para Gráficos e Áudios (Zero Servidor / Zero Custo):** Aproveitando que os áudios já residem localmente em Base64 Data URL (`data:audio/...`) e o gráfico é vetorial (SVG), `DossierHtmlExporter` gera um único arquivo `.html` autônomo (com sanitização anti-XSS estrita e validação de MIME `data:audio/`) contendo o gráfico SVG de alto contraste, a pauta da consulta, os episódios escolhidos e players `<audio controls>` reproduzíveis offline em qualquer celular ou computador do profissional — complementado por **Modo Consulta em Tela** (`FocusTrapModal`), **Impressão A4 / Salvar PDF** (`@media print`) e **Download individual de áudio**.
4. **Fatiamento em `Épico 5A` e `Épico 5B` para Otimização `Tokens × Modelo × Contexto`:**
   - **Épico 5A (`feat/epic-5a-dossier-domain-exporters`, `Carbon Medium` + subagente `flash`):** lê apenas as Seções 1–3 de `docs/specs/epic-5-consultation-dossier.md` (zero leitura de Views React) para entregar contratos, `ConsultationDossierBuilder`, `DossierStaticSvgBuilder`, `DossierHtmlExporter`, `DossierFileDownloader`, chaves `dossier.*` em `pt-BR.json` e suíte Vitest.
   - **Épico 5B (`feat/epic-5b-dossier-ui-print`, `Neon Medium` ou `Carbon Medium`):** lê apenas as Seções 4–5 da spec para construir `DossierBuilderPanel`, `DossierScreenModal` e `DossierPrintSheetA4` e integrá-los em `HistoryView.tsx`.

### Artefatos Criados / Atualizados na Branch `docs/epic-5-consultation-dossier`
- `docs/specs/epic-5-consultation-dossier.md`
- `docs/ARCHITECTURE.md`
- `docs/TASKS.md`
- `docs/SESSION_PROMPT.md`
- `docs/LOGBOOK.md`
- `README.md`
- `AGENTS.md`

---

## [2026-12-14 20:15] Épico 5A — Domínio do Dossiê Seletivo para Consulta, SVG Estático, Exportadores Offline e Léxico

- **Status:** Concluído (`100%` — T5A.1 a T5A.3)
- **Branch:** `feat/epic-5a-dossier-domain-exporters` (criada a partir da `main` atualizada com a documentação do Épico 5)
- **Modelo utilizado:** Gemini 4 Carbon (High) + Subagente Flash (`dossier.*` em `pt-BR.json`)

### Entregas Realizadas
1. **Contratos Canônicos & Cobertura Léxica `dossier.*` (T5A.1):**
   - Criado `src/domain/entities/ConsultationDossier.ts` com todos os contratos da Seção 2 (`ConsultationExportMode`, `DossierQuickPreset`, `DossierAudioExportMode`, `ConsultationTopicChipId`, `ConsultationDossierConfig`, `DossierDayGroup`, `DossierCuratedEpisode`, `ConsultationDossierPayload` e fábrica `createDefaultConsultationDossierConfig` com *Opt-In* LGPD vazio por padrão), mantendo `sinalia_app_state_v1` 100% intacto.
   - Adicionadas 128 chaves `dossier.*` em `src/infrastructure/i18n/pt-BR.json` via subagente `flash`, cobrindo modos de exportação, passos 1 a 4, presets rápidos, dias da semana, chips de pauta clínica, controles *Opt-In* LGPD, avisos de transparência/aparelho compartilhado e rótulos do documento exportado.
2. **Serviços Puros de Domínio & Renderizador SVG Vetorial Estático (T5A.2):**
   - Implementado `src/domain/services/ConsultationDossierBuilder.ts` (zero dependência de React/DOM) com filtragem por período ou intervalo fechado `[customStartDate, customEndDate]` (com inversão automática se `start > end`), agrupamento diário (`groupCandidatesByDay`), presets rápidos (`applyQuickPreset` / `applyPresetToConfig`) que jamais preenchem `selectedTextNoteIds` ou `selectedAudioNoteIds`, cálculo de `subsetAnalysis` preservando lacunas neutras entre o primeiro e o último dia do recorte, declaração explícita de transparência (`integral` vs. `selecionado pelo titular`) e geração completa de `detailedPlainText`.
   - Implementado `src/domain/services/DossierStaticSvgBuilder.ts` gerando SVG puro (`viewBox="0 0 680 260"`, alto contraste `#FFFFFF` / `#1B5E5A` / `#B4651E` / `#1C2423`, legenda embutida no rodapé e quebra real de segmentos `M` no `<path>` da linha de energia em dias com `hasRecords === false`, sem queda a zero).
3. **Exportador HTML5 Offline Autossuficiente, Downloader de Áudio & Testes Vitest (T5A.3):**
   - Implementados `src/infrastructure/dossier/DossierHtmlExporter.ts` e `src/infrastructure/dossier/DossierFileDownloader.ts` gerando pacote `.html` único 100% offline (zero CDN/links externos), com escape estrito anti-XSS (`escapeHtml`), validação por lista branca `sanitizeSafeAudioDataUrl` (`data:audio/(webm|ogg|wav|x-wav|mp4|mpeg)`), players `<audio controls preload="metadata">` + link de download individual (`sinalia-audio-YYYY-MM-DD-HHmm.{ext}`), modo `metadata_only`, botão `window.print()` oculto em `@media print` e conversão segura para `Blob` binário.
   - Criadas as suítes `src/domain/services/ConsultationDossierBuilder.test.ts` e `src/infrastructure/dossier/DossierHtmlExporter.test.ts`.
   - Portão de qualidade aprovado `100%`: `npm run typecheck`, `npm run test` (12 arquivos / 43 testes passando) e `npm run build`.

### Handoff para a Próxima Sessão (Épico 5B)
- **Próximo passo imediato:** Executar o **Épico 5B** (`feat/epic-5b-dossier-ui-print`) lendo apenas as Seções 4 e 5 de `docs/specs/epic-5-consultation-dossier.md`, `ConsultationDossier.ts`, `ConsultationDossierBuilder.ts` e `HistoryView.tsx` para integrar `DossierBuilderPanel.tsx`, `DossierScreenModal.tsx` e `DossierPrintSheetA4.tsx` na rota `/historico`.

---

## [2026-12-15 05:28] Épico 5B — Interface Seletiva W3C COGA em `/historico`, Modo Consulta em Tela e Impressão A4/PDF

- **Status:** Concluído (`100%` — T5B.1 a T5B.4)
- **Branch:** `feat/epic-5b-dossier-ui-print` (criada a partir de `feat/epic-5a-dossier-domain-exporters` e publicada no remoto sem merge na `main`, preservando a produção atual até validação local)
- **Modelo utilizado:** Gemini 4 Carbon (Medium)

### Entregas Realizadas
1. **Divulgação Progressiva & Construtor Seletivo em 4 Blocos (`DossierBuilderPanel.tsx` — T5B.1):**
   - Integrado `SegmentedScale<ConsultationExportMode>` na seção de exportação de `HistoryView.tsx`, preservando o **Resumo Rápido (`.txt` — 8 linhas)** como padrão de 1 clique e revelando sob demanda o **Dossiê Detalhado e Seletivo**.
   - Implementados os 4 blocos lineares com hierarquia estrita `<h3>` sob o `<h2>` da seção:
     - **Passo 1:** atalhos rápidos (`Todos do período`, `Dias de maior desgaste`, `Com anotação ou áudio`, `Limpar seleção`), filtro opcional de datas específicas (`<input type="date">` com `min-w-0` e rótulos explícitos), contador vivo calmo (`role="status"`, `aria-live="polite"`) e seleção agrupada por dia (`DossierDayGroup`) com expansão individual por horário quando há 2+ registros no mesmo dia.
     - **Passo 2:** 6 `SelectableChip` de pauta prioritária para consulta + `<textarea>` livre + 4 `SelectableChip` dos blocos estruturais e seletor da série secundária do gráfico.
     - **Passo 3:** curadoria privada *Opt-In* estrita (LGPD) de anotações escritas e gravações de voz iniciando 100% desmarcadas, atalho `"Desmarcar todas as notas e áudios"`, prévia textual, player `<audio controls>` inline para pré-escuta, download individual do áudio e escolha entre player offline embutido no `.html` ou metadado documental.
     - **Passo 4:** aviso preventivo em `session.sharedDevice === true` e grade responsiva (`grid-cols-1 sm:grid-cols-2 md:grid-cols-1 lg:grid-cols-2 gap-3`) sem estouros entre `360px` (zoom `200%`), `768px–1024px` (Sidebar aberta) e desktop para Modo Consulta em Tela, pacote `.html` offline, Impressão A4/PDF e Cópia/Download `.txt`.
2. **Modo Apresentação Presencial (`DossierScreenModal.tsx` — T5B.2):**
   - Visualização de consultório em tela cheia via `FocusTrapModal` (`fullscreen`, fechamento com `Esc` devolvendo foco exato ao botão acionador), destacando no topo a transparência do recorte e o quadro **"Pauta / O que quero conversar hoje"**, seguidos de resumo executivo, gráfico SVG vetorial, tabela diária semântica, padrões/estratégias que ajudaram e episódios curados com áudios reproduzíveis na hora.
3. **Folha de Impressão A4 / Salvar PDF (`DossierPrintSheetA4.tsx` — T5B.3):**
   - Folha dedicada `.sinalia-print-only` (`#FFFFFF` / `#000000`, ocultando `.sinalia-screen-only` em `@media print` quando o modo detalhado está ativo), incorporando o SVG vetorial estático de alto contraste (`DossierStaticSvgBuilder` com quebras reais `M` em lacunas neutras), `break-inside: avoid` nos episódios e selo documental explícito (`[Registro de voz gravado em DD/MM/AAAA às HH:mm — reproduzível na versão HTML digital ou no dispositivo do titular]`) para áudios autorizados, preservando o único `<h1>` da rota `/historico`.
4. **Validação, Léxico & Portão de Qualidade (T5B.4):**
   - Adicionadas 20 chaves complementares `dossier.*` em `src/infrastructure/i18n/pt-BR.json` (100% zero hardcode no JSX e zero `<div/span onClick>`) e criada suíte `src/presentation/components/dossier/DossierComponents.test.tsx`.
   - `npm run typecheck`, `npm run test` (13 arquivos / 45 testes passando, incluindo `pwaAndA11yAudit.test.ts` e `DossierComponents.test.tsx`) e `npm run build` aprovados `100%` sem erros.

### Estado para Revisão Local
- Todo o ciclo do **Épico 5 (`5A` + `5B`)** encontra-se consolidado na branch `feat/epic-5b-dossier-ui-print`, pronto para validação local (`npm run dev` / `npm run preview`) antes da decisão de merge `--no-ff` na `main` (auto-deploy).
