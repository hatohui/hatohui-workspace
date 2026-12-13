import { randomInt } from 'node:crypto';

export const PUBLIC_CODE_LENGTH = 6;
const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

/** Six random capital letters, for the queue. It opens nothing. */
export function randomPublicCode(): string {
  return Array.from(
    { length: PUBLIC_CODE_LENGTH },
    () => LETTERS[randomInt(LETTERS.length)],
  ).join('');
}
