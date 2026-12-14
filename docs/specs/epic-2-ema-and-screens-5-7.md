# Especificação Funcional — Épico 2: Autopercepção Longitudinal, Motor JITAI e Biblioteca Segura (Telas 5, 6 e 7)

Este arquivo concentra **100% dos requisitos das Telas 5, 6 e 7**, incluindo a matriz determinística JITAI, o modelo exato de exportação para consulta e o conteúdo integral das 8 cartas nos 3 estilos.

---

## 1. Tela 5: `/checkin` — Check-in Unificado (3 Modos) + Diário + Sugestão JITAI

- **`<h1>`:** `Registrar como estou agora`
- **Subtítulo:** `Escolha o nível de detalhe que cabe na sua energia hoje. Você pode marcar só o que fizer sentido e salvar a qualquer momento.`
- **Topo direito:** link `Ver meu histórico` (`/historico`). Suporta query `?modo=relampago` e `?edit=<id>`.

### 1.1 Seletor de Modo (alimentam o mesmo `CheckinRecord`)
1. **Modo A — `Relâmpago (10s)` (`relampago`):** exibe apenas Campos `2.1` (Bateria) e `2.2` (Ambiente) + botão `Salvar registro`.
2. **Modo B — `Corpo & Ambiente` (`corpo_ambiente`, padrão diurno):** exibe Campos `2.1`, `2.2`, `2.3` (Corpo), `2.4` (Contexto), `2.6` (Estado opcional) + Diário + Precisão.
3. **Modo C — `Energia & Esforço Social` (`energia_masking`, fim do dia):** exibe Campos `2.1` (Bateria), `2.5` (Masking, Reação e Recuperação) + Diário + Precisão.

### 1.2 Campos do Formulário (100% clicáveis — ZERO sliders, `<fieldset>` + `<legend>`, alvos `>= 48×48 px`)
- **2.1 Nível de bateria / energia agora (1–5):**
  `1 — Esgotado` · `2 — Baixa` · `3 — Moderada` · `4 — Boa` · `5 — Cheia`
- **2.2 Quanto o ambiente está pesando (som, luz, pessoas)? (1–5):**
  `1 — Leve` · `2 — Suave` · `3 — Moderado` · `4 — Pesado` · `5 — Insuportável`
- **2.3 Como está seu corpo agora? (*Body-First*, chips múltipla escolha):**
  - `mandibula_tensa`: `Mandíbula ou ombros tensos`
  - `coracao_acelerado`: `Coração acelerado`
  - `cabeca_cheia`: `Cabeça "cheia" ou nebulosa`
  - `aperto_peito`: `Aperto no peito ou estômago`
  - `desconforto_termico`: `Calor ou frio desconfortável`
  - `inquietacao_fisica`: `Inquietação física / necessidade de mexer`
  - `cansaco_fisico`: `Cansaço físico / corpo pesado`
  - `nao_identifico`: `Não consigo identificar agora` *(opção de 1ª classe para alexitimia: oculta/suprime insistência no bloco 2.6 e permite salvar normalmente)*
- **2.4 Onde você está ou o que aconteceu? (Contexto CIF, chips múltipla escolha):**
  `em_casa` (`Em casa`) · `trabalho_estudo` (`Trabalho / Estudo`) · `transporte` (`Transporte`) · `local_barulhento` (`Local barulhento`) · `luz_forte` (`Luz forte`) · `multidao` (`Multidão`) · `interacao_social` (`Interação social`) · `mudanca_rotina` (`Mudança de rotina`) · `sem_espaco_privado` (`Sem espaço privado`)
- **2.5 Fechamento do dia — Custo social e recuperação (Modo C):**
  - *Quanto esforço você precisou fazer hoje para disfarçar desconforto em interações sociais (masking)?* (`0–4`): `0 — Nenhum` · `1 — Leve` · `2 — Moderado` · `3 — Alto` · `4 — Exaustivo`
  - *Como seu corpo reagiu mais hoje?* (`estavel`: `Estável` · `agitado`: `Agitado ou sobrecarregado` · `desligando`: `Desligando ou sem bateria`)
  - *Conseguiu ter tempo real de descompressão hoje?* (`sim`: `Sim` · `pouco`: `Um pouco` · `nao`: `Não`)
- **2.6 Quer associar a um estado? (opcional, sempre após o corpo, Modo B):**
  `calmo` (`Calmo`) · `alerta_tenso` (`Em alerta / tenso`) · `sem_bateria` (`Sem bateria`) · `irritado` (`Irritado`) · `inquieto_repetitivo` (`Inquieto / pensamentos repetitivos`) · `nao_sei_nomear` (`Não sei nomear agora`)
- **Bloco Expansível — Diário Pessoal Multimodal (opcional):**
  - `<textarea>` com rótulo `Anotação livre (opcional)` (`"Escreva só se ajudar a lembrar o contexto depois."`)
  - Botão `Gravar nota de voz (opcional)` (até 60s via `AudioRecorderAdapter`, contador silencioso sem piscar, botões `Parar` / `Ouvir` / `Remover`; se o navegador negar permissão ou não suportar microfone, oferecer botão explícito `Usar nota de voz demonstrativa (protótipo)` para teste fluido da banca).
- **Bloco `<details>` — Selo de Precisão e Horário (opcional):**
  - Input `datetime-local` opcional + `radiogroup`: `No momento real (padrão)` (`tempo_real`), `Preenchido depois (memória)` (`memoria`), `Estimativa rápida` (`estimativa`). (`ajustado` é aplicado automaticamente ao editar registro antigo).

### 1.3 Validação Gentil e Motor Determinístico Pós-Check-in (`JitaiEngine`)
- Se nenhum campo nem nota for preenchido ao clicar em `Salvar registro`: anunciar via `aria-live="polite"` `"Marque pelo menos um item (como seu nível de bateria ou uma nota rápida) para salvar este registro."`
- Ao salvar: mover foco suavemente para o título do painel pós-registro na própria tela (`"Registro salvo no seu histórico."`) e avaliar até **2 cartas** pela matriz abaixo:

| Classe | Gatilho Determinístico | Cartas Candidatas (até 2) | Trava de Segurança e Adaptação |
| :--- | :--- | :--- | :--- |
| **1. Hiperativação / Alerta** | `estadoResposta === 'agitado'` OU `rotulo` inclui `'alerta_tenso'` OU sinais incluem `'coracao_acelerado'` / `'mandibula_tensa'` | `#1`, `#2`, `#3` | Se `contexto` inclui `'transporte'` ou `'sem_espaco_privado'`, ocultar `#2` (sem pia); se `cargaSensorial >= 4`, forçar estilo `direto`. |
| **2. Sobrecarga Sensorial** | `cargaSensorial >= 4` OU `contexto` inclui `'luz_forte'`, `'local_barulhento'` ou `'multidao'` | `#5`, `#2`, `#4` | Respeitar trava de pia da `#2`; em ambiente caótico, destacar foco em 1 ponto/textura na `#4`. |
| **3. Neblina / Alexitimia** | `sinais` inclui `'nao_identifico'` ou `'cabeca_cheia'` OU `rotulo` inclui `'nao_sei_nomear'` | `#7`, `#4` | Tom estritamente exploratório; nunca exigir nomear emoções. |
| **4. Inquietação / Ruminação** | (`sinais` inclui `'inquietacao_fisica'` OU `rotulo` inclui `'inquieto_repetitivo'`) E `(energia ?? 3) >= 3` | `#6`, `#3` | Evitar `#5` (silêncio fechado pode intensificar pensamentos repetitivos). |
| **5. Bateria Crítica / Desligamento** | `(energia !== undefined && energia <= 2)` OU `estadoResposta === 'desligando'` OU `rotulo` inclui `'sem_bateria'` | `#5`, `#8` | Ocultar técnicas com esforço motor (`#3`, `#6`) e exibir texto curto. |
| **6. Desgaste Acumulado** | 3+ registros seguidos (incluindo o atual) com `esforcoMasking >= 3` OU `recuperacao === 'nao'` | `#8`, `#7` | Exibir nota calma sugerindo priorizar descanso e considerar apoio profissional (sem diagnosticar burnout). |

- **Ordenação e Ações do Painel Pós-Registro:** priorizar entre as candidatas aquelas marcadas como `ajudou` anteriormente (exibindo `"você marcou 'Ajudou' antes"`). Exibir frase explicável (`"Como você marcou [gatilhos], estas opções curtas costumam ajudar nesse contexto:"`), botões `[Abrir carta]`, `[Ver toda a biblioteca]` e botão de **igual peso visual** `[Agora não — só voltar ao início]` (princípio JITAI de receptividade/silêncio sem culpa).

---

## 2. Tela 6: `/historico` — Histórico Consciente, Gráfico/Tabela e Resumo para Consulta

- **`<h1>`:** `Meu Histórico e Padrões`
- **Subtítulo:** `Acompanhe suas variações de energia, ambiente e corpo ao longo dos dias. Pausar registros faz parte do uso saudável.`
- **Micro-cartão *Just-in-Time* (1ª visita, `!seenHints.historicoHintDismissed`):**
  `"Este histórico ajuda você a notar tendências no tempo, mas não substitui avaliação profissional. Coincidências entre ambiente e cansaço não provam causa única. Dias sem registro aparecem em branco e nunca são tratados como falha."` + botões `Entendi` e `Abrir Guia completo` (`/ajustes#guia`).
- **Controles:**
  - Filtro de período (`radiogroup`): `Últimos 7 dias` (padrão) · `Últimos 14 dias` · `Todos`.
  - Alternância obrigatória (`radiogroup`): `Ver em gráfico` ↔ `Ver em tabela acessível`.
- **Visualização Longitudinal:**
  - **Modo Gráfico (SVG acessível):** `role="img"` + `aria-label` síntese; série 1 = linha contínua com marcadores circulares para *Bateria/Energia (1–5)*; série 2 = barras suaves tracejadas/hachuradas para *Carga Ambiental (1–5)* (ou *Masking*). **Dias sem registro aparecem como espaço vazio neutro** (jamais queda para zero ou cor vermelha).
  - **Modo Tabela (`<table>` semântica):** `<caption>` descritiva + `<th scope="col">`: `Data e hora | Bateria (1–5) | Ambiente (1–5) | Esforço social (0–4) | Sinais do corpo | Contexto | Precisão`.
- **Síntese Descritiva de Padrões (`HistoryAnalyzer` — regras determinísticas transparentes):**
  1. Coocorrência mais frequente entre sinais corporais e contextos no período.
  2. Top 2–3 sinais corporais + atalho `Usar como sinais de alerta no Plano de Crise` (`/crise?aba=montar`).
  3. Aviso suave (sem vermelho alarmista) se houver 3+ registros seguidos com `esforcoMasking >= 3` ou `recuperacao === 'nao'`.
- **Faixa Fixa Sempre Visível de Ressalva Interpretativa:**
  `"Estes registros mostram padrões pessoais no tempo — não são diagnóstico de autismo, esgotamento profundo (burnout) ou depressão e não substituem acompanhamento médico ou psicológico."`
- **Exportação — Resumo Estruturado para Consulta:**
  - Botões `Copiar resumo para consulta` e `Baixar resumo (.txt)` gerando exatamente a estrutura:
    ```text
    RESUMO DE AUTOPERCEPÇÃO — PERÍODO: {dataInicio} a {dataFim}
    Registros realizados: {totalCheckins} check-ins ({diasSemRegistro} dia(s) sem registro — pausa normal)
    Média de bateria percebida: {mediaEnergia} / 5 | Média de carga ambiental: {mediaAmbiente} / 5
    Sinais corporais mais frequentes: {topSinais}
    Contextos mais associados a carga alta (>= 4): {topContextosCargaAlta}
    Esforço social (masking) alto/exaustivo: {contagemMaskingAlto} registros | Dias sem descompressão: {maxSequenciaSemRecuperacao} seguidos
    Estratégias da biblioteca marcadas como "Ajudou": {estrategiasAjudaram}
    Nota: Relato pessoal de apoio à conversa clínica. Não constitui avaliação diagnóstica.
    ```
- **Timeline Cronológica (cartões, nunca chat):** data/hora, modo, selo de precisão (se diferente de `tempo_real`), resumo em 1 linha + chips, `<details>` ou botão `Ver nota do diário` (texto + player de áudio/demo), botões `Editar` (`/checkin?edit=<id>`) e `Excluir` (barra `role="status"` por 5s com botão `Desfazer`). Estado vazio antipunitivo se 0 registros.

---

## 3. Tela 7: `/biblioteca` — Biblioteca Segura (8 Cartas Multidimensionais)

- **`<h1>`:** `Biblioteca Segura de Autorregulação`
- **Subtítulo:** `Estratégias fisiológicas e sensoriais de baixo risco com indicações e cautelas claras. Experimente primeiro em um dia calmo e converse com um profissional de saúde sempre que puder.`
- **Micro-cartão *Just-in-Time* (1ª visita, `!seenHints.bibliotecaHintDismissed`):**
  `"Cada corpo reage de um jeito — nenhuma estratégia funciona para todas as pessoas nem em todos os dias. Leia sempre o bloco 'Atenção e contraindicações' antes de testar. Este catálogo apoia o cotidiano e não substitui prescrição médica ou psicoterapêutica."`
- **Filtros e Controles:**
  - Banner opcional quando vindo do Check-in + botão `Limpar filtro (ver todas as 8)`.
  - Chips de contexto (`radiogroup`): `Todas (8)` · `Em público` · `Trabalho` · `Em casa` · `Baixa energia` · `Marquei "Ajudou"`.
  - Busca textual com `<label>`: `Buscar por estratégia ou situação`.
  - Seletor rápido de estilo comunicacional (`radiogroup`): `Direto e curto` · `Técnico e sistêmico` · `Tátil e processual` (atualiza todas as cartas ao vivo).
  - Ordenação explicável: cartas com `rating === 'ajudou'` sobem ao topo com selo `Mostrada primeiro porque você marcou "Ajudou" antes`.
- **Bloco Fixo Universal `"E se eu testei e piorou?"` (presente em todas as 8 cartas):**
  `"Pare imediatamente — isso não é falha sua. Apoie os pés no chão, abra os olhos, olhe para um ponto fixo ou beba água. Se houver dor, falta de ar, tontura ou mal-estar persistente, procure um profissional de saúde."`
- **Avaliação pós-uso em cada carta:** `radiogroup` (`Ajudou` · `Neutro` · `Não funcionou para mim`) + botão `Salvar no meu Plano de Crise` (toggle em `crisisPlan.step1CardIds`).
- **Redirecionamento de Estados Paralelos:** clicar em um botão de estado paralelo limpa filtros bloqueantes se necessário, rola até a carta de destino e **move o foco de teclado para o `<h3>` da carta de destino**.

### Catálogo Literal das 8 Cartas

1. **`card-1` — Soltar o Ar Mais Devagar (Respiração em 2 Tempos)**
   - *Duração:* `1 a 2 minutos (3 a 5 ciclos)` | *Contextos:* `em_publico`, `trabalho`, `em_casa`
   - *Direto:* `"Puxe o ar pelo nariz em duas puxadas curtas seguidas. Solte devagar pela boca, bem mais longo que a entrada. Repita 3 vezes."`
   - *Técnico:* `"Faça uma dupla inspiração nasal (enche e completa os alvéolos) seguida de expiração prolongada pela boca por 3 a 5 ciclos. A expiração mais longa estimula o freio parassimpático (vagal) e reduz a frequência cardíaca."`
   - *Tátil:* `"Sinta o ar entrar pelo nariz em dois tempos suaves até o peito expandir, depois deixe o ar sair devagar pela boca como se soprasse uma vela sem apagá-la, soltando os ombros a cada saída."`
   - *Quando ajuda:* início de agitação física ou tensão moderada em qualquer ambiente, de forma totalmente discreta.
   - *Contraindicações:* evitar forçar o fôlego ou prender o ar em casos de asma descompensada ou DPOC (doença pulmonar crônica); interromper se gerar tontura, respiração rápida demais (hiperventilação) ou sensação de "fome de ar" / pânico ao observar a respiração.
   - *Estados paralelos:* `Focar na respiração te deixa ansioso(a)?` → `card-4` | `Prefere descarga física sem focar no ar?` → `card-3`.

2. **`card-2` — Água Fria nos Pulsos ou na Nuca**
   - *Duração:* `30 a 60 segundos` | *Contextos:* `em_publico`, `trabalho`, `em_casa`
   - *Direto:* `"Vá até uma pia. Deixe água fria correr nos pulsos ou passe na nuca por 30 segundos. Enxugue devagar."`
   - *Técnico:* `"Aplique estímulo térmico frio periférico nos pulsos ou nuca por 30 a 60 segundos. O contraste térmico direciona a atenção sensorial e ajuda a modular a ativação autonômica sem recorrer à imersão facial intensa."`
   - *Tátil:* `"Abra a torneira na água fria, coloque a parte interna dos pulsos sob o jato por 30 segundos e perceba a temperatura mudar na pele antes de secar as mãos com calma."`
   - *Quando ajuda:* picos de agitação, sensação de calor ou sobrecarga em ambientes com acesso rápido a pia ou banheiro.
   - *Contraindicações:* evitar em casos de fenômeno de Raynaud (dedos que ficam muito pálidos ou roxos no frio), alergia/urticária ou sensibilidade severa ao frio, feridas/lesões na pele ou aversão tátil intensa à água; evitar imersão facial em água gelada em casos de arritmia ou batimentos cardíacos muito lentos (bradicardia).
   - *Estados paralelos:* `Aversão a frio/molhado ou cautela cardiovascular?` → `card-3` | `Sem acesso a pia agora?` → `card-5`.

3. **`card-3` — Força Suave na Parede ou nas Mãos (Alívio de Tensão)**
   - *Duração:* `1 a 2 minutos` | *Contextos:* `trabalho`, `em_casa`, `em_publico`
   - *Direto:* `"Empurre uma parede com as palmas — ou aperte uma mão contra a outra — por 10 segundos sem prender a respiração. Solte tudo por 15 segundos. Repita 3 vezes."`
   - *Técnico:* `"Execute contração isométrica moderada (empurrar parede ou pressionar palmas) por 10 segundos mantendo respiração livre, seguida de relaxamento de 15 segundos. O input proprioceptivo organiza o sistema sensoriomotor e reduz tensão muscular residual."`
   - *Tátil:* `"Apoie as duas mãos na parede ou pressione as palmas juntas com firmeza confortável por 10 segundos, sentindo os braços firmes enquanto continua respirando, e depois solte os braços pesados ao lado do corpo."`
   - *Quando ajuda:* mandíbula ou ombros rígidos, agitação motora e necessidade de descarga física silenciosa.
   - *Contraindicações:* evitar em caso de lesão articular/muscular ou dor ou inflamação no local; em hipertensão descontrolada, manter esforço leve e nunca prender a respiração durante a contração (para evitar elevação súbita da pressão). Não forçar em esgotamento extremo (desligamento / sem bateria).
   - *Estados paralelos:* `Com dor física ou sem bateria?` → `card-5` | `Prefere apenas organizar a atenção sem esforço físico?` → `card-4`.

4. **`card-4` — Focar em 1 Objeto ou Ponto Parado**
   - *Duração:* `1 a 3 minutos` | *Contextos:* `em_publico`, `trabalho`, `em_casa`, `baixa_energia`
   - *Direto:* `"Segure 1 objeto no bolso ou olhe para 1 único ponto parado. Note 3 detalhes reais dele: cor, temperatura e textura."`
   - *Técnico:* `"Redirecione o foco atencional de sinais internos ambíguos para 1 estímulo externo neutro e previsível (uma textura tátil ou ponto visual fixo), descrevendo 3 atributos concretos para estabilizar a carga cognitiva."`
   - *Tátil:* `"Escolha uma superfície firme ou um objeto pequeno no bolso, passe os dedos devagar percebendo se é liso, áspero, frio ou macio, e mantenha o olhar descansando em uma única cor neutra."`
   - *Quando ajuda:* neblina mental, dificuldade para identificar o que sente (alexitimia), pânico ao observar o próprio corpo ou locais públicos sem saída imediata.
   - *Contraindicações:* em ambientes visualmente caóticos ou muito barulhentos, procurar vários objetos ao redor pode aumentar a sobrecarga — restrinja a técnica a 1 único ponto fixo ou apenas ao toque discreto no bolso.
   - *Estados paralelos:* `Ambiente visualmente saturado demais?` → `card-5` | `Precisa de um contraste físico mais forte?` → `card-2`.

5. **`card-5` — Pausa Curta de Redução Sensorial**
   - *Duração:* `3 a 5 minutos (tempo delimitado)` | *Contextos:* `trabalho`, `em_casa`, `baixa_energia`, `em_publico`
   - *Direto:* `"Saia do estímulo por 3 a 5 minutos. Reduza luz e som (feche os olhos ou use fone/abafador). Não tente resolver nada durante a pausa."`
   - *Técnico:* `"Interrompa temporariamente a entrada de estímulos visuais e auditivos por 3 a 5 minutos delimitados para diminuir a saturação do processamento sensorial e permitir retorno gradual da função executiva."`
   - *Tátil:* `"Encontre um lugar mais quieto, sente-se com os pés apoiados, diminua a luz ou cubra levemente os ouvidos e permita que o ambiente desacelere por 3 minutos sem nenhuma tarefa."`
   - *Quando ajuda:* excesso de luz fluorescente, conversas simultâneas, pós-reunião ou sensação de estar em desligamento / sem bateria.
   - *Contraindicações:* pausas curtas e delimitadas são seguras; porém, isolamento prolongado e recorrente pode agravar pensamentos repetitivos ou episódios depressivos. Evitar locais escuros ou fechados se houver desconforto com claustrofobia ou memórias traumáticas. O uso contínuo de abafadores 24h por dia pode aumentar a sensibilidade ao retirá-los.
   - *Estados paralelos:* `Ficar em silêncio aumenta pensamentos repetitivos ou tristeza?` → `card-6` | `Escuro ou espaço fechado incomodam?` → `card-4`.

6. **`card-6` — Movimento Repetitivo Seguro (Descarregar Inquietação)**
   - *Duração:* `2 a 5 minutos` | *Contextos:* `em_casa`, `trabalho`, `em_publico`
   - *Direto:* `"Faça um movimento repetitivo seguro por 2 a 5 minutos: caminhe em ritmo constante, balance o tronco devagar ou manipule um objeto tátil."`
   - *Técnico:* `"Utilize movimento motor rítmico e previsível (caminhada leve ou autorregulação motora / stimming não lesivo) por 2 a 5 minutos para modular inquietação executiva e interromper ciclos de ruminação cognitiva."`
   - *Tátil:* `"Dê uma volta curta em passos regulares, balançando suavemente no seu ritmo, ou gire um objeto de textura agradável entre os dedos até sentir a inquietação baixar."`
   - *Quando ajuda:* inquietação física (comum em TEA + TDAH), pensamentos repetitivos ou quando ficar parado aumenta a tensão.
   - *Contraindicações:* não forçar movimento em exaustão física severa (desligamento / sem bateria); se houver tontura ou queda de pressão ao levantar, realizar apenas sentado (objeto tátil ou balanço suave); em quadros de agitação acelerada ou fase muito acelerada (hipomania), evitar estímulos que acelerem ainda mais — priorize desaceleração e contato com profissional de saúde.
   - *Estados paralelos:* `Sem bateria física ou com tontura?` → `card-5` | `Sensação de aceleração excessiva?` → `card-1`.

7. **`card-7` — Checagem Básica do Corpo (Água, Fome e Conforto)**
   - *Duração:* `2 minutos` | *Contextos:* `em_casa`, `trabalho`, `em_publico`, `baixa_energia`
   - *Direto:* `"Cheque 5 itens básicos agora: 1) Bebeu água? 2) Está com fome? 3) Precisa ir ao banheiro? 4) Alguma roupa, etiqueta ou temperatura incomoda? 5) Há dor física ou sono atrasado?"`
   - *Técnico:* `"Execute uma varredura de necessidades homeostáticas básicas (hidratação, glicemia/alimentação, eliminação, conforto térmico/tátil e dor). Diferenças interoceptivas podem mascarar sinais físicos simples como mal-estar difuso ou irritabilidade."`
   - *Tátil:* `"Beba alguns goles de água, perceba se o estômago está vazio ou pesado, solte golas/sapatos apertados se puder e observe se existe algum ponto de calor, frio ou dor pedindo cuidado."`
   - *Quando ajuda:* irritabilidade súbita sem causa aparente, cabeça nebulosa ou quando marcou "Não consigo identificar agora".
   - *Contraindicações:* respeite sua seletividade alimentar (não force alimentos aversivos — prefira um alimento seguro) e eventuais restrições médicas individuais (controle hídrico ou dietas prescritas). Dor persistente ou mal-estar físico recorrente exige avaliação médica.
   - *Estados paralelos:* `Tudo básico está ok, mas a neblina continua?` → `card-4` | `Percebeu exaustão acumulada?` → `card-8`.

8. **`card-8` — Tempo Sem Exigência Social (Recarregar Bateria)**
   - *Duração:* `10 a 15 minutos` | *Contextos:* `em_casa`, `baixa_energia`
   - *Direto:* `"Tire 10 a 15 minutos sem obrigações sociais. Silencie notificações, vista algo confortável e fique apenas em uma atividade previsível de baixo esforço (ou em repouso)."`
   - *Técnico:* `"Reserve um bloco protegido de 10 a 15 minutos com demanda social zero (sem camuflagem/masking e sem troca de contexto) para interromper o acúmulo de dívida energética pós-interação, utilizando repouso ou interesse previsível de baixa exigência executiva."`
   - *Tátil:* `"Troque para roupas confortáveis, reduza a iluminação, deixe o celular no Modo Pausa e escolha uma única atividade calma que você já conhece bem — sem precisar responder ninguém nesse intervalo."`
   - *Quando ajuda:* ao chegar em casa após um dia de alto esforço social (masking), com bateria crítica ou após 3+ dias seguidos sem tempo de recuperação.
   - *Contraindicações:* blocos delimitados de recuperação sem demanda social protegem contra esgotamento; contudo, isolar-se por muitos dias seguidos junto com desânimo profundo ou falta de esperança pode indicar quadro depressivo e merece conversa com um profissional de saúde.
   - *Estados paralelos:* `Não está em casa / sem espaço privado agora?` → `card-5` | `Parar sozinho está disparando pensamentos repetitivos?` → `card-6`.
