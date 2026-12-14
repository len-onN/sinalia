import ptBR from './pt-BR.json';

type DictionaryMap = Record<string, unknown>;

function lookupNestedKey(source: DictionaryMap, key: string): string | undefined {
  const direct = source[key];
  if (typeof direct === 'string') {
    return direct;
  }

  const segments = key.split('.');
  let cursor: unknown = source;
  for (const segment of segments) {
    if (cursor && typeof cursor === 'object' && segment in (cursor as DictionaryMap)) {
      cursor = (cursor as DictionaryMap)[segment];
    } else {
      return undefined;
    }
  }

  return typeof cursor === 'string' ? cursor : undefined;
}

export function interpolateText(
  template: string,
  params?: Record<string, string | number>,
): string {
  if (!params) {
    return template;
  }

  return template.replace(/\{(\w+)\}/g, (_, token: string) => {
    const value = params[token];
    return value !== undefined ? String(value) : `{${token}}`;
  });
}

export class LexiconResolver {
  private readonly baseDictionary: DictionaryMap;

  constructor(baseDictionary: DictionaryMap = ptBR as DictionaryMap) {
    this.baseDictionary = baseDictionary;
  }

  resolve(
    key: string,
    overrides?: Record<string, string>,
    params?: Record<string, string | number>,
  ): string {
    const custom = overrides?.[key];
    const base = lookupNestedKey(this.baseDictionary, key);
    const raw = custom ?? base ?? key;
    return interpolateText(raw, params);
  }
}

export const defaultLexiconResolver = new LexiconResolver();
