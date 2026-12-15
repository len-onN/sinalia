# Sinalia

> **Autopercepção longitudinal de baixo atrito, autorregulação segura e comunicação cotidiana acessível para adolescentes e adultos autistas.**

**Sinalia** é uma aplicação Web/PWA *Local-First* projetada para apoiar a autonomia pessoal de pessoas no Transtorno do Espectro Autista (TEA). O sistema une registro longitudinal centrado no corpo (*body-first*), biblioteca enxuta de estratégias fisiológicas e sensoriais com contraindicações explícitas, cartões reutilizáveis de preferências para atendimentos cotidianos e um plano de crise escalonado com 5 camadas de contingência (do papel impresso ao QR Code revogável).

> **Fronteira Regulatória e Ética:** Sinalia atua exclusivamente como ferramenta pessoal de apoio à autopercepção, autorregulação cotidiana e comunicação acessível. **Não** se configura como dispositivo médico de diagnóstico, prescrição terapêutica ou monitoramento contínuo de emergências.

---

## 1. Problemas Resolvidos

1. **Lacuna de autonomia adulta no TEA:** a maioria das ferramentas digitais foca no monitoramento infantil por cuidadores ou em diários genéricos de humor que ignoram sobrecarga sensorial, alexitimia e desgaste cumulativo (*autistic burnout*).
2. **Viés de memória retrospectiva e exaustão:** reconstruir como energia, carga ambiental e esforço social (*masking*) evoluíram nos dias anteriores a uma crise ou consulta clínica é difícil sem registros rápidos e não punitivos.
3. **Risco de recomendações genéricas sem contexto:** sugestões vagas de relaxamento falham em picos sensoriais ou omitem contraindicações físicas e psiquiátricas importantes.
4. **Barreiras de comunicação em crises e serviços:** mutismo situacional (*shutdown*/*meltdown*) fora de casa e alto atrito sensorial em ambientes como consultas, restaurantes, salões, trabalho e estudos.

---

## 2. Os Cinco Pilares do Protótipo Navegável (Núcleo Autônomo)

| Pilar | Rotas | Entrega Funcional |
| :--- | :--- | :--- |
| **1. Entrada Leve, Guia Multimodal e Design Antipunitivo** | `/entrar`, `/inicio`, `/`, `/ajustes` | Acesso imediato *Local-First* sem cadastro obrigatório, mapeamento opcional em 30s (5 cartões), Modo Pausa/Hiperfoco, 3 temas sensoriais, Guia sempre aberto sem travas e zero *streaks*. |
| **2. Check-in Multimodal (*Body-First*) + Motor JITAI** | `/checkin` | 3 modos adaptados à energia do momento (Relâmpago 10s, Corpo & Ambiente, Energia & Esforço Social), diário por texto ou voz (60s), opção explícita para alexitimia e sugestão pós-registro determinística e explicável. |
| **3. Histórico Consciente e Dossiê Seletivo para Consulta** | `/historico` | Visualização longitudinal com alternância em 1 toque entre gráfico SVG de baixo ruído e tabela HTML semântica, síntese descritiva explicável, resumo rápido `.txt` (8 linhas) e **Dossiê Seletivo para Consulta** (recorte por dias específicos, pauta de tópicos clínicos, curadoria *Opt-In* LGPD de anotações escritas e notas de voz, Modo Consulta em tela, impressão A4/PDF e pacote `.html` único offline com gráfico SVG e players `<audio>` embutidos). |
| **4. Biblioteca Segura Multidimensional** | `/biblioteca` | 8 estratégias fisiológicas e sensoriais de baixo risco adaptáveis em tempo real a 3 estilos comunicacionais (*Direto e curto*, *Técnico e sistêmico*, *Tátil e processual*), com contraindicações, estados paralelos e protocolo *"E se eu testei e piorou?"*. |
| **5. Comunicação Portátil e Contingência em Crise** | `/cartoes`, `/crise`, `/crise/demo` | 7 modelos editáveis de acomodação cotidiana com *Modo Balcão* offline + Plano de Crise em 3 degraus e 5 camadas de contingência (Folha A4 + Folheto "sanfoninha" via `@media print`, PNG de tela de bloqueio via Canvas, link curto, cartão offline com botões `SIM / NÃO / PRECISO SAIR` e página pública isolada via QR Code revogável). |

---

## 3. Fundamentação Científica e Normativa

- **Coleta Longitudinal e Estados Internos:** *Ecological Momentary Assessment* (EMA — Shiffman et al., 2008), Interocepção e Alexitimia (MAIA-2 — Mehling et al., 2018), Regulação Emocional no TEA (Mazefsky et al., 2013) e *Autistic Burnout* (Raymaker et al., 2020).
- **Atenção e Adaptação Contextual:** Monotropismo (Murray; Lesser; Lawson, 2005) e *Just-in-Time Adaptive Interventions* (JITAI — Nahum-Shani et al., 2018).
- **Segurança em Crise e Funcionalidade:** *Autism Adapted Safety Plans* (AASP — Rodgers et al., 2024; Stanley & Brown, 2012) e Classificação Internacional de Funcionalidade (CIF/OMS) + *Autism Healthcare Accommodations Tool* (AHAT — Nicolaidis et al., 2016).
- **Aderência Não Iatrogênica:** Teoria da Carga do Tratamento (May et al., 2014), Medicina Minimamente Disruptiva e Teoria da Autodeterminação (Ryan & Deci, 2000).
- **Acessibilidade e Privacidade:** WCAG 2.2 (AA/AAA), W3C COGA (*Cognitive Accessibility*), Design Universal, LBI (Lei nº 13.146/2015), eMAG e Privacidade por Design / LGPD (Lei nº 13.709/2018).

---

## 4. Stack Tecnológica e Arquitetura

- **Frontend & PWA Offline:** React 18 + TypeScript + Vite + Tailwind CSS + Manifesto Web App + Service Worker com pré-cache automático dos bundles de produção
- **Estado & Persistência *Local-First*:** Zustand (repositório desacoplado sob chave única versionada `sinalia_app_state_v1`)
- **Roteamento:** React Router (`BrowserRouter` com rewrites SPA para URLs limpas no QR Code)
- **Ícones & QR Code:** `lucide-react` (licença MIT) + `qrcode.react` (baixa densidade, correção M/Q)
- **Testes Automatizados:** Vitest (testes unitários determinísticos da camada `domain/`)
- **Hospedagem Gratuita (HTTPS + SPA):** Compatível nativamente com **Vercel** (`vercel.json`) e **Cloudflare Pages** (`public/_redirects`)

Consulte a documentação completa de engenharia na pasta [`docs/`](docs/ARCHITECTURE.md):
- [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) — Arquitetura Limpa em 3 camadas, Design Patterns, contratos TypeScript e diretrizes de identidade/logo.
- [`docs/TASKS.md`](docs/TASKS.md) — Backlog por Épicos, matriz de governança de tokens/modelos e fluxo Git.
- [`docs/LOGBOOK.md`](docs/LOGBOOK.md) — Diário de bordo do desenvolvimento.
- [`docs/SESSION_PROMPT.md`](docs/SESSION_PROMPT.md) — Prompts padronizados e segmentados (`1` a `5B`) para inicialização enxuta de sessões de desenvolvimento.
- [`docs/specs/epic-5-consultation-dossier.md`](docs/specs/epic-5-consultation-dossier.md) — Especificação de UX/COGA, curadoria granular LGPD e arquitetura offline do Dossiê Seletivo para Consulta.

---

## 5. Roadmap Evolutivo

1. **Etapa Concluída — Núcleo Autônomo PWA (Épicos 1 a 4 — 10 Rotas):** Persistência local com persona demonstrativa pré-carregada (*Alex*), 10 rotas navegáveis, PWA instalável com funcionamento offline, acessibilidade WCAG 2.2/COGA auditada e dicionário textual `100%` externalizado (`useText`).
2. **Extensão Arquitetada — Dossiê Seletivo para Consulta (Épicos 5A e 5B):** Evolução da ponte clínica controlada pelo titular diretamente no modelo *Local-First* (seleção de dias específicos, pauta para consulta, inclusão *Opt-In* de anotações escritas e áudios gravados, visualização presencial/A4 e pacote `.html` offline autossuficiente sem servidor intermediário).
3. **Fase 1 — MVP Participativo Expandido:** Ciclos de Design Participativo com pessoas autistas, vídeos curtos legendados em estilos cognitivos paralelos, interface de customização lexical pelo usuário (*"Meu Vocabulário"*) e autoavaliações abertas opcionais (CAT-Q / MAIA-2).
4. **Fase 2 — Ponte Clínica Sincronizada Opcional e Biblioteca Comunitária Curada (RBAC):** Compartilhamento remoto criptografado com terapeutas sob contrato explícito e consentimento granular LGPD, sem expectativa de plantão 24h.
5. **Fase 3 — Camada Territorial, Negócios Inclusivos e Estudo SUS:** Guias práticos para estabelecimentos com compartilhamento efêmero de preferências, mapa colaborativo de refúgios sensoriais e estudo de interoperabilidade com a saúde pública.

---

## 6. Execução Local

```bash
npm install
npm run dev
```

Validação de tipos, testes de domínio e build de produção:

```bash
npm run typecheck
npm run test
npm run build
```

## Licença

Distribuído sob a licença presente no arquivo [`LICENSE`](LICENSE).
