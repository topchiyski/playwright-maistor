import { randomInt } from 'node:crypto';

/** Where random choices come from. Real runs use the crypto source; unit tests pass a fixed sequence. */
export interface RandomSource {
  /** A whole number from 0 up to, but not including, `limit`. */
  nextBelow(limit: number): number;
}

export const cryptoRandomSource: RandomSource = {
  nextBelow: (limit) => randomInt(limit),
};

export function pickCharacters(source: RandomSource, alphabet: string, length: number): string {
  let text = '';
  for (let position = 0; position < length; position += 1) {
    text += alphabet.charAt(source.nextBelow(alphabet.length));
  }
  return text;
}
