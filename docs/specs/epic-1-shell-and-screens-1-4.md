# Especificação Funcional — Épico 1: Shell Responsivo, Persona Alex e Telas 1 a 4

Este arquivo concentra **100% dos requisitos das Telas 1 a 4, navegação global e dados iniciais**. Nenhum PDF precisa ser lido durante o Épico 1.

---

## 1. Estrutura Global de Navegação (`AppShell`) — W3C COGA

- **Sem menu hambúrguer (*drawer* oculto)** em nenhum tamanho de tela.
- **Skip Link**: Primeiro elemento focável em todas as rotas (`"Pular para o conteúdo principal"` → `#conteudo-principal`).
- **Mobile (`< 768px`):**
  - **Cabeçalho superior enxuto (`<header>`):** `<SinaliaLogo />` + título/contexto compacto + botão explícito `Ajustes e Guia` (`/ajustes`, ícone + texto).
  - **Barra inferior fixa (`<nav aria-label="Navegação principal">`):** 5 destinos sempre visíveis com ícone semântico (`aria-hidden="true"`) + rótulo explícito:
    1. `Início` (`/`)
    2. `Check-in` (`/checkin`)
    3. `Biblioteca` (`/biblioteca`)
    4. `Cartões` (`/cartoes`)
    5. `Crise` (`/crise`)
- **Tablet e Desktop (`>= 768px`):**
  - **Barra lateral fixa à esquerda (Sidebar):** lista em ordem estável `Início` (`/`), `Check-in` (`/checkin`), `Histórico` (`/historico`), `Biblioteca Segura` (`/biblioteca`), `Cartões de Preferências` (`/cartoes`), `Crise e Emergência` (`/crise`), `Ajustes e Guia` (`/ajustes`) e `Conta / Sessão` (`/entrar`).
  - **Área de conteúdo (`<main id="conteudo-principal">`):** largura máxima confortável de leitura (`760px` a `960px`); galerias de cartões em até 2 colunas.
- **Exceções de Chrome:**
  - Na rota `/crise` com a aba **Crise Agora** ativa: ocultar navegação secundária, elevar contraste para `>= 7:1` e alvos de toque para `>= 56×56 px`.
  - Nas rotas públicas `/crise/demo` e `/crise/:token`: renderizar **fora** do `AppShell` (zero barra de navegação do aplicativo).

---

## 2. Persona Demonstrativa Pré-Carregada (`Alex`)

Carregada automaticamente no `localStorage` (`sinalia_app_state_v1`) no primeiro acesso e ao acionar *"Restaurar dados de demonstração"*:

- **Sessão:** `mode: 'offline_local'`, `displayName: 'Alex'`, `pronouns: 'ele/dele'`, `sharedDevice: false`.
- **Contexto:** 29 anos, escritório híbrido com reuniões frequentes + curso noturno (eixos trabalho, saúde e educação).
- **Onboarding:** `completed: true`, `selectedNeeds: ['masking', 'body_first', 'sensory']`, `recommendedCheckinMode: 'corpo_ambiente'`.
- **7 dias de registros (`checkins` — 6 registros + 1 dia em branco sem punição):**
  - Incluir **1 dia intermediário sem nenhum registro** (ex.: há 4 dias) para demonstrar lacuna neutra no gráfico/resumo (`1 dia sem registro — pausa normal`).
  - Os **3 dias mais recentes** devem ter alta demanda (`cargaSensorial >= 4`, `esforcoMasking >= 3`, `recuperacao: 'nao'`), contextos `luz_forte`, `interacao_social`, `trabalho_estudo` e sinais corporais `mandibula_tensa` (4x no total da semana) e `cabeca_cheia` (3x no total), garantindo que a síntese descritiva e o aviso suave de desgaste acumulado apareçam imediatamente para a banca.
- **Feedback da Biblioteca (`libraryFeedback`):**
  - `card-3` (*Força suave na parede ou nas mãos*): `rating: 'ajudou'`, `helpfulCount: 2`, `contextsHelpful: ['trabalho']`, `savedInCrisis: true`.
  - `card-5` (*Pausa curta de redução sensorial*): `rating: 'ajudou'`, `helpfulCount: 1`, `contextsHelpful: ['trabalho', 'baixa_energia']`, `savedInCrisis: true`.
- **3 Cartões de Preferências salvos (`preferenceCards`):**
  1. `Restaurante — Seletividade alimentar` (`fixadoNaHome: true`)
  2. `Barbearia / Salão` (`fixadoNaHome: true`)
  3. `Trabalho e Reuniões` (`fixadoNaHome: false`)
- **Plano de Crise preenchido (`crisisPlan`):**
  - `publicToken: 'demo'`, `tokenActive: true`, `displayName: 'Alex'`, `pronouns: 'ele/dele'`
  - `warningSigns: ['Mandíbula ou ombros tensos', 'Cabeça "cheia" ou nebulosa', 'Dificuldade para falar', 'Luz forte']`
  - `step1CardIds: ['card-3', 'card-5']`
  - `trustedContacts: [{ name: 'Marina', relation: 'Irmã', phone: '+5511998765432' }]`
  - `supportMessage: 'Estou em sobrecarga sensorial agora e não consigo falar por voz. Preciso de apoio para sair daqui ou ficar em silêncio.'`
  - `whatHelps` e `whatToAvoid`: itens padrão *Low-Arousal* (ver Épico 3)
  - `medicalAlerts: 'Asma leve (bombinha na mochila). Sem alergias medicamentosas conhecidas.'`

---

## 3. Tela 1: `/entrar` — Cadastro, Login e Acesso Sem Conta

- **`<h1>`:** `Entrar ou usar sem cadastro`
- **Subtítulo:** `Você pode usar quase todo o aplicativo neste aparelho sem criar conta. O cadastro só é necessário para sincronizar entre dispositivos ou publicar seu link/QR Code de crise.`
- **Bloco 1 — Cartão de acesso imediato (destaque no topo):**
  - Botão primário: `Usar agora sem cadastro (neste aparelho)`
  - Apoio: `Seus registros ficam salvos apenas neste navegador/celular. Você pode criar uma conta depois, se quiser.`
  - Ação: ativa `mode: 'offline_local'` e navega para `/inicio` (se `!onboarding.completed && !onboarding.skipped`) ou `/`.
- **Bloco 2 — Entrar ou criar conta (simulado para demonstração, minimização LGPD — zero CPF/laudo/endereço):**
  - Campo `Nome ou como prefere ser chamado(a)` (rótulo explícito acima).
  - `<details>` opcional ou campo leve `Pronomes (opcional)` (ex.: `ele/dele, ela/dela, elu/delu`).
  - Campo `E-mail` (`autocomplete="email"`, validação literal vinculada via `aria-describedby`: `"Confira se o e-mail contém @ e um domínio, como nome@exemplo.com"`).
  - Botões de método de entrada (amplos, ícone + texto):
    1. `Receber código de 6 dígitos por e-mail` (OTP / Magic Link)
    2. `Entrar com biometria ou PIN deste aparelho` (com nota: `"O aplicativo nunca armazena sua digital ou rosto; usa apenas o desbloqueio seguro do próprio aparelho."`)
    3. `Continuar com Google`
    4. `<details>` `Prefiro usar senha tradicional` → campo senha com botão textual `Mostrar senha` / `Ocultar senha`.
  - Ação no protótipo: anuncia via `role="status"` `"Modo protótipo: sessão simulada localmente para demonstração"`, define `mode: 'simulated_account'` e avança para `/inicio` ou `/`.
- **Bloco 3 — Segurança do dispositivo:**
  - Checkbox: `Estou em um aparelho compartilhado ou público`
  - Descrição: `Quando marcada, a sessão encerra automaticamente após 20 minutos sem uso e exibe um botão rápido para limpar os dados deste navegador ao sair.` (Quando ativo, exibir botão rápido de limpeza no cabeçalho/ajustes).
- **Bloco 4 — Rodapé LGPD e Fronteira Regulatória:**
  - Texto: `Seus dados pertencem a você (LGPD). Este aplicativo apoia sua autonomia e comunicação cotidiana — não realiza diagnóstico nem substitui acompanhamento profissional.`
  - `<details>` expansível local: `Ver o que funciona sem internet vs. com conta` (tabela semântica de 2 colunas: *No aparelho (sem conta/internet)* vs. *Com conta (futuro backend)*).

---

## 4. Tela 2: `/inicio` — Mapeamento Inicial de Necessidades (30s)

- **Topo direito:** botão `Pular e ir direto ao aplicativo` (define `skipped: true` e vai para `/` sem modal culpabilizante).
- **`<h1>`:** `Como o aplicativo pode ajudar mais na sua rotina hoje?`
- **Subtítulo:** `Marque o que fizer sentido agora. Nenhuma escolha bloqueia recursos e você pode mudar tudo quando quiser.`
- **Bloco 1 — 5 Cartões Selecionáveis (`<button role="checkbox" aria-checked="...">`, alvo `>= 48px`, badge literal `Selecionado ✓` quando ativo):**
  1. `masking`: `Esgotamento após interações ou esforço para disfarçar desconforto (masking)` → sugere modo `energia_masking`.
  2. `body_first`: `Dificuldade para perceber o que sinto até travar ou explodir` → define `corpo_ambiente` como modo padrão.
  3. `sensory`: `Som, luz, texturas ou ambientes cheios pesam muito` → destaca Biblioteca Segura + Cartões.
  4. `crisis_cards`: `Posso perder a fala em crises ou ter atrito em atendimentos` → prioriza Cartão de Crise e Cartões de Preferências no topo da Home.
  5. `low_demand`: `Notificações e rotinas rígidas me geram culpa ou ansiedade` → mantém lembretes desligados e destaca Modo Pausa.
- **Bloco 2 — Estilo de leitura (`<fieldset>` + `<legend>` `Como você prefere ler orientações?`, seleção única, padrão `direto`):**
  - `Direto e curto` — `"Frases objetivas, mínimo de leitura."`
  - `Técnico e explicativo` — `"Explica brevemente o porquê fisiológico de cada pausa."`
  - `Tátil e passo a passo` — `"Foco em sensações concretas e sequência prática."`
- **Bloco 3 — Guia opcional (sem bloqueio):**
  - Checkbox desmarcada por padrão: `Quero ver o guia rápido de 1 minuto antes de começar` (se marcada ao aplicar, navega para `/ajustes#guia`; caso contrário, vai para `/`).
- **Bloco 4 — Fechamento:**
  - Botão primário: `Aplicar sugestões e abrir o início` (funciona mesmo com 0 cartões marcados, gerando `transitionNotice` explicável de 1 frase na Home).

---

## 5. Tela 3: `/` — Home (Painel Calmo)

- **`<h1>`:** `Olá, Alex` (ou `Olá` se `displayName` estiver vazio).
- **Subtítulo antipunitivo:** `Use no seu ritmo. Você pode registrar como está agora, consultar uma pausa segura ou abrir seus cartões.`
- **Faixa explicativa pós-mapeamento (dispensável, se `transitionNotice` existir):** explica em 1 frase por que os atalhos atuais foram destacados.
- **Bloco 1 — Controle Atencional:**
  - Botão toggle (`aria-pressed`): `Modo Pausa / Hiperfoco`.
  - Estado desligado: exibe `Lembretes: desligados (sob demanda)` (ou janela ativa configurada).
  - Estado ligado: faixa serena `Modo Pausa ativo — nenhum lembrete será enviado até você reativar` + botão `Desativar pausa`.
- **Bloco 2 — Acesso Imediato à Crise (sempre visível; sobe ao topo se `crisis_cards` marcado):**
  - Botão amplo (`>= 56px`, alto contraste): `Preciso de apoio agora (Modo Crise)` → `/crise`.
  - Botão secundário direto: `Mostrar meu cartão de crise` → abre imediatamente o Cartão Digital de Crise em tela cheia offline (zero cliques intermediários; no Épico 1 pode abrir modal acessível de prévia que será enriquecido no Épico 3).
- **Bloco 3 — Check-in Rápido:**
  - `<h2>`: `Como você está neste momento?`
  - Subtítulo dinâmico com o modo sugerido (ex.: `Modo sugerido: Corpo & Ambiente — leva cerca de 15 segundos`).
  - Botão primário: `Fazer check-in agora` → `/checkin`.
  - Botão baixa energia: `Estou sem bateria (Modo Relâmpago — 10s)` → `/checkin?modo=relampago`.
  - Link: `Ver meu histórico e resumo para consulta` → `/historico`.
- **Bloco 4 — Cartões de Atendimento Rápidos:**
  - `<h2>`: `Cartões de atendimento rápidos`
  - Lista até 2 cartões com `fixadoNaHome === true`, cada um com botões de 1 toque: `Copiar texto` (copia para clipboard e anuncia `"Mensagem copiada"` via `aria-live="polite"` sem roubar foco) e `Mostrar na tela` (abre Modo Balcão em tela cheia com `Esc` para fechar).
  - Estado vazio: `"Você ainda não fixou nenhum cartão rápido"` + botão `Escolher um modelo pronto` (`/cartoes`).
  - Link de rodapé do bloco: `Ver todos os cartões e modelos` → `/cartoes`.
- **Bloco 5 — Biblioteca Segura e Rodapé de Apoio:**
  - Card compacto `Biblioteca Segura de Autorregulação` → botão `Explorar estratégias` (`/biblioteca`).
  - Links discretos: `Refazer mapeamento inicial` (`/inicio`) · `Abrir Guia de Uso` (`/ajustes#guia`) · indicador discreto de sessão (`Sem conta` / `Conta simulada`).

---

## 6. Tela 4: `/ajustes` — Acessibilidade, Guia Multimodal e Privacidade

- **`<h1>`:** `Ajustes, Acessibilidade e Guia`
- **Seção 1 (`<h2>`): `Conforto Visual e Acessibilidade` (efeito ao vivo + anúncio `aria-live="polite"`):**
  - Tamanho do texto (`radiogroup`): `Normal` · `Grande (115%)` · `Extra grande (130%)`.
  - Aparência / Contraste (`radiogroup`): `Suave (padrão)` · `Alto Contraste` · `Escuro Calmo`.
  - Checkbox/Switch: `Reduzir animações e transições` (inicializado por `prefers-reduced-motion`).
  - Estilo comunicacional padrão (`radiogroup`): `Direto e curto` · `Técnico e explicativo` · `Tátil e passo a passo`.
  - `<details>` `Idioma e Meu Vocabulário (em preparação)`: informa `Idioma atual: Português (Brasil)` e explica a arquitetura de dicionário externalizado para a Fase 1.
- **Seção 2 (`<section id="guia">`, `<h2>`): `Guia de Uso Multimodal`:**
  - Aviso topo: `Você nunca precisa concluir este guia para desbloquear recursos. Escolha o formato que preferir e consulte só o que precisar.`
  - 4 tópicos em acordeões `<details>` ou abas WAI-ARIA acessíveis, cada um com frases curtas COGA + mini diagrama linear em texto (`Sinais do corpo → Ambiente → Sugestão opcional`) + botão `Testar esta tela agora` + selo transparente `(Em breve na Fase 1: vídeos curtos legendados de até 60s em três estilos explicativos paralelos)`:
    1. `Como funcionam os Check-ins e o Histórico` (`/checkin`)
    2. `Como usar a Biblioteca Segura com consciência` (`/biblioteca`)
    3. `Como funcionam os Cartões de Preferências` (`/cartoes`)
    4. `Como preparar o Plano de Crise e o QR Code` (`/crise?aba=montar`)
  - Botão `Reexibir avisos iniciais nas telas` (reseta `seenHints` para `false` com confirmação `aria-live`).
- **Seção 3 (`<h2>`): `Lembretes e Proteção Atencional (Monotropismo)`:**
  - Switch `Lembretes opcionais de check-in` (desligado por padrão).
  - Quando ligado: edição de até 2 Janelas Seguras (`12:30`–`13:00` e `20:00`–`21:00`) + nota `"Nenhum lembrete será enviado fora destas janelas ou durante o Modo Pausa."`
- **Seção 4 (`<h2>`): `Privacidade, Conta e Dados de Demonstração`:**
  - Status da sessão (`Usando sem cadastro neste aparelho` ou `Conectado como Alex (simulado)`) + botão alternador rápido de estado simulado e link `/entrar`.
  - Botão `Exportar todos os meus dados (JSON)` (download de arquivo `.json` local).
  - Botão `Restaurar dados de demonstração (Persona Alex)` (restaura seed em 1 clique).
  - Botão de cautela `Apagar todos os dados deste navegador` (abre modal acessível com foco gerenciado, tecla `Esc` e botão `Cancelar` em destaque).
