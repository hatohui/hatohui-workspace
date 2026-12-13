import { PUBLIC_CODE_LENGTH, randomPublicCode } from './public-code';

describe('randomPublicCode', () => {
  it('is six capital letters', () => {
    for (let i = 0; i < 200; i++) {
      expect(randomPublicCode()).toMatch(
        new RegExp(`^[A-Z]{${PUBLIC_CODE_LENGTH}}$`),
      );
    }
  });
});
