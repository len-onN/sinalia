import { CheckinRecord, SinaliaAppState } from '../entities/AppState';

function buildPastIsoTimestamp(now: Date, daysAgo: number, hour: number, minute: number): string {
  if (daysAgo === 0) {
    return now.toISOString();
  }
  const date = new Date(now.getTime());
  date.setDate(date.getDate() - daysAgo);
  date.setHours(hour, minute, 0, 0);
  return date.toISOString();
}

/**
 * Gera os dados iniciais da persona demonstrativa Alex (29 anos, escritório híbrido + curso noturno).
 * Os check-ins são ordenados do registro mais recente para o mais antigo em ISO 8601,
 * preservando o dia `now - 4 dias` em branco para demonstrar lacuna neutra sem punição.
 */
export function createAlexDemoSeed(now: Date = new Date()): SinaliaAppState {
  const isoNow = now.toISOString();

  const checkins: CheckinRecord[] = [
    {
      id: 'chk-alex-01',
      timestamp: buildPastIsoTimestamp(now, 0, 18, 30),
      mode: 'corpo_ambiente',
      energia: 2,
      cargaSensorial: 5,
      sinaisCorporais: ['mandibula_tensa', 'cabeca_cheia', 'ombros_rigidos'],
      contexto: ['luz_forte', 'interacao_social', 'trabalho_estudo'],
      esforcoMasking: 4,
      estadoResposta: 'agitado',
      recuperacao: 'nao',
      notaTexto:
        'Três reuniões seguidas sob luz fluorescente no escritório; difícil manter contato visual no fim da tarde.',
      seloPrecisao: 'tempo_real',
    },
    {
      id: 'chk-alex-02',
      timestamp: buildPastIsoTimestamp(now, 1, 21, 15),
      mode: 'energia_masking',
      energia: 2,
      cargaSensorial: 4,
      sinaisCorporais: ['mandibula_tensa', 'cabeca_cheia', 'fadiga_ocular'],
      contexto: ['luz_forte', 'interacao_social', 'trabalho_estudo'],
      esforcoMasking: 4,
      estadoResposta: 'desligando',
      recuperacao: 'nao',
      notaTexto:
        'Volta do curso noturno com sala cheia e projetor forte. Cheguei em casa sem conseguir responder mensagens.',
      seloPrecisao: 'tempo_real',
    },
    {
      id: 'chk-alex-03',
      timestamp: buildPastIsoTimestamp(now, 2, 17, 40),
      mode: 'corpo_ambiente',
      energia: 2,
      cargaSensorial: 4,
      sinaisCorporais: ['mandibula_tensa', 'tensao_pescoco'],
      contexto: ['trabalho_estudo', 'interacao_social', 'ruido_continuo'],
      esforcoMasking: 3,
      estadoResposta: 'agitado',
      recuperacao: 'nao',
      notaTexto:
        'Dia híbrido com alinhamento em sala aberta e barulho de ar-condicionado. Usei pausa na parede por 2 minutos.',
      seloPrecisao: 'tempo_real',
    },
    {
      id: 'chk-alex-04',
      timestamp: buildPastIsoTimestamp(now, 3, 20, 10),
      mode: 'corpo_ambiente',
      energia: 3,
      cargaSensorial: 3,
      sinaisCorporais: ['cabeca_cheia'],
      contexto: ['trabalho_estudo'],
      esforcoMasking: 2,
      estadoResposta: 'estavel',
      recuperacao: 'pouco',
      notaTexto:
        'Trabalho remoto pela manhã ajudou, mas a revisão da noite no curso ainda deixou a cabeça pesada.',
      seloPrecisao: 'tempo_real',
    },
    // Dia `now - 4 dias` mantido intencionalmente sem registro (lacuna neutra — pausa normal).
    {
      id: 'chk-alex-05',
      timestamp: buildPastIsoTimestamp(now, 5, 19, 20),
      mode: 'energia_masking',
      energia: 3,
      cargaSensorial: 3,
      sinaisCorporais: ['mandibula_tensa'],
      contexto: ['interacao_social', 'trabalho_estudo'],
      esforcoMasking: 2,
      estadoResposta: 'estavel',
      recuperacao: 'pouco',
      notaTexto:
        'Registro feito depois da aula prática em grupo; deu para recuperar um pouco ao jantar em silêncio.',
      seloPrecisao: 'memoria',
    },
    {
      id: 'chk-alex-06',
      timestamp: buildPastIsoTimestamp(now, 6, 15, 50),
      mode: 'relampago',
      energia: 4,
      cargaSensorial: 2,
      sinaisCorporais: ['respiracao_calma'],
      contexto: ['ambiente_domestico'],
      esforcoMasking: 1,
      estadoResposta: 'estavel',
      recuperacao: 'sim',
      notaTexto: 'Fim de semana em casa com iluminação baixa e sem compromissos externos.',
      seloPrecisao: 'tempo_real',
    },
  ];

  return {
    version: 1,
    session: {
      mode: 'offline_local',
      displayName: 'Alex',
      pronouns: 'ele/dele',
      sharedDevice: false,
      lastActiveAt: isoNow,
    },
    preferences: {
      fontSize: 'normal',
      theme: 'soft',
      reducedMotion: false,
      communicationStyle: 'direto',
      pauseModeActive: false,
      remindersEnabled: false,
      safeWindows: [
        { start: '12:30', end: '13:00' },
        { start: '20:00', end: '21:00' },
      ],
    },
    onboarding: {
      completed: true,
      skipped: false,
      selectedNeeds: ['masking', 'body_first', 'sensory'],
      recommendedCheckinMode: 'corpo_ambiente',
      transitionNotice:
        'Destacamos o check-in Corpo & Ambiente e a Biblioteca Segura com base nas suas escolhas iniciais.',
    },
    checkins,
    libraryFeedback: {
      'card-3': {
        rating: 'ajudou',
        helpfulCount: 2,
        contextsHelpful: ['trabalho'],
        savedInCrisis: true,
      },
      'card-5': {
        rating: 'ajudou',
        helpfulCount: 1,
        contextsHelpful: ['trabalho', 'baixa_energia'],
        savedInCrisis: true,
      },
    },
    preferenceCards: [
      {
        id: 'pref-restaurante',
        titulo: 'Restaurante — Seletividade alimentar',
        categoria: 'alimentacao',
        origem: 'modelo',
        mencionarAutismo: false,
        tom: 'cordial',
        preferenciasMarcadas: [
          'Molhos e temperos servidos à parte',
          'Mesa mais silenciosa, longe da cozinha ou caixas de som',
          'Avisar antes caso falte algum ingrediente do prato',
        ],
        gatilhosEvitar: [
          'Misturar texturas ou molhos direto no prato sem avisar',
          'Substituições surpresa de acompanhamento',
        ],
        notaLivre: 'Prefiro confirmar o pedido por escrito ou apontando no cardápio.',
        mensagemFinalEditada:
          'Olá! Para tornar minha refeição confortável, gostaria de pedir os molhos servidos à parte e sem substituições surpresa de ingredientes. Se possível, prefiro uma mesa mais silenciosa e longe de caixas de som. Obrigado pela atenção.',
        fixadoNaHome: true,
      },
      {
        id: 'pref-barbearia',
        titulo: 'Barbearia / Salão',
        categoria: 'estetica',
        origem: 'modelo',
        mencionarAutismo: true,
        tom: 'cordial',
        preferenciasMarcadas: [
          'Conversa mínima durante o atendimento',
          'Avisar antes de ligar máquina ou secador perto do ouvido',
          'Finalizar sem sprays, géis ou perfumes de cheiro forte',
        ],
        gatilhosEvitar: [
          'Toques rápidos ou inesperados na cabeça e no pescoço',
          'Produtos com fragrância intensa ou borrifador direto no rosto',
        ],
        notaLivre: 'Posso usar fone ou tampão auricular enquanto não estiver cortando ao redor da orelha.',
        mensagemFinalEditada:
          'Olá! Sou uma pessoa autista e tenho sensibilidade a sons e cheiros. Durante o corte, prefiro conversa mínima, que me avise antes de ligar a máquina ou o secador perto do ouvido e finalizar sem produtos com cheiro forte. Agradeço muito pelo cuidado.',
        fixadoNaHome: true,
      },
      {
        id: 'pref-trabalho',
        titulo: 'Trabalho e Reuniões',
        categoria: 'trabalho',
        origem: 'modelo',
        mencionarAutismo: false,
        tom: 'direto',
        preferenciasMarcadas: [
          'Receber pauta ou tópicos por escrito antes da reunião',
          'Manter câmera desligada quando houver fadiga visual',
          'Registrar decisões e prazos em resumo escrito após a conversa',
        ],
        gatilhosEvitar: [
          'Chamadas de voz ou vídeo sem aviso prévio',
          'Múltiplas pessoas falando ao mesmo tempo sem moderação',
        ],
        notaLivre: 'Consigo responder com mais clareza por texto do que em interrupções imediatas.',
        mensagemFinalEditada:
          'Para manter nossa comunicação objetiva e produtiva, peço que me enviem a pauta prévia por escrito antes das reuniões e o resumo dos combinados em texto ao final. Em momentos de fadiga visual, posso participar com a câmera desligada mantendo atenção total pelo áudio e chat.',
        fixadoNaHome: false,
      },
    ],
    crisisPlan: {
      publicToken: 'demo',
      tokenActive: true,
      contextHeader: 'Plano de Apoio em Sobrecarga Sensorial',
      displayName: 'Alex',
      pronouns: 'ele/dele',
      warningSigns: [
        'Mandíbula ou ombros tensos',
        'Cabeça "cheia" ou nebulosa',
        'Dificuldade para falar',
        'Luz forte',
      ],
      step1CardIds: ['card-3', 'card-5'],
      trustedContacts: [
        {
          name: 'Marina',
          relation: 'Irmã',
          phone: '+5511998765432',
        },
      ],
      supportMessage:
        'Estou em sobrecarga sensorial agora e não consigo falar por voz. Preciso de apoio para sair daqui ou ficar em silêncio.',
      whatHelps: [
        'Falar baixo, devagar e uma frase por vez',
        'Ajudar a ir para um local silencioso e com pouca luz',
        'Dar espaço físico e aguardar minha resposta por texto ou gesto',
        'Oferecer água se eu sinalizar que aceito',
      ],
      whatToAvoid: [
        'Não me tocar nem segurar sem avisar antes',
        'Não fazer várias perguntas ao mesmo tempo',
        'Não exigir contato visual nem resposta por voz',
        'Não juntar várias pessoas ao meu redor',
      ],
      medicalAlerts: 'Asma leve (bombinha na mochila). Sem alergias medicamentosas conhecidas.',
      updatedAt: isoNow,
    },
    lexiconOverrides: {},
    seenHints: {
      historicoHintDismissed: false,
      bibliotecaHintDismissed: false,
    },
  };
}

/**
 * Gera um estado inicial vazio para quando o usuário apaga os dados locais deste navegador.
 */
export function createEmptyAppState(now: Date = new Date()): SinaliaAppState {
  const isoNow = now.toISOString();

  return {
    version: 1,
    session: {
      mode: 'offline_local',
      displayName: '',
      sharedDevice: false,
      lastActiveAt: isoNow,
    },
    preferences: {
      fontSize: 'normal',
      theme: 'soft',
      reducedMotion: false,
      communicationStyle: 'direto',
      pauseModeActive: false,
      remindersEnabled: false,
      safeWindows: [],
    },
    onboarding: {
      completed: false,
      skipped: false,
      selectedNeeds: [],
      recommendedCheckinMode: 'corpo_ambiente',
    },
    checkins: [],
    libraryFeedback: {},
    preferenceCards: [],
    crisisPlan: {
      publicToken: 'demo',
      tokenActive: false,
      contextHeader: '',
      displayName: '',
      warningSigns: [],
      step1CardIds: [],
      trustedContacts: [],
      supportMessage: '',
      whatHelps: [],
      whatToAvoid: [],
      medicalAlerts: '',
      updatedAt: isoNow,
    },
    lexiconOverrides: {},
    seenHints: {
      historicoHintDismissed: false,
      bibliotecaHintDismissed: false,
    },
  };
}
