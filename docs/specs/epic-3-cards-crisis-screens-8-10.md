# Especificação Funcional — Épico 3: Cartões de Preferências, Plano de Crise, 5 Camadas de Contingência e Rota Pública (Telas 8, 9 e 10)

Este arquivo concentra **100% dos requisitos das Telas 8, 9 e 10**, incluindo os 7 modelos completos de cartões, as 5 camadas físicas/digitais de contingência e o isolamento LGPD da página do QR Code.

---

## 1. Tela 8: `/cartoes` — Cartões de Preferências e Acomodações

- **`<h1>`:** `Cartões de Preferências e Acomodações`
- **Subtítulo:** `Salve avisos curtos para ambientes do dia a dia. Você escolhe se quer mencionar autismo ou apenas informar suas preferências de conforto.`

### 1.1 Seção A (`<h2>`): `Meus Cartões`
- Inicia com os 3 cartões da persona Alex. Estado vazio leve com botão de rolagem suave aos modelos caso o usuário apague todos.
- **Ações primárias em cada cartão (`>= 48px`, ícone + texto):**
  1. `Copiar texto` → clipboard + anúncio `aria-live="polite"` `"Mensagem copiada"`.
  2. `Compartilhar` → `navigator.share` com fallback automático para copiar no desktop.
  3. `Mostrar na tela` → abre **Modo Balcão (sem internet)** (100% da tela, contraste `>= 7:1`, fonte `>= 1.5rem`, blocos curtos legíveis em 5s, fecha com botão `Fechar` ou tecla `Esc` devolvendo foco ao botão de origem).
- **Ações secundárias:** `Fixar na Home` (`aria-pressed`), `Editar`, `Duplicar` e `Excluir` (com barra `Desfazer` por 5s).

### 1.2 Seção B (`<h2>`): `Modelos Sugeridos e Criação Livre` (Grade de 8 blocos: 7 modelos + `+ Criar meu cartão do zero`)
1. **Restaurante e Alimentação (`alimentacao`):**
   - *O que ajuda:* `Ingredientes servidos separados (sem molho por cima)` · `Aviso sobre texturas, temperos ou itens misturados` · `Mesa mais afastada de caixas de som ou passagem` · `Fazer o pedido por escrito / apontando no cardápio sem pressa` · `Luz mais suave, se houver opção`
   - *Evitar / gatilhos:* `Misturar alimentos no mesmo prato sem avisar` · `Música muito alta perto da mesa` · `Cheiros muito fortes de tempero ou fumaça`
   - *Texto base (Cordial, sem autismo):* `"Olá! Tenho sensibilidade a texturas e mistura de alimentos. Ajuda muito se os ingredientes do prato puderem vir separados (sem molho por cima) e, se possível, uma mesa mais afastada das caixas de som. Obrigado(a)!"`
2. **Salão de Beleza e Barbearia (`estetica`):**
   - *O que ajuda:* `Atendimento silencioso (sem conversa paralela)` · `Aviso prévio antes de ligar máquinas, secador ou iniciar o toque` · `Ajuste gradual da temperatura da água` · `Instruções e perguntas diretas sobre o corte` · `Pausa rápida de 1 minuto, se precisar`
   - *Evitar:* `Ligar máquina ou secador de surpresa perto do ouvido` · `Tocar cabeça ou ombros sem avisar` · `Perfumes ou sprays muito fortes`
   - *Texto base:* `"Oi! Para um atendimento mais confortável para mim: prefiro um corte mais silencioso (sem conversa paralela), peço que avise antes de ligar a máquina ou ajustar a água, e gosto de perguntas diretas. Valeu!"`
3. **Consultas, Exames e Saúde (`saude` — inspirado no AHAT):**
   - *O que ajuda:* `Receber orientações, doses e próximos passos por escrito` · `Aviso prévio antes de toques físicos, aparelhos gelados ou coleta` · `Aguardar em área mais calma ou receber aviso por mensagem na hora de entrar` · `Alguns segundos extras para processar e responder às perguntas` · `Entrar com acompanhante de confiança, se eu escolher`
   - *Evitar:* `Perguntas múltiplas feitas todas de uma vez` · `Luz forte direta no rosto sem aviso` · `Procedimentos físicos sem explicação prévia do passo a passo`
   - *Texto base:* `"Olá! Para facilitar minha consulta: funciona melhor receber instruções importantes por escrito, ter um breve aviso antes de toques ou exames e contar com alguns segundos extras para responder às perguntas. Obrigado(a)!"`
4. **Trabalho e Reuniões (`trabalho`):**
   - *O que ajuda:* `Pauta e objetivo enviados por escrito antes da reunião` · `Preferência por mensagem objetiva em vez de ligações inesperadas` · `Câmera opcional em reuniões longas, quando possível` · `Combinados claros de prazo e critério de entrega` · `Pequenas pausas entre blocos extensos de conversa`
   - *Evitar:* `Chamadas de voz/vídeo sem aviso prévio` · `Instruções vagas com indiretas ou mensagens nas entrelinhas` · `Interrupções constantes durante tarefas de foco profundo`
   - *Texto base (Direto):* `"Para trabalharmos melhor juntos: rendo muito mais com pautas curtas antes das reuniões, demandas alinhadas por escrito com prazos claros e aviso prévio antes de chamadas de voz."`
5. **Educação, Cursos e Provas (`educacao`):**
   - *O que ajuda:* `Perguntas e instruções diretas, sem pegadinhas e divididas em etapas claras` · `Aviso prévio de mudanças de cronograma, sala ou atividade` · `Uso de abafador ou fone de proteção auditiva em tarefas individuais, quando permitido` · `Opção de entrega escrita ou apresentação combinada com antecedência` · `Material de apoio disponibilizado antes da aula`
   - *Evitar:* `Mudanças de última hora sem aviso` · `Dinâmicas de grupo improvisadas sem regras claras` · `Ambiguidade ou pegadinhas em enunciados`
   - *Texto base:* `"Para meu melhor aproveitamento nas aulas: instruções objetivas em tópicos, aviso prévio de mudanças de atividade e possibilidade de usar proteção auditiva em tarefas individuais ajudam bastante."`
6. **Comunicação, Convivência e Encontros (`geral`):**
   - *O que ajuda:* `Fala direta e literal (sem ironia, indiretas ou mensagens nas entrelinhas)` · `Alguns segundos de pausa para processar antes de responder` · `Contato visual não obrigatório (continuo ouvindo normalmente)` · `Aviso prévio antes de abraços ou toque físico` · `Combinar um tempo aproximado de encontro e poder ir embora quando cansar sem climão` · `Escolher ambientes mais calmos para conversar`
   - *Evitar:* `Interpretar minha objetividade ou silêncio como grosseria` · `Abraços ou toques repentinos` · `Encontros longos em locais muito barulhentos sem opção de pausa`
   - *Texto base:* `"Um aviso breve de convivência: posso falar de forma mais direta ou precisar de alguns segundos para responder — não é pressa nem falta de educação. Também ajuda combinar um tempo aproximado para o encontro e avisar antes de abraços."`
7. **Viagens e Dormir Fora (`viagem`):**
   - *O que ajuda:* `Pequenos intervalos sozinho(a) no quarto (20–30 min) para recarregar energia sem que seja desânimo` · `Ambiente mais escuro e silencioso para dormir (cortina que bloqueia a luz / blackout ou quarto afastado de ruído)` · `Aviso prévio se o roteiro ou horário dos passeios mudar` · `Flexibilidade com horários ou escolhas de refeição`
   - *Evitar:* `Roteiros sem nenhuma pausa de descompressão` · `Luzes acesas ou som alto no horário de dormir` · `Cheiros intensos de aromatizadores ou produtos no quarto`
   - *Texto base:* `"Para aproveitarmos bem a viagem/estadia: às vezes preciso de uns 20 a 30 minutos quieto(a) no quarto para recarregar energia — não é desânimo nem chateação. Também ajuda bastante avisar se os planos mudarem e ter um ambiente mais escuro e silencioso para dormir."`

### 1.3 Seção C — Construtor de Cartão em 4 Blocos (`CardMessageBuilder`)
1. Identificação (`Nome do cartão` + categoria).
2. Chips `O que ajuda` + `O que evitar / gatilhos` (`>= 48px`, `✓` + borda + `aria-checked`) + campo `+ Adicionar item próprio`.
3. Privacidade e Tom: Switch `Mencionar autismo no texto?` (Não por padrão; quando Sim, prefixa respeitosamente `"Sou uma pessoa autista e..."`) + `radiogroup` Tom (`Cordial` vs. `Direto e curto`).
4. `<textarea>` com rótulo explícito `Texto final do cartão (você pode editar livremente)` preenchido dinamicamente pelo `CardMessageBuilder`, checkbox `Fixar na tela inicial (Home)`, botões `Salvar cartão` e `Cancelar`.

---

## 2. Tela 9: `/crise` — Crise Agora + Montar na Calma + 5 Camadas de Contingência

- **`<h1>`:** `Apoio em Crise e Contingência`
- **Abas (`role="tablist"`):** `Crise Agora` (padrão) · `Montar na Calma e Materiais Portáteis` (suporta `?aba=montar`).

### 2.1 Aba 1: `Crise Agora` (Contraste AAA `>= 7:1` · Alvos `>= 56×56 px` · Zero Digitação · Sem Navegação Secundária)
- **Faixa Superior Fixa:**
  - `Sair do Modo Crise` (volta à Home `/`).
  - Destaque: `Mostrar Cartão na Tela (sem internet)` → abre **Camada 4** imediatamente.
  - Salto direto sem bloqueio: `Estou em risco físico / Preciso de emergência agora` → rola e move foco direto ao **Degrau 3**.
- **Degrau 1 (`<h2>`): `Contenção Autônoma (O que posso fazer agora)`:**
  - Exibe as 2–3 cartas de `crisisPlan.step1CardIds` (fallback seguro se vazio: `card-5` e `card-4`), **forçadas para o estilo `Direto e curto`**.
  - `Temporizador visual calmo (3 min)`: barra de progresso contínua e silenciosa (zero som, zero números piscando; anuncia em `aria-live` apenas início e conclusão), botões `Pausar` e `Encerrar`.
- **Degrau 2 (`<h2>`): `Acionar Minha Rede de Apoio (1 toque)`:**
  - Para cada contato (`Marina — Irmã`): botões `>= 56px` `Enviar mensagem pronta` (WhatsApp URL / `navigator.share` com `supportMessage`) e `Ligar agora` (`tel:`).
- **Degrau 3 (`<h2>`): `Emergência Real e Serviços Públicos`:**
  - `SAMU 192` (`tel:192`) — `"Risco médico, desmaio, convulsão, falta de ar ou ferimento."`
  - `Bombeiros 193` (`tel:193`) — `"Acidentes ou risco físico imediato."`
  - `CVV 188 — Apoio Emocional 24h`: dois botões de igual destaque — `Ligar 188` (`tel:188`) e `Abrir Chat por texto (cvv.org.br)` (`https://cvv.org.br/chat/` em nova aba).
  - `Localizar UPA ou CAPS mais próximos` (busca de mapa + nota clínica literal: `"Prontos-socorros costumam ter luz intensa e barulho alto; priorize esse canal quando houver risco físico, médico ou crise aguda que não cede com acolhimento."`).

### 2.2 Aba 2: `Montar na Calma e Materiais Portáteis` (Salvamento Modular)
- **Bloco 1 — Meus sinais de alerta:** chips sugeridos dos sinais mais marcados nos check-ins + campo livre.
- **Bloco 2 — Cartões do Degrau 1:** seleção de 2 a 3 estratégias da Biblioteca Segura.
- **Bloco 3 — Rede de apoio:** até 2 contatos (nome, vínculo, telefone) + edição da mensagem pronta.
- **Bloco 4 — Dados do Cartão Portátil e Página Pública:** primeiro nome/nome social + pronomes opcionais, chips editáveis `O que AJUDA agora` e `O que EVITAR`, campo opcional `Alertas médicos críticos` com aviso `"Não inclua endereço residencial nem CPF."`
- **Bloco 5 — Central das 5 Camadas de Contingência e Controle do Token:**
  1. **Camada 1 — Documento Físico Autossuficiente (`Imprimir / Salvar PDF físico` via `@media print`):** folha A4 pronta para recorte contendo **(a) Cartão Rígido Frente e Verso** (formato cartão de crédito para cordão de girassol/CIPTEA: frente legível em 5s com instruções *Low-Arousal* + telefone por extenso; verso com QR Code + link curto digitável + dica de plastificação fosca) e **(b) Folheto Dobrável de Bolso ("sanfoninha")** 100% analógico com acolhimento, o que evitar, alertas médicos e mini quadro físico `SIM / NÃO / PRECISO SAIR / ÁGUA` para apontar em mutismo.
  2. **Camada 2 — Imagem para Tela de Bloqueio (`Baixar Tela de Bloqueio (PNG)` via `LockScreenExporter` HTML5 Canvas):** gera PNG vertical (`1080×1920`) em alto contraste com aviso de sobrecarga/mutismo, 3 ações imediatas, telefone de confiança grande e link curto.
  3. **Camada 3 — Link Curto Digitável + Envio Preventivo:** botões `Copiar link direto` e `Enviar meu link antes` (`${window.location.origin}/crise/${crisisPlan.publicToken}`).
  4. **Camada 4 — Cartão Digital no App (sem internet) (`Mostrar Cartão na Tela`):** tela cheia `>= 7:1` com instruções de apoio + **3 botões grandes interativos (`SIM` · `NÃO` · `PRECISO SAIR DAQUI`)** que ampliam a resposta escolhida na tela para terceiros lerem e anunciam via `aria-live="assertive"`.
  5. **Camada 5 — QR Code Otimizado de Baixa Densidade (`qrcode.react`):** URL curta, correção `M`, zero logo no centro, margem branca (*quiet zone*) preservada, `role="img"` + `aria-label` descritivo e legenda `"Aponte a câmera aqui — ou digite o endereço abaixo"`.
  - **Controle de Privacidade do Token:** botões `Visualizar minha página pública` (`/crise/${publicToken}`) e `Revogar link/QR atual e gerar novo` (modal/confirmação clara; permite também simular visualização do estado revogado).

---

## 3. Tela 10: `/crise/demo` e `/crise/:token` — Página Pública Isolada (Sem Login)

- **Layout:** coluna única limpa, **sem barra de navegação do aplicativo**, contraste `>= 7:1`, carregamento instantâneo, ampliação até 400% sem quebra.
- **`<h1>`:** `Apoio em Sobrecarga — Como me ajudar agora`
- **Regra de Resolução de Token no Protótipo:**
  - Se `:token === crisisPlan.publicToken && crisisPlan.tokenActive` (ou rota `/crise/demo` com token ativo em dispositivos externos usando fallback seguro da Persona Alex), exibir o cartão público ativo.
  - Se o token estiver revogado (`!tokenActive`) ou não corresponder ao token ativo nem a `'demo'` ativo: exibir **Estado de Token Revogado** calmo sem vazar dados (`"Este cartão de apoio não está mais ativo. Se alguém ao seu lado precisar de ajuda imediata em risco físico ou médico, ligue para o SAMU 192 ou Bombeiros 193."` + botões diretos `SAMU 192` e `Bombeiros 193`).
- **Blocos Obrigatórios (*Low-Arousal*):**
  1. Cabeçalho de contexto: `"Estou passando por uma sobrecarga sensorial ou esgotamento (sou autista). Posso não conseguir falar agora, mas geralmente consigo ouvir ou ler."`
  2. `<h2> O que AJUDA agora`:
     - `Fale devagar, em tom baixo e com frases curtas.`
     - `Se possível, ajude a reduzir barulho, luz forte ou aglomeração ao redor.`
     - `Dê tempo e espaço físico confortável — não precisa me apressar.`
     - `Se eu estiver tentando escrever ou mostrar o celular, aguarde com calma.`
  3. `<h2> O que EVITAR`:
     - `Não grite, não faça várias perguntas ao mesmo tempo e não me cerque em grupo.`
     - `Não me toque nem me segure sem avisar antes (salvo risco físico imediato, como atravessar uma rua).`
     - `Não exija contato visual nem explicações longas agora.`
  4. `<h2> Como se comunicar comigo agora`:
     `"Faça perguntas curtas de SIM ou NÃO para eu responder com a cabeça ou apontando. Exemplos: 'Você quer sentar em um lugar mais quieto?', 'Quer que eu ligue para seu contato?', 'Quer água?'"`
  5. Campos opcionais do titular (apenas se preenchidos): Identificação (`Nome: Alex · ele/dele`), Contato(s) de confiança com botão amplo `Ligar para Marina (Irmã)` (`tel:` com `aria-label` completo + número escrito por extenso) e `Alertas médicos críticos`.
  6. `<h2> Quando chamar o SAMU 192`:
     `"Crises sensoriais costumam passar com silêncio e tempo. Ligue imediatamente para o SAMU (192) se houver desmaio, convulsão, dificuldade para respirar, ferimento ou risco físico imediato."` + botão `Ligar SAMU 192` (`tel:192`).
  7. Rodapé de limite e privacidade LGPD:
     `"Página de apoio à comunicação criada pelo próprio titular. Não contém dados de histórico nem substitui atendimento médico de emergência."`
- **Exclusão Estrutural LGPD:** esta view **jamais** importa ou lê `checkins`, `preferenceCards`, notas de diário ou áudios.
