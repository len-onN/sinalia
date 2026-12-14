import { describe, expect, it } from 'vitest';
import { CardMessageBuilder } from './CardMessageBuilder';

describe('CardMessageBuilder', () => {
  it('gera mensagem cordial sem mencionar autismo por padrão', () => {
    const message = CardMessageBuilder.build({
      tom: 'cordial',
      mencionarAutismo: false,
      preferenciasMarcadas: [
        'Ingredientes servidos separados (sem molho por cima)',
        'Mesa mais afastada de caixas de som',
      ],
      gatilhosEvitar: ['Música muito alta perto da mesa'],
      notaLivre: 'Prefiro apontar o pedido no cardápio.',
    });

    expect(message).toContain('Olá! Estas preferências ajudam');
    expect(message).not.toContain('Sou uma pessoa autista');
    expect(message).toContain('O que ajuda:');
    expect(message).toContain('• Ingredientes servidos separados (sem molho por cima)');
    expect(message).toContain('Por favor, evite:');
    expect(message).toContain('• Música muito alta perto da mesa');
    expect(message).toContain('Observação: Prefiro apontar o pedido no cardápio.');
    expect(message).toContain('Obrigado(a) pela compreensão!');
  });

  it('inclui prefixo respeitoso de autismo quando mencionarAutismo é true no tom cordial', () => {
    const message = CardMessageBuilder.build({
      tom: 'cordial',
      mencionarAutismo: true,
      preferenciasMarcadas: ['Atendimento silencioso'],
      gatilhosEvitar: [],
    });

    expect(message).toContain('Olá! Sou uma pessoa autista e');
    expect(message).toContain('• Atendimento silencioso');
    expect(message).not.toContain('Por favor, evite:');
    expect(message).toContain('Obrigado(a) pela compreensão!');
  });

  it('gera mensagem direta e curta sem saudação longa nem despedida', () => {
    const message = CardMessageBuilder.build({
      tom: 'direto',
      mencionarAutismo: false,
      preferenciasMarcadas: ['Pauta por escrito antes da reunião'],
      gatilhosEvitar: ['Chamadas de voz sem aviso prévio'],
    });

    expect(message).toContain('Minhas preferências para este momento:');
    expect(message).toContain('Ajuda:\n• Pauta por escrito antes da reunião');
    expect(message).toContain('Evitar:\n• Chamadas de voz sem aviso prévio');
    expect(message).not.toContain('Olá!');
    expect(message).not.toContain('Obrigado(a)');
  });

  it('inclui abertura de autismo no tom direto quando ativado', () => {
    const message = CardMessageBuilder.build({
      tom: 'direto',
      mencionarAutismo: true,
      preferenciasMarcadas: ['Instruções objetivas em tópicos'],
      gatilhosEvitar: [],
      notaLivre: 'Posso usar abafador durante atividades individuais.',
    });

    expect(message.startsWith('Sou uma pessoa autista e')).toBe(true);
    expect(message).toContain('• Instruções objetivas em tópicos');
    expect(message).toContain('Nota: Posso usar abafador durante atividades individuais.');
  });

  it('remove espaços extras, itens vazios e duplicados de forma determinística', () => {
    const message = CardMessageBuilder.build({
      tom: 'direto',
      mencionarAutismo: false,
      preferenciasMarcadas: ['  Luz suave  ', '', 'luz suave', 'Pausa rápida'],
      gatilhosEvitar: ['   ', 'Barulho alto', 'barulho alto'],
    });

    expect(message.match(/Luz suave/gi)?.length).toBe(1);
    expect(message.match(/Barulho alto/gi)?.length).toBe(1);
    expect(message).toContain('• Pausa rápida');
  });

  it('fornece texto seguro mesmo quando nenhum chip ou nota foi preenchido', () => {
    const cordial = CardMessageBuilder.build({
      tom: 'cordial',
      mencionarAutismo: false,
      preferenciasMarcadas: [],
      gatilhosEvitar: [],
    });
    const diretoAutismo = CardMessageBuilder.build({
      tom: 'direto',
      mencionarAutismo: true,
      preferenciasMarcadas: [],
      gatilhosEvitar: [],
    });

    expect(cordial).toContain('Olá!');
    expect(cordial).not.toContain('autista');
    expect(diretoAutismo).toContain('Sou uma pessoa autista e');
  });
});
