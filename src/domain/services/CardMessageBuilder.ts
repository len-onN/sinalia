export interface CardMessageInput {
  tom: 'cordial' | 'direto';
  mencionarAutismo: boolean;
  preferenciasMarcadas: readonly string[];
  gatilhosEvitar: readonly string[];
  notaLivre?: string;
}

function sanitizeItems(items: readonly string[]): string[] {
  const seen = new Set<string>();
  const result: string[] = [];

  for (const raw of items) {
    const cleaned = raw.trim();
    if (!cleaned) {
      continue;
    }
    const key = cleaned.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      result.push(cleaned);
    }
  }

  return result;
}

function formatBullets(items: readonly string[]): string {
  return items.map((item) => `• ${item}`).join('\n');
}

export class CardMessageBuilder {
  static build(input: CardMessageInput): string {
    const preferencias = sanitizeItems(input.preferenciasMarcadas);
    const evitar = sanitizeItems(input.gatilhosEvitar);
    const nota = input.notaLivre?.trim() ?? '';

    const hasDetails =
      preferencias.length > 0 || evitar.length > 0 || nota.length > 0;

    if (!hasDetails) {
      if (input.tom === 'cordial') {
        return input.mencionarAutismo
          ? 'Olá! Sou uma pessoa autista e agradeço por respeitar meu ritmo e conforto neste momento. Obrigado(a)!'
          : 'Olá! Agradeço por respeitar meu ritmo e conforto neste momento. Obrigado(a)!';
      }

      return input.mencionarAutismo
        ? 'Sou uma pessoa autista e preciso de um ambiente mais calmo e comunicação objetiva.'
        : 'Preciso de um ambiente mais calmo e comunicação objetiva.';
    }

    const blocks: string[] = [];

    if (input.tom === 'cordial') {
      blocks.push(
        input.mencionarAutismo
          ? 'Olá! Sou uma pessoa autista e estas preferências ajudam a tornar este momento mais confortável para mim:'
          : 'Olá! Estas preferências ajudam a tornar este momento mais confortável para mim:',
      );
    } else {
      blocks.push(
        input.mencionarAutismo
          ? 'Sou uma pessoa autista e estas orientações me ajudam agora:'
          : 'Minhas preferências para este momento:',
      );
    }

    if (preferencias.length > 0) {
      const heading = input.tom === 'cordial' ? 'O que ajuda:' : 'Ajuda:';
      blocks.push(`${heading}\n${formatBullets(preferencias)}`);
    }

    if (evitar.length > 0) {
      const heading = input.tom === 'cordial' ? 'Por favor, evite:' : 'Evitar:';
      blocks.push(`${heading}\n${formatBullets(evitar)}`);
    }

    if (nota.length > 0) {
      const prefix = input.tom === 'cordial' ? 'Observação:' : 'Nota:';
      blocks.push(`${prefix} ${nota}`);
    }

    if (input.tom === 'cordial') {
      blocks.push('Obrigado(a) pela compreensão!');
    }

    return blocks.join('\n\n');
  }
}
