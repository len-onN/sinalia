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

## 3. Prompt para Abrir o Chat do Épico 3
*(Seletor de modelo recomendado na IDE: **Carbon Medium** ou **Pro**)*

```text
Vamos executar o Épico 3 do projeto Sinalia (T3.1 a T3.6 — Cartões de Preferências, Plano de Crise, 5 Camadas de Contingência e Página Pública do QR Code: Telas 8, 9 e 10).
Contexto obrigatório (leia apenas estes arquivos):
1. docs/LOGBOOK.md
2. src/domain/entities/AppState.ts
3. docs/specs/epic-3-cards-crisis-screens-8-10.md
4. docs/TASKS.md (seção do Épico 3)

Instruções de execução:
- Crie e mude para a branch `feat/epic-3-cards-crisis`.
- Use subagente `Model: "flash"` para popular os textos dos 7 modelos de cartões em `pt-BR.json` e `preferenceTemplates.ts`.
- Implemente `CardMessageBuilder` (com testes Vitest), `PreferenceCardsView` (`/cartoes` + Construtor + Modo Balcão), `CrisisView` (`/crise` com aba `Crise Agora` AAA >= 7:1 / 56px + temporizador visual silencioso + aba `Montar na Calma` + folha A4 `@media print` frente/verso e folheto sanfoninha + gerador Canvas PNG de tela de bloqueio + cartão offline com botões SIM/NÃO/PRECISO SAIR em `aria-live="assertive"` + `qrcode.react` nível M + revogação de token) e `PublicCrisisView` (`/crise/demo` e `/crise/:token` 100% isolada e sem menu).
- Conecte também o atalho "Mostrar meu cartão de crise" da Home (`/`) ao componente final de Cartão Digital Offline.
- Execute `npm run typecheck`, `npm run test` e `npm run build` até passarem 100%, atualize `docs/TASKS.md` e `docs/LOGBOOK.md`, faça commit e merge `--no-ff` na `main`.
```

---

## 4. Prompt para Abrir o Chat do Épico 4 (Auditoria Final & PWA)
*(Seletor de modelo recomendado na IDE: **Flash** ou **Carbon Low/Medium**)*

```text
Vamos executar o Épico 4 do projeto Sinalia (T4.1 a T4.3 — Auditoria WCAG 2.2 / W3C COGA, Integração de Logotipo/PWA e Polimento Final).
Leia `docs/LOGBOOK.md` e `docs/TASKS.md` (Épico 4), crie a branch `feat/epic-4-a11y-pwa-polish` e:
1. Integre o logotipo final (se houver arquivo enviado na conversa) e configure o manifesto PWA/offline em `public/`.
2. Audite todas as 10 rotas contra os 9 requisitos inegociáveis do `AGENTS.md` (único h1, foco/Esc, zero texto hardcoded fora de `pt-BR.json`, responsividade mobile 360px com zoom 200% e `@media print`).
3. Rode `npm run typecheck`, `npm run test` e `npm run build`, atualize `docs/TASKS.md` e `docs/LOGBOOK.md`, faça commit e merge `--no-ff` na `main`.
```

---

## 5. Prompt Pronto para Gerar o Logotipo no Gemini Web / Nano Banana
*(Gere fora da IDE para custo zero de tokens de código; depois basta arrastar o PNG escolhido no chat!)*

```text
Create a minimalist, flat vector-style app icon symbol (isotype only, strictly NO text or letters inside the image) for an accessibility and self-regulation app named "Sinalia" designed for autistic adults.
Visual concept: calm concentric signal waves gently surrounding a warm steady center dot, symbolizing inner bodily awareness and serene safety. Avoid puzzle pieces completely.
Style & technical specs: 1:1 square aspect ratio, centered with 15% clean margin on a solid pure white (#FFFFFF) background, clean geometric shapes with thick smooth lines, maximum 2 flat solid colors: deep calm teal/sage (#1B5E5A) and soft warm amber (#D98A3C). Sober, modern, dignified adult design, no 3D gradients, no shadows.
```
