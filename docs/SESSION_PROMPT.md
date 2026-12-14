# Prompts Padronizados de Sessão e Guia de Ativos — Sinalia

Use estes blocos prontos ao abrir cada novo chat no Antigravity IDE. Como o arquivo [`AGENTS.md`](../AGENTS.md) na raiz já é injetado automaticamente pela IDE, os prompts abaixo são curtos e direcionam o modelo **apenas** para os arquivos daquele Épico, maximizando velocidade e economia de tokens.

---

## 1. Prompt para Abrir o Chat do Épico 1
*(Seletor de modelo recomendado na IDE: **Carbon Medium** ou **Pro**)*

```text
Vamos executar o Épico 1 do projeto Sinalia (T1.1 a T1.5).
Contexto obrigatório (leia apenas estes arquivos para economizar tokens):
1. docs/ARCHITECTURE.md
2. docs/LOGBOOK.md
3. docs/specs/epic-1-shell-and-screens-1-4.md
4. docs/TASKS.md (seção do Épico 1)

Instruções de execução:
- Crie e mude para a branch `feat/epic-1-shell-onboarding`.
- Delegue via `invoke_subagent` com `Model: "flash"` a criação inicial volumosa de `src/infrastructure/i18n/pt-BR.json` (chaves globais + Telas 1 a 4) e `src/domain/data/alexDemoSeed.ts`, se isso economizar tokens do contexto principal.
- Implemente o scaffolding Vite + React + TS + Tailwind + Zustand + React Router + Lucide + qrcode.react + Vitest, arquivos de deploy (`vercel.json` e `public/_redirects`), os 3 temas sensoriais, `<SinaliaLogo />`, `AppShell` acessível (zero menu hambúrguer), rotas placeholder para Telas 5–10 e as Telas 1 a 4 completas (`/entrar`, `/inicio`, `/`, `/ajustes`).
- Valide com `npm run typecheck` e `npm run build` sem erros, atualize `docs/TASKS.md` e `docs/LOGBOOK.md`, faça o commit semântico e o merge `--no-ff` na `main`.
```

---

## 2. Prompt para Abrir o Chat do Épico 2
*(Seletor de modelo recomendado na IDE: **Carbon Medium** ou **Carbon High**)*

```text
Vamos executar o Épico 2 do projeto Sinalia (T2.1 a T2.6 — Núcleo Longitudinal, Motor JITAI e Biblioteca Segura: Telas 5, 6 e 7).
Contexto obrigatório (leia apenas estes arquivos):
1. docs/LOGBOOK.md
2. src/domain/entities/AppState.ts (e contratos existentes em src/)
3. docs/specs/epic-2-ema-and-screens-5-7.md
4. docs/TASKS.md (seção do Épico 2)

Instruções de execução:
- Crie e mude para a branch `feat/epic-2-ema-library`.
- Use subagente `Model: "flash"` para popular os textos literais das 8 cartas × 3 estilos em `pt-BR.json` e `libraryCardsCatalog.ts`.
- Implemente `JitaiEngine`, `HistoryAnalyzer` e `SummaryBuilder` em `src/domain/services/` com testes unitários Vitest, `AudioRecorderAdapter` (com fallback demonstrativo) e as Views completas `/checkin`, `/historico` (gráfico SVG acessível com lacunas neutras + tabela HTML semântica + exportação `.txt` + timeline com Desfazer) e `/biblioteca`.
- Execute `npm run typecheck`, `npm run test` e `npm run build` até passarem 100%, atualize `docs/TASKS.md` e `docs/LOGBOOK.md`, faça commit e merge `--no-ff` na `main`.
```

---

## 3A. Prompt para Abrir o Chat do Épico 3A (Tela 8 — Cartões de Preferências)
*(Seletor de modelo recomendado na IDE: **Neon Medium** ou **Carbon Medium**)*

```text
Vamos executar o Épico 3A do projeto Sinalia (T3A.1 a T3A.3 — Domínio de Cartões, 7 Modelos e Tela 8 `/cartoes` com Modo Balcão).
Contexto obrigatório (leia apenas estes trechos para economizar tokens):
1. docs/LOGBOOK.md (apenas a última entrada)
2. src/domain/entities/AppState.ts e src/presentation/store/useAppStore.ts
3. docs/specs/epic-3-cards-crisis-screens-8-10.md (APENAS a Seção 1 referente à Tela 8 `/cartoes` — pare antes da Seção 2 / Tela 9)
4. docs/TASKS.md (seção do Épico 3A)

Instruções de execução:
- Crie e mude para a branch `feat/epic-3a-preference-cards`.
- Use subagente `Model: "flash"` para popular os textos literais dos 7 modelos de cartões em `src/infrastructure/i18n/pt-BR.json` e `src/domain/data/preferenceTemplates.ts`.
- Implemente `CardMessageBuilder` em `src/domain/services/` (combinação determinística de tom `cordial | direto` + abertura opcional de autismo + chips) com testes unitários Vitest.
- Implemente as ações de CRUD de `preferenceCards` na store Zustand e a `PreferenceCardsView` completa (`/cartoes`: Meus Cartões com Copiar, Compartilhar via `navigator.share`, Fixar na Home, Duplicar, Editar, Excluir + Desfazer 5s; grade dos 7 Modelos + Criar do zero; Construtor em 4 blocos com prévia 100% editável; Modo Balcão em tela cheia `>= 7:1` com `Esc` devolvendo foco).
- Execute `npm run typecheck`, `npm run test` e `npm run build` até passarem 100%, atualize `docs/TASKS.md` e `docs/LOGBOOK.md`, faça commit e merge `--no-ff` na `main`.
```

---

## 3B. Prompt para Abrir o Chat do Épico 3B (Telas 9 e 10 — Crise, 5 Camadas e QR Público)
*(Seletor de modelo recomendado na IDE: **Carbon Medium** ou **Pro**)*

```text
Vamos executar o Épico 3B do projeto Sinalia (T3B.1 a T3B.4 — Plano de Crise, 5 Camadas de Contingência e Página Pública Isolada do QR Code: Telas 9 e 10).
Contexto obrigatório (leia apenas estes trechos para economizar tokens):
1. docs/LOGBOOK.md (apenas a última entrada)
2. src/domain/entities/AppState.ts e src/presentation/store/useAppStore.ts
3. docs/specs/epic-3-cards-crisis-screens-8-10.md (APENAS as Seções 2 e 3 referentes às Telas 9 `/crise` e 10 `/crise/:token`)
4. docs/TASKS.md (seção do Épico 3B)

Instruções de execução:
- Crie e mude para a branch `feat/epic-3b-crisis-plan-qr`.
- Implemente a `CrisisView` (`/crise`, suportando `?aba=montar`):
  - Aba 1 (`Crise Agora`): ocultação de navegação secundária, contraste AAA >= 7:1, alvos >= 56×56 px, barra superior com salto direto para Emergência, Degrau 1 (cartas salvas em estilo curto + `CalmVisualTimer` silencioso de 3 min), Degrau 2 (WhatsApp/Share 1 toque + `tel:`) e Degrau 3 (`SAMU 192`, `Bombeiros 193`, `CVV 188` voz/chat e busca UPA/CAPS com nota sensorial).
  - Aba 2 (`Montar na Calma` + 5 Camadas de Contingência): salvamento modular, `CrisisPrintSheetA4` (`@media print` com Cartão Rígido Frente/Verso + Folheto Dobrável sanfoninha com quadro `SIM / NÃO / PRECISO SAIR / ÁGUA`), `LockScreenCanvasExporter` (Canvas PNG `1080×1920`), `OfflineCrisisFullscreen` (com 3 botões `SIM / NÃO / PRECISO SAIR DAQUI` em `aria-live="assertive"` integrado também ao atalho da Home `/`), `qrcode.react` nível `M` e revogação de token em 1 clique.
- Implemente a `PublicCrisisView` (`/crise/demo` e `/crise/:token`) 100% isolada (LGPD: zero menu, zero acesso a check-ins/diário, blocos Low-Arousal, discagem rápida + telefone por extenso e estado calmo de token revogado).
- Execute `npm run typecheck`, `npm run test` e `npm run build` até passarem 100%, atualize `docs/TASKS.md` e `docs/LOGBOOK.md`, faça commit e merge `--no-ff` na `main`.
```

---

## 4. Prompt para Abrir o Chat do Épico 4 (Ajustes da Revisão Humana, Auditoria A11y & PWA)
*(Seletor de modelo recomendado na IDE: **Neon Medium** ou **Carbon Low/Medium**)*

```text
Vamos executar o Épico 4 do projeto Sinalia (T4.0 a T4.3 — Ajustes da Validação Humana, Auditoria WCAG 2.2 / W3C COGA, Logotipo/PWA e Polimento Final).
Leia `docs/LOGBOOK.md` (última entrada) e `docs/TASKS.md` (Épico 4), crie a branch `feat/epic-4-a11y-pwa-polish` e execute:
1. Ajustes prioritários levantados na revisão humana em produção:
   - [COLE AQUI OS PONTOS ANOTADOS NA SUA VALIDAÇÃO DOS ÉPICOS 1 A 3]
2. Gere os ícones PNG de PWA (`180/192/512px`) a partir do logotipo oficial já vetorizado em `<SinaliaLogo />` / `public/favicon.svg` (`docs/brand/sinalia-logo-oficial.jpg`) e configure `public/manifest.webmanifest` + suporte offline.
3. Audite as 10 rotas contra as regras inegociáveis do `AGENTS.md` (único h1 sem pular níveis, foco/Esc, zero texto hardcoded fora de `pt-BR.json`, responsividade mobile 360px com zoom 200% e `@media print`).
4. Rode `npm run typecheck`, `npm run test` e `npm run build`, atualize `docs/TASKS.md` e `docs/LOGBOOK.md`, faça commit e merge `--no-ff` na `main`.
```

---

## 5. Prompt Pronto para Gerar o Logotipo no Gemini Web / Nano Banana
*(Gere fora da IDE para custo zero de tokens de código; depois basta arrastar o PNG escolhido no chat!)*

```text
Create a minimalist, flat vector-style app icon symbol (isotype only, strictly NO text or letters inside the image) for an accessibility and self-regulation app named "Sinalia" designed for autistic adults.
Visual concept: calm concentric signal waves gently surrounding a warm steady center dot, symbolizing inner bodily awareness and serene safety. Avoid puzzle pieces completely.
Style & technical specs: 1:1 square aspect ratio, centered with 15% clean margin on a solid pure white (#FFFFFF) background, clean geometric shapes with thick smooth lines, maximum 2 flat solid colors: deep calm teal/sage (#1B5E5A) and soft warm amber (#D98A3C). Sober, modern, dignified adult design, no 3D gradients, no shadows.
```
