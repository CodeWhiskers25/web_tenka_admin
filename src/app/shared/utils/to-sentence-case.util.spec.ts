import { toSentenceCase } from './to-sentence-case.util';

describe('toSentenceCase', () => {
  it('deja la primera letra en mayúscula y el resto en minúscula', () => {
    expect(toSentenceCase('COCA COLA ZERO')).toBe('Coca cola zero');
    expect(toSentenceCase('hamburguesa Doble')).toBe('Hamburguesa doble');
  });

  it('recorta espacios y soporta texto vacío', () => {
    expect(toSentenceCase('  bebidas ')).toBe('Bebidas');
    expect(toSentenceCase('')).toBe('');
  });
});
