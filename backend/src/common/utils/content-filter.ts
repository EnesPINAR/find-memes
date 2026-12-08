import { BadRequestException } from '@nestjs/common';

/**
 * Normalizes text by folding Turkish diacritics to ASCII equivalents and lowercasing.
 */
function foldForModeration(input: string): string {
  return input
    .replace(/[İIı]/g, 'i')
    .replace(/[Şş]/g, 's')
    .replace(/[Ğğ]/g, 'g')
    .replace(/[Üü]/g, 'u')
    .replace(/[Öö]/g, 'o')
    .replace(/[Çç]/g, 'c')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

const OBJECTIONABLE_TERMS: string[] = [
  // Turkish severe profanity, hate speech & explicit terms
  'amk',
  'aq',
  'sikim',
  'sikeyim',
  'siktir',
  'sikik',
  'orospu',
  'orosbu',
  'pic',
  'yarak',
  'yarrak',
  'gotveren',
  'ibne',
  'kahpe',
  'pezevenk',
  'amcik',
  'porno',
  'ensest',
  'pedofili',
  'tecavuz',
  'intihar',
  'terorist',
  // English severe profanity, slurs & explicit terms
  'fuck',
  'fucking',
  'motherfucker',
  'bitch',
  'cunt',
  'nigger',
  'nigga',
  'faggot',
  'retard',
  'porn',
  'nsfw',
  'rape',
  'suicide',
  'kill yourself',
  'kys',
  'child porn',
  'cp',
];

const OBJECTIONABLE_REGEXES = OBJECTIONABLE_TERMS.map(
  (term) => new RegExp(`(?:^|\\s)${term.replace(/\s+/g, '\\s+')}(?:$|\\s)`, 'i')
);

/**
 * Returns true if the input contains objectionable or abusive terminology.
 */
export function containsObjectionableContent(text: string): boolean {
  if (!text || !text.trim()) return false;
  const normalized = foldForModeration(text);
  if (!normalized) return false;
  return OBJECTIONABLE_REGEXES.some((re) => re.test(normalized));
}

/**
 * Validates all provided strings against the objectionable content filter.
 * Throws BadRequestException when a violation is detected.
 */
export function assertCleanContent(values: Array<string | null | undefined>): void {
  for (const val of values) {
    if (typeof val === 'string' && containsObjectionableContent(val)) {
      throw new BadRequestException(
        'İçeriğiniz topluluk kurallarına aykırı ifadeler içeriyor. Lütfen düzenleyip tekrar deneyin.'
      );
    }
  }
}
