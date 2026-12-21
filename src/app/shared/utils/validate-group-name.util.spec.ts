import * as fc from 'fast-check';
import { validateGroupName } from './validate-group-name.util';

describe('Feature: product-modifiers, Property 2: Validación del nombre de grupo', () => {
  const whitespaceArb = fc.stringMatching(/^[ \t\n]{0,5}$/);

  const paddedArb = (core: fc.Arbitrary<string>) =>
    fc.tuple(whitespaceArb, core, whitespaceArb).map(([left, middle, right]) => left + middle + right);

  const validNameArb = paddedArb(
    fc.string({ minLength: 1, maxLength: 100 }).filter((value) => value.trim().length >= 1 && value.trim().length <= 100)
  );

  const tooLongNameArb = fc
    .string({ minLength: 101, maxLength: 200 })
    .filter((value) => value.trim().length > 100);

  const blankNameArb = fc.stringMatching(/^[ \t\n]{0,20}$/);

  it('returns null iff trimmed length is between 1 and 100, otherwise a non-empty message', () => {
    fc.assert(
      fc.property(fc.string({ maxLength: 250 }), (name) => {
        const trimmedLength = name.trim().length;
        const result = validateGroupName(name);
        if (trimmedLength >= 1 && trimmedLength <= 100) {
          return result === null;
        }
        return typeof result === 'string' && result.length > 0;
      }),
      { numRuns: 100 }
    );
  });

  it('accepts names whose trimmed length is within 1..100', () => {
    fc.assert(
      fc.property(validNameArb, (name) => validateGroupName(name) === null),
      { numRuns: 100 }
    );
  });

  it('rejects names longer than 100 characters after trimming', () => {
    fc.assert(
      fc.property(tooLongNameArb, (name) => {
        const result = validateGroupName(name);
        return typeof result === 'string' && result.length > 0;
      }),
      { numRuns: 100 }
    );
  });

  it('rejects blank names', () => {
    fc.assert(
      fc.property(blankNameArb, (name) => {
        const result = validateGroupName(name);
        return typeof result === 'string' && result.length > 0;
      }),
      { numRuns: 100 }
    );
  });
});
