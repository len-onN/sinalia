# Especificação Modular — Épico 5: Dossiê Seletivo para Consulta (*Consultation Dossier*)

> **Guia de Leitura Seletiva (`Context Ceiling` — `AGENTS.md` Regra 1):**
> - **Sessão do Épico 5A (Domínio, Exportadores Offline e Chaves i18n):** leia **APENAS as Seções 1, 2 e 3** deste arquivo (pare na linha divisória da Seção 4).
> - **Sessão do Épico 5B (Interface W3C COGA em `/historico`, Modo Consulta em Tela e Impressão A4/PDF):** leia **APENAS as Seções 4 e 5** deste arquivo (os contratos das Seções 2–3 já estarão implementados em `src/domain/` e `src/infrastructure/dossier/`).

---

## Seção 1 — Motivação Clínica, Usabilidade Neuroafirmativa e Privacidade (LGPD)

### 1.1 Problema Real Atacado
Durante consultas clínicas curtas (psiquiatria, psicologia, terapia ocupacional, neurologia ou clínica geral), adolescentes e adultos autistas frequentemente enfrentam três barreiras simultâneas:
1. **Sobrecarga executiva e bloqueio verbal sob pressão de tempo:** responder perguntas abertas (*"Como você passou nas últimas duas semanas?"*) exige recuperar e sintetizar memórias episódicas em tempo real.
2. **Limitação das médias puras em episódios assimétricos:** o Resumo Rápido de 8 linhas (`.txt`) é excelente para triagem rápida, mas médias semanais podem mascarar um dia específico de exaustão severa (*masking* `4/4` ou desligamento) documentado por uma anotação escrita ou nota de voz gravada no calor do momento.
3. **Barreira do "tudo ou nada" na privacidade do diário:** o usuário pode ter registrado 12 check-ins com 5 notas pessoais, mas desejar compartilhar com o profissional **apenas 3 dias específicos**, **1 anotação escrita** e **1 gravação de áudio**, mantendo o restante estritamente privado.

### 1.2 Três Invariantes Éticas, Clínicas e de Privacidade (Inegociáveis)
1. **Privacidade por Padrão e Opt-In Granular (LGPD Art. 6º, III — Minimização):**
   - Enquanto as métricas estruturadas dos registros selecionados (energia, carga sensorial, sinais corporais, contextos, esforço social e estratégias marcadas como `"Ajudou"`) entram na síntese do recorte, **100% das anotações em texto livre (`notaTexto`) e 100% das gravações de áudio (`notaAudioUrl`) iniciam DESMARCADAS (`false`) por padrão**.
   - O titular marca individualmente cada nota escrita e cada áudio que autoriza incluir no Dossiê, com pré-visualização integral do texto e player de pré-escuta antes da exportação.
2. **Transparência Explícita de Recorte (Prevenção de Viés Clínico):**
   - Todo artefato gerado pelo Dossiê deve declarar no cabeçalho se representa:
     - **Janela integral:** `"Recorte integral do período: todos os {selected} registros entre {start} e {end} ({emptyDays} dia(s) sem registro — pausa normal)"`; ou
     - **Seleção curada pelo titular:** `"Recorte selecionado pelo titular: {selected} de {totalInWindow} registros entre {start} e {end} (dias/episódios específicos escolhidos para esta consulta)"`.
   - Dias sem check-in (ou fora da seleção dentro do intervalo exibido no gráfico) permanecem como **lacunas neutras (`null`)**, jamais caindo para zero.
3. **Fronteira Regulatória e Alerta em Aparelho Compartilhado:**
   - Todos os formatos exportados mantêm em destaque fixo a nota: *"Relato pessoal estruturado pelo titular para apoio à comunicação em consulta. Não constitui laudo, prontuário médico ou avaliação diagnóstica."*
   - Quando `session.sharedDevice === true`, exibir alerta visível junto aos botões de download (`.html`, `.txt` e áudio individual) orientando a remoção do arquivo da pasta `Downloads` após o envio.

---

## Seção 2 — Contratos TypeScript Canônicos (`src/domain/entities/ConsultationDossier.ts`)

> **Retrocompatibilidade Total:** A configuração do Dossiê **não** altera nem quebra o contrato persistido `sinalia_app_state_v1` (`AppState.ts`). Trata-se de uma entidade de curadoria e exportação derivada em memória a partir de `checkins` e `libraryFeedback`.

```typescript
import type { CheckinRecord, LibraryFeedbackItem } from './AppState';
import type { HistoryAnalysisResult, HistoryPeriod } from '../services/HistoryAnalyzer';

export type ConsultationExportMode = 'quick_txt' | 'detailed_dossier';

export type DossierQuickPreset =
  | 'all_in_window'
  | 'high_demand_days'
  | 'with_diary_or_audio';

export type DossierAudioExportMode = 'embed_playable' | 'metadata_only';

export type ConsultationTopicChipId =
  | 'masking_exhaustion'
  | 'sensory_overload'
  | 'sleep_recovery'
  | 'work_study_accommodations'
  | 'body_signals_alexithymia'
  | 'crisis_plan_review';

export interface ConsultationDossierConfig {
  basePeriod: HistoryPeriod; // '7d' | '14d' | 'all'
  customStartDate?: string; // 'YYYY-MM-DD' opcional (sobrepõe basePeriod quando ambos start/end válidos)
  customEndDate?: string; // 'YYYY-MM-DD' opcional
  selectedCheckinIds: string[]; // IDs exatos de CheckinRecord incluídos no dossiê
  includeExecutiveSummary: boolean; // default: true
  includeVisualChart: boolean; // default: true
  includeMetricTable: boolean; // default: true
  includePatternsAndLibrary: boolean; // default: true
  selectedTextNoteIds: string[]; // default: [] (Opt-In estrito LGPD)
  selectedAudioNoteIds: string[]; // default: [] (Opt-In estrito LGPD)
  audioExportMode: DossierAudioExportMode; // default: 'embed_playable'
  selectedTopicChips: ConsultationTopicChipId[]; // default: []
  customAgendaNotes: string; // default: ''
  secondaryChartMetric: 'sensory' | 'masking'; // default: 'sensory'
}

export interface DossierDayGroup {
  dateKey: string; // 'YYYY-MM-DD' em calendário local
  dateFormatted: string; // 'DD/MM/AAAA'
  weekdayShortKey: string; // ex.: 'dossier.weekday.mon'
  records: CheckinRecord[]; // ordenados do mais recente ao mais antigo no dia
  hasHighDemand: boolean; // energia <= 2 || cargaSensorial >= 4 || esforcoMasking >= 3 || recuperacao === 'nao'
  textNotesCount: number;
  audioNotesCount: number;
}

export interface DossierCuratedEpisode {
  record: CheckinRecord;
  includeTextNote: boolean; // true somente se record.id in selectedTextNoteIds && Boolean(record.notaTexto)
  includeAudioNote: boolean; // true somente se record.id in selectedAudioNoteIds && Boolean(record.notaAudioUrl)
  isDemoAudio: boolean;
}

export interface ConsultationDossierPayload {
  generatedAtIso: string;
  holderDisplayName?: string;
  isCuratedSubset: boolean; // true quando selectedRecords.length < candidateRecords.length
  candidateRecordsCount: number;
  selectedRecordsCount: number;
  selectedDaysCount: number;
  includedTextNotesCount: number;
  includedAudioNotesCount: number;
  windowStartFormatted: string;
  windowEndFormatted: string;
  subsetAnalysis: HistoryAnalysisResult;
  executiveSummaryTxt: string;
  curatedEpisodes: DossierCuratedEpisode[]; // ordenados cronologicamente (mais recente -> mais antigo)
  resolvedTopics: string[];
  customAgendaNotes: string;
  detailedPlainText: string; // saída .txt completa pronta para copiar/baixar
}
```

---

## Seção 3 — Serviços de Domínio, Exportadores Offline e Chaves i18n (Escopo do Épico 5A)

### 3.1 `ConsultationDossierBuilder` (`src/domain/services/ConsultationDossierBuilder.ts`)
Serviço determinístico puro (**Zero React / Zero DOM**):
1. **`filterWindowCandidates(checkins, basePeriod, customStartDate?, customEndDate?, referenceNow?)`:**
   - Se `customStartDate` e `customEndDate` forem datas `YYYY-MM-DD` válidas (invertendo automaticamente caso `customStartDate > customEndDate`), filtra registros cujo dia local esteja no intervalo fechado `[start, end]`.
   - Caso contrário, delega a janela temporal ao `HistoryAnalyzer` (`7d`, `14d` ou `all`).
2. **`groupCandidatesByDay(records)`:**
   - Agrupa registros por `YYYY-MM-DD` local em `DossierDayGroup[]` (do dia mais recente ao mais antigo), calculando `hasHighDemand`, `textNotesCount` e `audioNotesCount`.
3. **`applyQuickPreset(candidates, preset)`:**
   - `'all_in_window'`: todos os IDs candidatos.
   - `'high_demand_days'`: IDs de registros com `energia <= 2 || cargaSensorial >= 4 || esforcoMasking >= 3 || recuperacao === 'nao'` (ou pertencentes a um dia com alta demanda).
   - `'with_diary_or_audio'`: IDs de registros com `Boolean(notaTexto?.trim() || notaAudioUrl)`.
   - **Regra LGPD:** aplicar qualquer preset **jamais** preenche `selectedTextNoteIds` nem `selectedAudioNoteIds` automaticamente; ambos permanecem sob seleção explícita do titular.
4. **`buildPayload({ allCheckins, config, libraryFeedback, holderDisplayName, resolveText, referenceNow })`:**
   - Filtra `selectedRecords` preservando apenas IDs presentes tanto nos candidatos da janela quanto em `config.selectedCheckinIds`.
   - Executa `HistoryAnalyzer` sobre `selectedRecords` para obter `subsetAnalysis` (mantendo lacunas neutras nos `dailyBuckets` entre o primeiro e o último dia do recorte).
   - Executa `SummaryBuilder` quando `includeExecutiveSummary === true`.
   - Monta `detailedPlainText` estruturado em blocos legíveis:
     1. Cabeçalho + Data de geração + Nome opcional + Declaração de transparência do recorte (`integral` vs. `selecionado pelo titular`);
     2. Pauta / Tópicos Prioritários para a Consulta (se houver chips ou texto livre);
     3. Resumo Executivo e Médias do Recorte (se marcado);
     4. Síntese de Padrões, Sinais Frequentes e Estratégias que Ajudaram (se marcado);
     5. Registros Episódicos Selecionados (data/hora, modo, selo de precisão, métricas literais, sinais/contextos, anotação escrita **apenas se autorizada** e indicação `[Áudio anexado no Dossiê Digital — gravado em DD/MM HH:mm]` **apenas se autorizado**);
     6. Nota ética/regulatória fixa de rodapé.

### 3.2 Renderizador SVG Estático Puro e Exportadores Offline (`src/infrastructure/dossier/`)
1. **`DossierStaticSvgBuilder.ts` (`src/domain/services/DossierStaticSvgBuilder.ts`):**
   - Função pura que recebe `DailyLongitudinalBucket[]`, `secondaryMetric: 'sensory' | 'masking'` e rótulos traduzidos e retorna uma string `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 680 260" role="img" aria-label="...">...</svg>` com:
     - Cores explícitas de alto contraste em fundo branco (`#FFFFFF` fundo, `#1B5E5A` linha sólida + círculos para Energia `1–5`, `#B4651E` barras tracejadas para Carga Sensorial `1–5` ou *Masking* `0–4`, `#1C2423` textos e eixos);
     - Quebra real do `<path>` da linha nos dias com `hasRecords === false` (lacuna neutra, jamais queda a zero);
     - Legenda visual embutida no rodapé do SVG para funcionar tanto dentro do arquivo `.html` exportado quanto na impressão PDF/A4 sem depender de variáveis CSS externas.
2. **`DossierHtmlExporter.ts` (`src/infrastructure/dossier/DossierHtmlExporter.ts`):**
   - Gera string HTML5 completa e 100% autossuficiente (`<!doctype html><html lang="pt-BR">`), zero links externos (zero CDN, zero scripts remotos, zero tracking):
     - **Sanitização estrita anti-XSS:** função `escapeHtml(raw)` obrigatória em todo texto interpolado (`holderDisplayName`, `customAgendaNotes`, `notaTexto`, rótulos).
     - **Validação estrita de áudio (`sanitizeSafeAudioDataUrl`):** aceita **exclusivamente** strings que correspondam a `/^data:audio\/(webm|ogg|wav|x-wav|mp4|mpeg)(;codecs=[^;,]+)?;base64,[A-Za-z0-9+/=]+$/i`. Qualquer valor fora desse formato é descartado com segurança.
     - Quando `config.audioExportMode === 'embed_playable'` e o registro está em `selectedAudioNoteIds`: renderiza `<audio controls preload="metadata" src="...">` funcional offline + link `<a download="sinalia-audio-YYYY-MM-DD-HHmm.{ext}" href="...">Baixar áudio</a>`.
     - Quando `config.audioExportMode === 'metadata_only'`: renderiza apenas o selo textual informando que há gravação de áudio disponível no aparelho do titular.
     - Inclui botão nativo `<button onclick="window.print()">Imprimir / Salvar PDF</button>` oculto no `@media print` do próprio HTML exportado.
3. **`DossierFileDownloader.ts` (`src/infrastructure/dossier/DossierFileDownloader.ts`):**
   - `downloadHtmlFile(filename, htmlContent)`: dispara download `text/html;charset=utf-8`.
   - `downloadTextFile(filename, textContent)`: dispara download `text/plain;charset=utf-8`.
   - `extractAudioExtensionAndMime(dataUrl)` + `downloadAudioDataUrl(filenameBase, dataUrl)`: converte o Data URL seguro em `Blob` binário e baixa `sinalia-audio-YYYY-MM-DD-HHmm.webm` (ou `.wav`/`.ogg`/`.m4a`) para compartilhamento individual direto (ex.: encaminhar um único áudio no WhatsApp do terapeuta).

### 3.3 Chaves Obrigatórias em `src/infrastructure/i18n/pt-BR.json` (Namespace `dossier.*`)
Delegar via `invoke_subagent` (`Model: "flash"`) a inclusão do bloco `dossier` em `pt-BR.json` cobrindo:
- Modos de exportação (`dossier.mode_legend`, `dossier.mode_quick_label`, `dossier.mode_quick_desc`, `dossier.mode_detailed_label`, `dossier.mode_detailed_desc`);
- Passos 1 a 4 (`dossier.step1_title`..`dossier.step4_title`, presets rápidos, datas `start_date_label` / `end_date_label`, dias da semana `weekday.sun`..`weekday.sat`, contadores de status `selection_status`);
- Chips de pauta da consulta (`dossier.topics.masking_exhaustion`, `sensory_overload`, `sleep_recovery`, `work_study_accommodations`, `body_signals_alexithymia`, `crisis_plan_review`) e campo livre (`agenda_notes_label`, `agenda_notes_placeholder`);
- Curadoria Opt-In LGPD (`dossier.privacy_optin_notice`, `include_text_note_chip`, `include_audio_note_chip`, `audio_mode_legend`, `audio_mode_embed`, `audio_mode_metadata`, `download_single_audio_cta`, `no_diary_in_selection`);
- Ações finais, cabeçalhos de transparência (`scope_full_window`, `scope_curated_subset`), aviso de aparelho compartilhado (`shared_device_download_warning`) e textos do documento HTML/A4 exportado.

---
<!-- ==================== FIM DO ESCOPO DE LEITURA DO ÉPICO 5A / INÍCIO DO ÉPICO 5B ==================== -->
---

## Seção 4 — Design de Usabilidade (W3C COGA) e Fluxo na Tela 6 (`/historico`) (Escopo do Épico 5B)

### 4.1 Princípio de Divulgação Progressiva (Zero Sobrecarga na Rota `/historico`)
Para manter as **10 rotas** do Sinalia sem adicionar itens novos à barra de navegação e sem sobrecarregar quem deseja apenas ver seu gráfico ou copiar as 8 linhas rápidas:
1. Na seção de exportação de `HistoryView.tsx` (`#history-export-heading`), substituir o bloco estático único por um seletor `SegmentedScale<ConsultationExportMode>` de 2 opções:
   - **`Resumo Rápido (.txt — 8 linhas)`** *(selecionado por padrão)*: exibe exatamente o `<pre>` atual de 8 linhas com `Copiar texto` e `Baixar .txt`.
   - **`Dossiê Detalhado e Seletivo`** *(descrição curta: `"Escolher dias, gráfico, pauta, anotações e áudios"`)*: renderiza o componente modular `<DossierBuilderPanel />`.

### 4.2 Arquitetura Modular de Componentes (`src/presentation/components/dossier/`)
Para evitar inflar `HistoryView.tsx` e manter responsabilidade única:
1. **`DossierBuilderPanel.tsx`**: construtor guiado em 4 blocos claros e lineares (`<h3>` sob o `<h2>` da seção, respeitando `h1 → h2 → h3` sem saltos!):
   - **Bloco 1 — Dias e Registros do Recorte:**
     - Linha de atalhos rápidos (`Todos do período`, `Apenas dias de alta demanda`, `Apenas com nota ou áudio`, `Desmarcar todos`) — botões `<button type="button">` com `min-h-[3rem]`.
     - `<details>` opcional `"Filtrar por datas específicas (De / Até)"` com dois `<input type="date">` (`min-w-0`, `<label>` explícito e botão `"Limpar datas"`).
     - Lista agrupada por **Dia (`DossierDayGroup`)**: cada dia exibe um `SelectableChip` principal (`"14/12/2026 (Seg) — 2 check-ins · Alta demanda · 1 nota · 1 áudio"`) que marca/desmarca todos os registros daquele dia; quando o dia possui 2+ registros, permite expandir/ajustar individualmente cada horário (`HH:mm`).
     - Contador calmo em `role="status"` (`aria-live="polite"`): *"Selecionados: {selected} de {total} registros ({days} dias, {notes} notas escritas, {audios} áudios incluídos)"*.
   - **Bloco 2 — Pauta da Consulta e Visão Geral:**
     - `<fieldset>` + `<legend>` com os 6 `SelectableChip` de tópicos prioritários para levar à consulta + `<textarea>` opcional para perguntas livres.
     - `<fieldset>` + `<legend>` com 4 `SelectableChip` das seções analíticas (`Resumo executivo`, `Gráfico longitudinal`, `Tabela de métricas`, `Síntese de sinais e estratégias que ajudaram`).
   - **Bloco 3 — Anotações Escritas e Registros de Áudio (Opt-In Estrito LGPD):**
     - Faixa informativa direta em linha explicando que notas e áudios começam desmarcados para proteger a privacidade do titular.
     - Atalhos conscientes: `"Desmarcar todas as notas e áudios"` (sempre visível quando houver `>= 1` marcado).
     - Para cada registro selecionado no Bloco 1 que tenha `notaTexto` ou `notaAudioUrl`:
       - Cartão claro com data/hora, `SelectableChip` individual para a **anotação escrita** (com prévia legível do texto) e/ou `SelectableChip` individual para o **registro de áudio** (com `<audio controls>` inline para ouvir antes de incluir + botão `"Baixar só este áudio"`).
     - Se `selectedAudioNoteIds.length > 0`, exibe `SegmentedScale<DossierAudioExportMode>` permitindo escolher entre `"Embutir player de áudio offline no arquivo HTML"` e `"Apenas indicar data/hora do áudio no relatório"`.
   - **Bloco 4 — Disponibilizar Dados (4 Ações Finais `>= 48×48 px`):**
     - Se `selectedCheckinIds.length === 0`, desabilita ou exibe aviso gentil `role="status"` orientando a marcar ao menos 1 dia/registro no Bloco 1.
     - Se `session.sharedDevice === true`, exibe aviso preventivo sobre arquivos baixados em dispositivos públicos/compartilhados.
     - Grade responsiva (`grid-cols-1 sm:grid-cols-2 md:grid-cols-1 lg:grid-cols-2 gap-3` — zero estouro com Sidebar aberta!):
       1. **`Mostrar na Tela (Modo Consulta)`** → abre `DossierScreenModal`
       2. **`Baixar Dossiê Interativo (.html)`** → gera e baixa `.html` autossuficiente com gráfico SVG e players `<audio>` embutidos
       3. **`Imprimir A4 / Salvar PDF`** → aciona impressão dedicada de `DossierPrintSheetA4`
       4. **`Copiar Texto Detalhado (.txt)`** + botão secundário **`Baixar .txt`**

---

## Seção 5 — Modo Consulta em Tela, Impressão A4 (`@media print`) e Critérios WCAG 2.2 (Escopo do Épico 5B)

### 5.1 `DossierScreenModal.tsx` (Modo Apresentação Presencial no Consultório)
- Baseado em `FocusTrapModal` (`fullscreen`), fechando com `Esc` e devolvendo foco exato ao botão `"Mostrar na Tela (Modo Consulta)"`.
- Tipografia ampla e calma, seções bem espaçadas para leitura compartilhada sobre a mesa do consultório:
  1. Cabeçalho com escopo transparente do recorte (`integral` vs. `curado pelo titular`);
  2. Destaque no topo para **"Pauta / O que quero conversar hoje"** (reduz a ansiedade dos primeiros 2 minutos da consulta);
  3. Gráfico SVG vetorial + Tabela resumida (conforme toggles marcados);
  4. Episódios selecionados com as notas escritas autorizadas e players `<audio controls>` clicáveis na hora.

### 5.2 `DossierPrintSheetA4.tsx` (Impressão Física A4 ou "Salvar como PDF" Nativo)
- Renderizado em container `.sinalia-print-only` dentro de `HistoryView.tsx` quando o modo detalhado estiver ativo (seguindo exatamente o padrão validado de `CrisisPrintSheetA4.tsx` em `index.css`).
- Regras visuais de impressão:
  - Fundo `#FFFFFF`, texto `#000000`, bordas nítidas `1px/2px solid #000000`, `break-inside: avoid` nos cartões de episódios;
  - Incorpora o SVG estático gerado por `DossierStaticSvgBuilder` (garantindo que a linha e as barras saiam nítidas no PDF mesmo quando o usuário estiver usando tema `calm_dark` ou `high_contrast` na tela!);
  - Para registros de áudio autorizados, imprime selo documental explícito: `[Registro de voz gravado em DD/MM/AAAA às HH:mm — reproduzível na versão HTML digital ou no dispositivo do titular]`.

### 5.3 Checklist de Aceite WCAG 2.2 AA/AAA + W3C COGA
- **Único `<h1>` preservado** em `/historico`, hierarquia estrita `h1 → h2 → h3` (incluindo dentro de `DossierBuilderPanel` e `DossierScreenModal`).
- **Zero texto hardcoded** fora de `src/infrastructure/i18n/pt-BR.json` (`useText` / `useTranslator`).
- **Zero `<div onClick>` / `<span onClick>`**, zero sliders e zero tooltips flutuantes.
- **Responsividade verificada entre `360px` (zoom `200%`), `768px–1024px` (com Sidebar ativa) e Desktop `1280px+`**, usando `min-w-0` e `break-words` em todos os cartões, inputs `date` e botões de ação.
