# Backlog de Execução, Governança de Tokens e Lean Gitflow — Sinalia

> **Janela de Execução:** 12:00 às 23:59 (14/12/2026)  
> **Meta:** Protótipo Web/PWA 100% navegável, acessível (WCAG 2.2 AA/AAA + W3C COGA), testado e publicado gratuitamente em HTTPS + Pitch Deck + Vídeo Pitch (até 3 min).

---

## 1. Matriz de Governança de Modelos, Raciocínio e Economia de Tokens

Para preservar sua franquia de tokens de modelos pesados (_Carbon High_ / _Pro High_) sem perder qualidade de engenharia, adotamos **Roteamento Híbrido Controlado**:

1. **Seleção Manual do Modelo Principal ao abrir cada Chat de Épico** (evita o custo oculto de orquestradores multiagentes amplos que multiplicam o _system prompt_ base por vários agentes simultâneos).
2. **Delegação Interna Seletiva para `Model: "flash"` via `invoke_subagent`**: dentro de cada Épico, o agente principal delega a geração de massas estáticas de texto/JSON (dicionário `pt-BR.json`, catálogo das 8 cartas, 7 templates de cartões) para um subagente `flash`, poupando a janela de contexto e os tokens de saída do modelo principal.
3. **Teto Estrito de Leitura (`Context Ceiling`)**: cada sessão lê **apenas** a spec modular do seu próprio Épico em `docs/specs/`.

| Fase / Sessão                                                                                   | Modelo Recomendado (Seletor da IDE)                         | Uso Interno de Subagente (`flash`)                                                                    | Teto de Leitura (`docs/`)                                                           | Branch Git (`Lean Gitflow`)              | Horário Alvo             |
| :---------------------------------------------------------------------------------------------- | :---------------------------------------------------------- | :---------------------------------------------------------------------------------------------------- | :---------------------------------------------------------------------------------- | :--------------------------------------- | :----------------------- |
| **Fase 0 — Fundação e Arquitetura**                                                             | **Carbon (High)** _(concluída)_                             | Não necessário                                                                                        | PDFs originais (única leitura)                                                      | `main` (baseline inicial)                | 12:15 – 13:00            |
| **Épico 1 — Setup, Design System, Store, Shell e Telas 1–4 + 1º Deploy**                        | **Carbon (Medium / Low)** ou **Pro**                        | **Sim (`flash`):** gerar `pt-BR.json` base + `alexDemoSeed.ts`                                        | `ARCHITECTURE.md` + `specs/epic-1-shell-and-screens-1-4.md`                         | `feat/epic-1-shell-onboarding` → `main`  | 13:00 – 15:00            |
| **Épico 2 — Motores Determinísticos (`domain`) + Telas 5, 6 e 7**                               | **Carbon (Medium / High)** _(lógica JITAI + SVG acessível)_ | **Sim (`flash`):** popular textos das 8 cartas × 3 estilos no `pt-BR.json` e `libraryCardsCatalog.ts` | `ARCHITECTURE.md` + `specs/epic-2-ema-and-screens-5-7.md`                           | `feat/epic-2-ema-library` → `main`       | 15:00 – 17:15            |
| **Épico 3A — Domínio de Cartões, 7 Modelos e Tela 8 (`/cartoes` + Modo Balcão)**                | **Neon (Medium)** ou **Carbon (Medium)**                    | **Sim (`flash`):** popular os 7 templates no `pt-BR.json` e `preferenceTemplates.ts`                  | `LOGBOOK.md` + `AppState.ts` + `specs/epic-3...` (apenas Seção 1 / Tela 8)          | `feat/epic-3a-preference-cards` → `main` | 17:15 – 18:15            |
| **Épico 3B — Crise, 5 Camadas (A4 Print, Canvas PNG, Offline, QR) e Rota Pública (Telas 9–10)** | **Carbon (Medium)** ou **Pro**                              | Não necessário                                                                                        | `LOGBOOK.md` + `AppState.ts` + `specs/epic-3...` (apenas Seções 2 e 3 / Telas 9–10) | `feat/epic-3b-crisis-plan-qr` → `main`   | 18:15 – 19:30            |
| **Épico 4 — Ajustes da Revisão Humana, Auditoria WCAG 2.2/COGA, Logotipo e PWA**                | **Neon (Medium)** ou **Carbon (Low / Medium)**              | **Sim (`flash`):** varredura de checklist a11y e chaves i18n faltantes                                | `AGENTS.md` + `LOGBOOK.md` + código alvo em `src/`                                  | `feat/epic-4-a11y-pwa-polish` → `main`   | 19:30 – 20:45            |
| **Épico 5A — Domínio do Dossiê de Consulta, SVG Estático, Exportador HTML/Áudio & i18n**        | **Carbon (Medium)** ou **Pro** _(lógica pura + anti-XSS)_   | **Sim (`flash`):** popular namespace `dossier.*` em `pt-BR.json`                                      | `LOGBOOK.md` (última) + `HistoryAnalyzer`/`SummaryBuilder` + `specs/epic-5...` (Seções 1–3) | `feat/epic-5a-dossier-domain-exporters` → `main` | Pós-MVP / Evolutivo      |
| **Épico 5B — Construtor Seletivo W3C COGA em `/historico`, Modo Consulta Tela & Print A4**      | **Neon (Medium)** ou **Carbon (Medium)**                    | Não necessário (`pt-BR.json` já populado no 5A)                                                       | `LOGBOOK.md` (última) + `ConsultationDossier.ts` + `HistoryView.tsx` + `specs/epic-5...` (Seções 4–5) | `feat/epic-5b-dossier-ui-print` → `main` | Pós-MVP / Evolutivo      |
| **Fase Final — Roteiro de Vídeo (3 min) & Estrutura do Pitch Deck**                             | **Carbon (High / Medium)**                                  | Não necessário                                                                                        | `README.md` + `LOGBOOK.md`                                                          | `docs/pitch-assets` (opcional)           | Paralelo / 20:45 – 23:30 |

---

## 2. Regras do Lean Gitflow e Deploy Contínuo

- **`main`**: branch de produção, sempre com `npm run build` limpo. Conectada à **Vercel** (auto-deploy a cada `git push origin main`).
- **Fluxo por Épico:**
  1. `git checkout -b feat/epic-X-...`
  2. Implementação das tasks do Épico.
  3. Portão automatizado obrigatório executado pelo agente: `npm run typecheck`, `npm run test` e `npm run build`.
  4. Atualização de `docs/TASKS.md` e `docs/LOGBOOK.md`.
  5. Commit semântico (`feat(epic-X): ...`) → `git checkout main` → `git merge --no-ff feat/epic-X-...` → `git push origin main` (atualiza URL pública da Vercel automaticamente).

---

## 3. Detalhamento das Tasks por Épico

### [x] Fase 0 — Fundação, Arquitetura e Governança

- [x] Configurar `.gitignore` (ignorando `*.pdf` localmente, `node_modules/`, `dist/`, `.vercel/`).
- [x] Criar `AGENTS.md` na raiz com regras automáticas de workspace (WCAG 2.2, W3C COGA, `useText`, 3 camadas e economia de tokens).
- [x] Elaborar `README.md` consolidando visão executiva, base científica/normativa, stack e roadmap.
- [x] Elaborar `docs/ARCHITECTURE.md` com Arquitetura Limpa em 3 camadas, Design Patterns, contratos TypeScript (`sinalia_app_state_v1`), temas sensoriais e diretrizes do logotipo.
- [x] Modularizar especificações das 10 telas em `docs/specs/epic-1...`, `epic-2...` e `epic-3...`.
- [x] Estruturar `docs/TASKS.md`, `docs/SESSION_PROMPT.md` e `docs/LOGBOOK.md` e versionar no Git.

---

### [x] Épico 1 — Fundação de Código, Shell Acessível, Persona Alex, Telas 1–4 e 1º Deploy

**Modelo sugerido:** `Carbon (Medium)` ou `Pro` + subagente `flash` para JSON/Seed  
**Branch:** `feat/epic-1-shell-onboarding`

- [x] **T1.1 — Scaffolding & Deploy Config:** Inicializar projeto Vite + React + TypeScript + Tailwind CSS + `zustand` + `react-router-dom` + `lucide-react` + `qrcode.react` + `vitest`. Criar `vercel.json` e `public/_redirects`.
- [x] **T1.2 — Domínio Base & Persistência:** Implementar `src/domain/entities/AppState.ts`, `IStateRepository` + `LocalStorageRepository` (`sinalia_app_state_v1`), `LexiconResolver` (`useText`) e seed completo da Persona Demonstrativa **Alex** (`alexDemoSeed.ts`) + estrutura base de `pt-BR.json`.
- [x] **T1.3 — Temas Sensoriais, Marca & Primitivos A11y:** Configurar variáveis CSS dos 3 temas (`soft`, `high_contrast`, `calm_dark`), escala `rem` (`100% / 115% / 130%`), `reducedMotion`, `<SinaliaLogo />` (SVG vetorial + `public/favicon.svg`), `SkipLink`, `LiveAnnouncer`, `FocusTrapModal`, `SegmentedScale` (zero slider), `SelectableChip` (borda + `✓` + `aria-checked`) e `AppShell` responsivo (Bottom Nav `<768px` / Sidebar `>=768px`, zero menu hambúrguer) + rotas placeholder para Telas 5–10.
- [x] **T1.4 — Telas 1 a 4:** Implementar integralmente `AuthView` (`/entrar`), `OnboardingView` (`/inicio`), `HomeView` (`/`) e `SettingsGuideView` (`/ajustes` com Guia Multimodal `#guia`, exportação JSON, restauração da Persona Alex e modal seguro de limpeza).
- [x] **T1.5 — Portão de Qualidade & 1º Deploy:** Validar `typecheck` + `build`, commitar, fazer merge na `main` e conectar repositório na **Vercel** para já obter a URL HTTPS pública oficial.

---

### [x] Épico 2 — Núcleo Longitudinal, Motor Determinístico JITAI e Biblioteca Segura (Telas 5–7)

**Modelo sugerido:** `Carbon (Medium / High)` + subagente `flash` para catálogo textual das 8 cartas  
**Branch:** `feat/epic-2-ema-library`

- [x] **T2.1 — Motores de Domínio & Testes Unitários (Vitest):** Implementar `JitaiEngine` (Specification/Strategy para as 6 classes + travas de segurança e explicabilidade), `HistoryAnalyzer` (coocorrências, sinais frequentes, sequência de desgaste acumulado sem falsos positivos) e `SummaryBuilder` (resumo `.txt` exato para consulta), com suíte de testes Vitest.
- [x] **T2.2 — Catálogo das 8 Cartas & Áudio Adapter:** Popular `libraryCardsCatalog.ts` + chaves `biblioteca.*` nos 3 estilos comunicacionais e implementar `AudioRecorderAdapter` (`MediaRecorder` até 60s + fallback demonstrativo seguro).
- [x] **T2.3 — Tela 5 (`/checkin`):** Implementar os 3 modos unificados (`Relâmpago 10s`, `Corpo & Ambiente`, `Energia & Esforço Social`), opção de 1ª classe para alexitimia (`Não consigo identificar agora`), diário texto/voz, selo de precisão, edição retroativa (`?edit=<id>`) e painel pós-registro JITAI com botão de silêncio sem culpa.
- [x] **T2.4 — Tela 6 (`/historico`):** Implementar micro-cartão JiT, filtros (`7d / 14d / Todos`), alternância 1 toque entre `LongitudinalSvgChart` (lacunas neutras em dias vazios, linha + barras tracejadas) e `LongitudinalHtmlTable` semântica, síntese descritiva, faixa fixa de ressalva, cópia/download `.txt` e Timeline com `Editar` e `Excluir` + `Desfazer (5s)`.
- [x] **T2.5 — Tela 7 (`/biblioteca`):** Implementar micro-cartão JiT, banner de filtro vindo do Check-in, chips de contexto, busca, troca instantânea dos 3 estilos comunicacionais, redirecionamento de estados paralelos com transferência de foco para o `<h3>` de destino, bloco fixo `"E se eu testei e piorou?"` e avaliação pós-uso + salvar no Plano de Crise.
- [x] **T2.6 — Portão de Qualidade + 1º Checkpoint Humano:** Validar `typecheck` + `test` + `build`, merge na `main` e revisão visual rápida (10 min).

---

### [x] Épico 3A — Domínio de Cartões, 7 Modelos e Tela 8 (`/cartoes` + Modo Balcão)

**Modelo sugerido:** `Neon (Medium)` ou `Carbon (Medium)` + subagente `flash` para os 7 templates  
**Branch:** `feat/epic-3a-preference-cards`

- [x] **T3A.1 — Domínio de Cartões & Templates:** Implementar `CardMessageBuilder` (combinação determinística de tom `cordial | direto` + abertura opcional de autismo + chips) com testes unitários Vitest e popular os 7 modelos sugeridos (`preferenceTemplates.ts` + `pt-BR.json`) via subagente `flash`.
- [x] **T3A.2 — Tela 8 (`/cartoes`):** Implementar `Meus Cartões` (Copiar, Compartilhar via `navigator.share`, Fixar na Home, Duplicar, Editar, Excluir + Desfazer 5s), grade dos 7 Modelos + Criar do zero, Construtor em 4 blocos com prévia 100% editável e **Modo Balcão** tela cheia (`>= 7:1`, `Esc` devolvendo foco).
- [x] **T3A.3 — Portão de Qualidade 3A:** Validar `typecheck` + `test` + `build` e merge `--no-ff` na `main`.

---

### [x] Épico 3B — Plano de Crise, 5 Camadas de Contingência e QR Público (Telas 9–10)

**Modelo sugerido:** `Carbon (Medium)` ou `Pro`  
**Branch:** `feat/epic-3b-crisis-plan-qr`

- [x] **T3B.1 — Tela 9 Aba 1 (`/crise` — `Crise Agora`):** Ocultação de navegação secundária, contraste AAA `>= 7:1`, alvos `>= 56×56 px`, barra superior fixa com salto direto para Emergência, Degrau 1 (cartões favoritos em estilo curto + `CalmVisualTimer` silencioso de 3 min), Degrau 2 (WhatsApp/Share 1 toque + `tel:`) e Degrau 3 (`SAMU 192`, `Bombeiros 193`, `CVV 188` voz e chat texto, busca UPA/CAPS com nota sensorial).
- [x] **T3B.2 — Tela 9 Aba 2 (`Montar na Calma` + 5 Camadas de Contingência):** Configuração modular com salvamento parcial, sugestão automática de sinais de alerta (`?aba=montar`), `CrisisPrintSheetA4` (`@media print` com Cartão Rígido Frente/Verso + Folheto Dobrável "sanfoninha" com quadro `SIM / NÃO / PRECISO SAIR / ÁGUA`), `LockScreenCanvasExporter` (Canvas PNG `1080×1920`), `OfflineCrisisFullscreen` (com 3 botões interativos `SIM / NÃO / PRECISO SAIR DAQUI` em `aria-live="assertive"` integrado também ao atalho da Home `/`), QR Code `qrcode.react` baixa densidade (nível `M`) e revogação de token em 1 clique.
- [x] **T3B.3 — Tela 10 (`/crise/demo` e `/crise/:token`):** Implementar página pública ultraleve e 100% isolada (LGPD: zero menu, zero acesso a histórico/diário), blocos _Low-Arousal_, discagem rápida + telefone por extenso e estado calmo de token revogado.
- [x] **T3B.4 — Portão de Qualidade 3B:** Validar `typecheck` + `test` + `build` e merge `--no-ff` na `main` (auto-deploy Vercel para teste real do QR Code).

---

### [x] Épico 4 — Ajustes da Revisão Humana, Auditoria WCAG 2.2 / W3C COGA, Identidade Oficial & PWA

**Modelo sugerido:** `Neon (Medium)` ou `Carbon (Low / Medium)`  
**Branch:** `feat/epic-4-a11y-pwa-polish`

- [x] **T4.0 — Ajustes Consolidados da Validação Humana (Épicos 1–3):** Aplicar correções visuais, de fluxo e de usabilidade levantadas nos testes em produção.
- [x] **T4.1 — Ícones PWA & Manifesto Offline:** Gerar os ícones PNG `180/192/512px` a partir do vetor oficial já integrado (`<SinaliaLogo />` / `public/favicon.svg` / `docs/brand/sinalia-logo-oficial.jpg`) e configurar `manifest.webmanifest` / cache offline básico.
- [x] **T4.2 — Auditoria Pente-Fino de Acessibilidade e Textos:** Conferir hierarquia de `<h1>`–`<h3>` nas 10 rotas, navegação integral por `Tab`/`Shift+Tab`/`Esc`, zero strings hardcoded fora de `pt-BR.json`, zoom `200%` sem scroll horizontal em viewport `360px` e layout de impressão `@media print`.
- [x] **T4.3 — Ensaio do "Caminho Feliz" do Pitch + Deploy Final:** Validar o fluxo completo da Persona Alex na URL pública HTTPS (incluindo leitura do QR Code por câmera de celular real).

---

### [x] Épico 5A — Domínio do Dossiê Seletivo para Consulta, Exportadores Offline e Léxico (`5A`)

**Modelo sugerido:** `Carbon (Medium)` ou `Pro` + subagente `flash` para chaves `dossier.*` em `pt-BR.json`  
**Teto de leitura:** Apenas `LOGBOOK.md` (última entrada), `HistoryAnalyzer.ts`, `SummaryBuilder.ts` e **Seções 1 a 3** de `docs/specs/epic-5-consultation-dossier.md` (zero leitura de Views React)  
**Branch:** `feat/epic-5a-dossier-domain-exporters`

- [x] **T5A.1 — Contratos Canônicos & Chaves i18n (`dossier.*`):** Criar `src/domain/entities/ConsultationDossier.ts` (100% retrocompatível com `sinalia_app_state_v1`) e delegar via subagente `flash` a inserção do namespace `dossier.*` em `src/infrastructure/i18n/pt-BR.json`.
- [x] **T5A.2 — Builders Determinísticos de Domínio & SVG Estático:** Implementar `ConsultationDossierBuilder` (recorte por período/datas específicas, agrupamento diário, presets rápidos sem violar *Opt-In* LGPD de notas/áudios, transparência de escopo `integral` vs. `selecionado pelo titular` e relatório `.txt` detalhado) + `DossierStaticSvgBuilder` (SVG puro com alto contraste e lacunas neutras).
- [x] **T5A.3 — Exportador HTML Autossuficiente (SVG + Áudios Offline) & Testes Vitest:** Implementar `DossierHtmlExporter` (pacote `.html` único offline com escape anti-XSS, validação estrita de `data:audio/...` e players `<audio controls>` embutidos) e `DossierFileDownloader` (`.html`, `.txt` e áudio individual `.webm`/`.wav`), com suíte Vitest cobrindo *Opt-In* LGPD, recorte parcial, lacunas neutras e bloqueio XSS + merge `--no-ff` na `main`.

---

### [x] Épico 5B — Interface Seletiva W3C COGA em `/historico`, Modo Consulta em Tela e Impressão A4 (`5B`)

**Modelo sugerido:** `Neon (Medium)` ou `Carbon (Medium)` (toda a lógica de domínio e chaves `pt-BR.json` já prontas no `5A`)  
**Teto de leitura:** Apenas `LOGBOOK.md` (última entrada), `ConsultationDossier.ts`, `ConsultationDossierBuilder.ts`, `HistoryView.tsx` e **Seções 4 e 5** de `docs/specs/epic-5-consultation-dossier.md`  
**Branch:** `feat/epic-5b-dossier-ui-print` (a partir de `feat/epic-5a-dossier-domain-exporters`, aguardando validação local antes de merge na `main`)

- [x] **T5B.1 — Divulgação Progressiva & Construtor Seletivo em 4 Blocos (`DossierBuilderPanel.tsx`):** Integrar seletor `Resumo Rápido (.txt — 8 linhas)` vs. `Dossiê Detalhado e Seletivo` em `HistoryView.tsx` e construir os 4 passos acessíveis (seleção de dias/horários específicos com contador `role="status"`, chips de pauta para consulta, curadoria *Opt-In* individual de anotações escritas e áudios com pré-escuta `<audio controls>` e aviso de aparelho compartilhado).
- [x] **T5B.2 — Modo Apresentação Presencial (`DossierScreenModal.tsx`):** Implementar visualização de consultório em tela cheia via `FocusTrapModal` (`Esc` devolvendo foco ao botão acionador) com pauta no topo, gráfico SVG, episódios curados e reprodução imediata dos áudios autorizados.
- [x] **T5B.3 — Folha de Impressão A4 / Salvar PDF (`DossierPrintSheetA4.tsx`):** Implementar layout `@media print` dedicado (`.sinalia-print-only`) em preto sobre branco com SVG vetorial estático, `break-inside: avoid` nos episódios e selos documentais para os registros de voz anexados.
- [x] **T5B.4 — Portão de Qualidade & Auditoria WCAG/Responsiva:** Validar ausência de estouros entre `360px` (zoom `200%`), `768px–1024px` (Sidebar aberta) e desktop, rodar `npm run typecheck`, `npm run test` e `npm run build` sem erros, atualizar `TASKS.md` e `LOGBOOK.md`, commitar e fazer push em `feat/epic-5b-dossier-ui-print` (sem merge automático na `main` até revisão local).
