---
description: Regras arquiteturais, de acessibilidade (WCAG 2.2 / W3C COGA), i18n e economia de tokens do projeto Sinalia.
---

# Regras Inegociáveis do Projeto Sinalia

**Sinalia** é uma aplicação Web/PWA *Local-First* de apoio à autopercepção longitudinal, autorregulação segura e comunicação cotidiana para adolescentes e adultos autistas (1 perfil autônomo no protótipo; **não** é dispositivo médico de diagnóstico, prescrição ou monitoramento contínuo de emergências).

## 1. Economia de Contexto e Tokens (Leitura Seletiva)
- **NUNCA** leia todos os arquivos de `docs/specs/` de uma vez. Leia apenas:
  1. `docs/ARCHITECTURE.md` (contratos TypeScript e camadas);
  2. `docs/LOGBOOK.md` (estado atual);
  3. O arquivo específico do Épico ativo em `docs/specs/epic-*.md`.
- Para tarefas volumosas e puramente declarativas/mecânicas (ex.: gerar grandes dicionários JSON ou dados estáticos de seed já descritos na spec), delegue via `invoke_subagent` com `Model: "flash"` para economizar tokens do chat principal.

## 2. Arquitetura Limpa Pragmática (3 Camadas)
- `src/domain/`: Entidades, tipos do estado (`AppState`, `ConsultationDossier`), regras determinísticas puras (`JitaiEngine`, `HistoryAnalyzer`, `ConsultationSummaryBuilder`, `ConsultationDossierBuilder`, `DossierStaticSvgBuilder`, `CardMessageBuilder`, `CrisisPlanService`). **Zero** dependência de React ou DOM.
- `src/infrastructure/`: Persistência (`LocalStorageRepository` sob chave única `sinalia_app_state_v1`), `AudioRecorderAdapter` (`MediaRecorder` + fallback WAV demo), `LockScreenCanvasExporter` (HTML5 Canvas PNG), exportadores offline do Dossiê (`DossierHtmlExporter` com escape anti-XSS + `<audio>` DataURL, `DossierFileDownloader`), Service Worker PWA, dicionário `i18n/pt-BR.json` e resolvedor léxico.
- `src/presentation/`: Store Zustand (`useAppStore`), hook `useText(key)`, primitivos acessíveis reutilizáveis, subcomponentes modulares (`crisis/`, `history/`, `dossier/`), `AppShell` responsivo e as 10 telas (`views/`).

## 3. Textos Externalizados e Customização Lexical (Zero Hardcode)
- **Proibido** fixar strings visíveis diretamente no JSX/TSX.
- Todo texto de interface deve residir em `src/infrastructure/i18n/pt-BR.json` e ser consumido via `useText(key)`, que resolve `lexiconOverrides[key] ?? ptBR[key]`.

## 4. Acessibilidade Estrita (WCAG 2.2 AA/AAA + W3C COGA + eMAG)
1. **Semântica e Landmarks**: `<header>`, `<nav aria-label="...">`, `<main id="conteudo-principal">`, `<section>`, e exatamente **um único `<h1>` por rota** (sem pular níveis `<h2>` → `<h3>`).
2. **Skip Link**: Primeiro elemento focável em todas as rotas (`"Pular para o conteúdo principal"`).
3. **Teclado e Foco**: **Zero** `<div onClick>` ou `<span onClick>` — usar exclusivamente `<button>` e `<a>`. Foco `:focus-visible` nítido (3px). Modais/telas cheias fecham com `Esc` devolvendo foco ao botão acionador.
4. **Zero Sliders e Zero Tooltips Flutuantes**: Escalas numéricas (1–5 ou 0–4) usam `<fieldset>` + `<legend>` + botões segmentados (`≥ 48×48 px`; `≥ 56×56 px` no Modo Crise) com número + rótulo literal. Explicações médicas/técnicas vêm em texto direto em linha, nunca em hover/tooltip.
5. **Independência de Cor e Ícone**: Estado ativo/selecionado combina borda reforçada + ícone `✓` + `aria-pressed` ou `aria-checked`. Ícones decorativos usam `aria-hidden="true"`.
6. **Anúncios Dinâmicos**: Feedbacks calmos (`"Registro salvo"`, `"Mensagem copiada"`) em `role="status"` (`aria-live="polite"`); erros críticos ou botões de fala no cartão offline em `role="alert"` / `aria-live="assertive"`.
7. **Design Antipunitivo e Conforto Sensorial**: Proibido usar *streaks*, medalhas perdidas, contadores vermelhos de pendências ou animações piscantes. Suportar temas `soft` (off-white suave `≥ 4.5:1`), `high_contrast` (`≥ 7:1`) e `calm_dark` (fotofobia), fontes `100% / 115% / 130%` em `rem` (zoom até 200%–400% sem scroll horizontal) e `prefers-reduced-motion`.
8. **Isolamento LGPD na Rota Pública (`/crise/demo` e `/crise/:token`)**: Sem barra de navegação do app; exibe estritamente dados públicos do `crisisPlan` (jamais acessa ou expõe `checkins`, diário, áudios, endereço ou CPF).

## 5. Qualidade e Fechamento de Épico
- Antes de commitar um Épico: executar `npm run typecheck`, `npm run test` (quando houver testes do domínio) e `npm run build` sem erros.
- Atualizar `docs/TASKS.md` e registrar resumo objetivo em `docs/LOGBOOK.md`.
