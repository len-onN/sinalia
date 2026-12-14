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
