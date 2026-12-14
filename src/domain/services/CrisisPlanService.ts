import type { CrisisPlanState } from '../entities/AppState';
import { getLibraryCardById } from '../data/libraryCardsCatalog';

export const DEFAULT_STEP1_FALLBACK_CARD_IDS = ['card-5', 'card-4'] as const;
export const MAX_STEP1_CRISIS_CARDS = 3;

const SAFE_TOKEN_ALPHABET = 'abcdefghjkmnpqrstuvwxyz23456789';

/**
 * Retorna de 1 a 3 IDs válidos do catálogo da Biblioteca Segura para o Degrau 1.
 * Se a lista estiver vazia ou sem IDs válidos, aplica o fallback seguro ['card-5', 'card-4'].
 */
export function resolveStep1CardIds(step1CardIds: readonly string[]): string[] {
  const validUnique: string[] = [];
  for (const id of step1CardIds) {
    if (
      getLibraryCardById(id) &&
      !validUnique.includes(id) &&
      validUnique.length < MAX_STEP1_CRISIS_CARDS
    ) {
      validUnique.push(id);
    }
  }

  if (validUnique.length === 0) {
    return [...DEFAULT_STEP1_FALLBACK_CARD_IDS];
  }

  return validUnique;
}

/**
 * Gera um token curto (6 caracteres sem ambiguidade visual como 0/O ou 1/l/I)
 * fácil de digitar manualmente na Camada 3 e de baixa densidade no QR Code (Camada 5).
 */
export function generateShortPublicToken(
  existingToken?: string,
  randomFn: () => number = Math.random,
): string {
  let candidate = 'demo';
  let attempts = 0;

  while (
    (candidate === 'demo' || candidate === existingToken) &&
    attempts < 16
  ) {
    let built = '';
    for (let i = 0; i < 6; i += 1) {
      const idx = Math.floor(randomFn() * SAFE_TOKEN_ALPHABET.length) % SAFE_TOKEN_ALPHABET.length;
      built += SAFE_TOKEN_ALPHABET[Math.max(0, idx)];
    }
    candidate = built;
    attempts += 1;
  }

  return candidate;
}

/**
 * Regra determinística de validação do token público da Tela 10 (/crise/:token e /crise/demo).
 */
export function isPublicCrisisTokenValid(
  crisisPlan: Pick<CrisisPlanState, 'publicToken' | 'tokenActive'>,
  requestedToken: string | undefined,
): boolean {
  const normalized = (requestedToken ?? 'demo').trim();
  if (!normalized || !crisisPlan.tokenActive) {
    return false;
  }
  return crisisPlan.publicToken === normalized;
}

/**
 * Sanitiza número telefônico para uso seguro em links `tel:`.
 */
export function sanitizePhoneForTel(phone: string): string {
  const trimmed = phone.trim();
  const hasLeadingPlus = trimmed.startsWith('+');
  const digits = trimmed.replace(/\D/g, '');
  if (!digits) {
    return '';
  }
  return hasLeadingPlus ? `+${digits}` : digits;
}

/**
 * Sanitiza número telefônico para deep-link do WhatsApp (`https://wa.me/<digits>`).
 */
export function sanitizePhoneForWhatsApp(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  if (!digits) {
    return '';
  }
  // Números brasileiros com DDD (10 ou 11 dígitos) sem DDI recebem prefixo 55
  if (digits.length === 10 || digits.length === 11) {
    return `55${digits}`;
  }
  return digits;
}

/**
 * Constrói URL de envio em 1 toque via WhatsApp com a mensagem de apoio codificada.
 */
export function buildWhatsAppSupportUrl(phone: string, message: string): string {
  const waDigits = sanitizePhoneForWhatsApp(phone);
  const encodedText = encodeURIComponent(message.trim());
  if (!waDigits) {
    return `https://wa.me/?text=${encodedText}`;
  }
  return `https://wa.me/${waDigits}?text=${encodedText}`;
}

/**
 * Formata telefone para leitura visual imediata (ex.: +5511998765432 -> +55 (11) 99876-5432).
 */
export function formatPhoneDisplay(phone: string): string {
  const trimmed = phone.trim();
  const digits = trimmed.replace(/\D/g, '');

  if (digits.length === 13 && digits.startsWith('55')) {
    const ddd = digits.slice(2, 4);
    const part1 = digits.slice(4, 9);
    const part2 = digits.slice(9, 13);
    return `+55 (${ddd}) ${part1}-${part2}`;
  }

  if (digits.length === 12 && digits.startsWith('55')) {
    const ddd = digits.slice(2, 4);
    const part1 = digits.slice(4, 8);
    const part2 = digits.slice(8, 12);
    return `+55 (${ddd}) ${part1}-${part2}`;
  }

  if (digits.length === 11) {
    const ddd = digits.slice(0, 2);
    const part1 = digits.slice(2, 7);
    const part2 = digits.slice(7, 11);
    return `(${ddd}) ${part1}-${part2}`;
  }

  if (digits.length === 10) {
    const ddd = digits.slice(0, 2);
    const part1 = digits.slice(2, 6);
    const part2 = digits.slice(6, 10);
    return `(${ddd}) ${part1}-${part2}`;
  }

  return trimmed;
}

/**
 * Escreve os dígitos do telefone por extenso usando palavras externalizadas do dicionário i18n,
 * facilitando leitura por terceiros sob estresse, impressão física e leitores de tela.
 */
export function spellPhoneDigitsInWords(
  phone: string,
  digitWords: Readonly<Record<string, string>>,
  plusWord: string,
): string {
  const sanitized = sanitizePhoneForTel(phone);
  if (!sanitized) {
    return '';
  }

  const tokens: string[] = [];
  for (const char of sanitized) {
    if (char === '+') {
      tokens.push(plusWord);
    } else if (digitWords[char]) {
      tokens.push(digitWords[char]);
    }
  }

  return tokens.join(', ');
}

/**
 * Monta o link curto digitável da Camada 3 / QR Code da Camada 5.
 */
export function buildPublicCrisisUrl(origin: string, publicToken: string): string {
  const cleanOrigin = origin.trim().replace(/\/+$/, '');
  const cleanToken = encodeURIComponent(publicToken.trim() || 'demo');
  return `${cleanOrigin}/crise/${cleanToken}`;
}
