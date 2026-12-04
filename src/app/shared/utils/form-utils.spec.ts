import * as fc from 'fast-check';
import { FormControl, FormGroup, Validators } from '@angular/forms';

import { FormUtils } from './form-utils';

/** Elipsis por defecto que `FormUtils.truncate` añade al truncar. */
const ELLIPSIS = '…';

/**
 * Longitudes máximas reales usadas en la UI del switcher: L = 30 para el
 * nombre del header y L = 40 para el nombre de cada opción del listado. El
 * generador también incluye un rango amplio para ejercitar más casos.
 */
const maxLengthArb: fc.Arbitrary<number> = fc.oneof(
  fc.constant(30), // nombre del header
  fc.constant(40), // nombre de la opción
  fc.integer({ min: 0, max: 100 }),
);

describe('FormUtils.truncate - truncado de nombres por longitud máxima', () => {
  // Feature: company-switcher-and-settings-access, Property 1: Truncado de nombres por longitud máxima
  // Validates: Requirements 1.1, 2.5
  it('nunca excede L caracteres visibles (más la elipsis) y conserva el prefijo original hasta L', () => {
    fc.assert(
      fc.property(fc.string(), maxLengthArb, (name, maxLength) => {
        const result = FormUtils.truncate(name, maxLength);

        if (name.length <= maxLength) {
          // Si el nombre no excede L, se devuelve sin cambios (sin elipsis).
          expect(result).toBe(name);
          expect(result.endsWith(ELLIPSIS)).toBeFalse();
        } else {
          // Si se trunca, el resultado es exactamente el prefijo de L caracteres
          // más la elipsis.
          const expectedPrefix = name.slice(0, maxLength);
          expect(result).toBe(expectedPrefix + ELLIPSIS);

          // Los caracteres visibles (excluyendo la elipsis) nunca exceden L.
          const visible = result.slice(0, result.length - ELLIPSIS.length);
          expect(visible.length).toBeLessThanOrEqual(maxLength);

          // El resultado conserva el prefijo original del nombre hasta L.
          expect(result.startsWith(expectedPrefix)).toBeTrue();
          expect(name.startsWith(visible)).toBeTrue();
        }
      }),
      { numRuns: 100 },
    );
  });

  // Feature: company-switcher-and-settings-access, Property 1: Truncado de nombres por longitud máxima
  // Validates: Requirements 1.1, 2.5
  it('con elipsis personalizada conserva el prefijo hasta L y añade dicha elipsis al truncar', () => {
    fc.assert(
      fc.property(
        fc.string(),
        maxLengthArb,
        fc.string({ minLength: 1, maxLength: 3 }),
        (name, maxLength, ellipsis) => {
          const result = FormUtils.truncate(name, maxLength, ellipsis);

          if (name.length <= maxLength) {
            expect(result).toBe(name);
          } else {
            const expectedPrefix = name.slice(0, maxLength);
            expect(result).toBe(expectedPrefix + ellipsis);

            const visible = result.slice(0, result.length - ellipsis.length);
            expect(visible.length).toBeLessThanOrEqual(maxLength);
            expect(name.startsWith(visible)).toBeTrue();
          }
        },
      ),
      { numRuns: 100 },
    );
  });

  // Feature: company-switcher-and-settings-access, Property 1: Truncado de nombres por longitud máxima
  // Validates: Requirements 1.1, 2.5
  it('devuelve cadena vacía para valores nulos, indefinidos o vacíos', () => {
    expect(FormUtils.truncate(null, 30)).toBe('');
    expect(FormUtils.truncate(undefined, 30)).toBe('');
    expect(FormUtils.truncate('', 30)).toBe('');
  });
});

/**
 * Genera una cadena de hora en formato `HH:MM` con horas 00-23 y minutos
 * 00-59, siempre con relleno de cero. En este formato la comparación
 * lexicográfica (`<`) coincide con el orden cronológico.
 */
const timeArb: fc.Arbitrary<string> = fc
  .tuple(fc.integer({ min: 0, max: 23 }), fc.integer({ min: 0, max: 59 }))
  .map(([h, m]) => `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`);

/** Mensaje en español esperado para el error de horario inválido. */
const SCHEDULE_ERROR_MESSAGE = 'La hora de apertura debe ser anterior a la de cierre';

describe('FormUtils.openingBeforeClosing - validación de horario (apertura anterior a cierre)', () => {
  // Feature: company-switcher-and-settings-access, Property 8: Validación de horario (apertura anterior a cierre)
  // Validates: Requirements 7.3, 7.4
  it('el formulario de horario es válido sii openingTime < closingTime', () => {
    fc.assert(
      fc.property(timeArb, timeArb, (openingTime, closingTime) => {
        const form = new FormGroup(
          {
            openingTime: new FormControl(openingTime),
            closingTime: new FormControl(closingTime),
          },
          { validators: FormUtils.openingBeforeClosing('openingTime', 'closingTime') },
        );

        const shouldBeValid = openingTime < closingTime;

        // Biconditional: el grupo es válido (sin error openingAfterClosing) sii
        // la apertura es estrictamente anterior al cierre.
        expect(form.valid).toBe(shouldBeValid);
        expect(form.hasError('openingAfterClosing')).toBe(!shouldBeValid);

        if (shouldBeValid) {
          expect(form.errors).toBeNull();
        } else {
          // Cuando es inválido, el error expone el mensaje en español,
          // confirmando que la petición no se enviaría.
          expect(form.errors).toEqual({ openingAfterClosing: true });
          expect(FormUtils.getTextError(form.errors!)).toBe(SCHEDULE_ERROR_MESSAGE);
        }
      }),
      { numRuns: 100 },
    );
  });

  // Feature: company-switcher-and-settings-access, Property 8: Validación de horario (apertura anterior a cierre)
  // Validates: Requirements 7.3, 7.4
  it('no valida (grupo válido) cuando falta la hora de apertura o de cierre', () => {
    fc.assert(
      fc.property(
        fc.option(timeArb, { nil: '' }),
        fc.option(timeArb, { nil: '' }),
        (openingTime, closingTime) => {
          fc.pre(!openingTime || !closingTime);

          const form = new FormGroup(
            {
              openingTime: new FormControl(openingTime),
              closingTime: new FormControl(closingTime),
            },
            { validators: FormUtils.openingBeforeClosing('openingTime', 'closingTime') },
          );

          // Si falta alguno de los valores, el validador cruzado no aplica.
          expect(form.hasError('openingAfterClosing')).toBeFalse();
          expect(form.errors).toBeNull();
        },
      ),
      { numRuns: 100 },
    );
  });
});

/** Expresión regular equivalente al patrón de moneda centralizado en FormUtils. */
const CURRENCY_REGEX = new RegExp(FormUtils.currencyPattern);

/** Mensaje en español esperado para el error de formato de moneda inválido. */
const CURRENCY_ERROR_MESSAGE = 'La moneda debe tener 3 letras mayúsculas (p. ej. COP)';

/**
 * Generador de cadenas de moneda que mezcla intencionadamente casos válidos e
 * inválidos para ejercitar ambos lados del bicondicional:
 *  - exactamente 3 letras mayúsculas A-Z (coinciden con el patrón),
 *  - longitudes distintas de 3, minúsculas, dígitos, símbolos y la cadena vacía
 *    (no coinciden con el patrón).
 */
const currencyArb: fc.Arbitrary<string> = fc.oneof(
  // Casos válidos: exactamente 3 letras mayúsculas A-Z.
  fc
    .array(fc.integer({ min: 65, max: 90 }), { minLength: 3, maxLength: 3 })
    .map((codes) => codes.map((c) => String.fromCharCode(c)).join('')),
  // Longitud arbitraria de letras mayúsculas (incluye longitudes != 3).
  fc
    .array(fc.integer({ min: 65, max: 90 }), { minLength: 0, maxLength: 6 })
    .map((codes) => codes.map((c) => String.fromCharCode(c)).join('')),
  // Minúsculas, que nunca deben coincidir.
  fc.string({ unit: 'grapheme-ascii', minLength: 0, maxLength: 5 }).map((s) => s.toLowerCase()),
  // Cadena ASCII arbitraria: dígitos, símbolos, espacios, longitudes variadas.
  fc.string({ unit: 'grapheme-ascii', minLength: 0, maxLength: 6 }),
  // Cadena vacía como caso límite explícito.
  fc.constant(''),
);

describe('FormUtils.currencyPattern - validación del formato de moneda', () => {
  // Feature: company-switcher-and-settings-access, Property 9: Validación del formato de moneda
  // Validates: Requirements 7.6, 7.7
  it('el formulario de moneda es válido sii la cadena cumple /^[A-Z]{3}$/', () => {
    fc.assert(
      fc.property(currencyArb, (currency) => {
        // El control de moneda del formulario real combina `required` (campo
        // obligatorio) con el patrón de 3 mayúsculas; así la cadena vacía se
        // considera inválida igual que cualquier otra que no cumpla el patrón,
        // y el bicondicional queda alineado con la expresión regular.
        const control = new FormControl(currency, [
          Validators.required,
          Validators.pattern(FormUtils.currencyPattern),
        ]);

        const matchesPattern = CURRENCY_REGEX.test(currency);

        // Bicondicional: el control es válido (la actualización se enviaría al
        // endpoint /currency) sii la cadena cumple el patrón de 3 mayúsculas.
        expect(control.valid).toBe(matchesPattern);

        if (matchesPattern) {
          expect(control.errors).toBeNull();
        } else {
          // Cuando no cumple el patrón, el control es inválido (no se envía la
          // petición) y expone un mensaje de validación en español. La cadena
          // vacía la captura `required`; el resto, el error de `pattern` con el
          // mensaje específico de formato de moneda.
          expect(control.errors).not.toBeNull();
          if (currency.length === 0) {
            expect(control.hasError('required')).toBeTrue();
          } else {
            expect(control.hasError('pattern')).toBeTrue();
            expect(FormUtils.getTextError(control.errors!)).toBe(CURRENCY_ERROR_MESSAGE);
          }
        }
      }),
      { numRuns: 100 },
    );
  });

  // Feature: company-switcher-and-settings-access, Property 9: Validación del formato de moneda
  // Validates: Requirements 7.6, 7.7
  it('acepta códigos de 3 letras mayúsculas y rechaza variantes de formato típicas', () => {
    const valid = ['COP', 'USD', 'EUR', 'ABC', 'ZZZ'];
    // Variantes de formato que no cumplen el patrón de 3 mayúsculas.
    const invalid = ['cop', 'Cop', 'US', 'USDT', 'US1', 'US$', 'U S', '123', '   '];

    for (const code of valid) {
      const control = new FormControl(code, [Validators.pattern(FormUtils.currencyPattern)]);
      expect(control.valid).toBeTrue();
    }

    for (const code of invalid) {
      const control = new FormControl(code, [Validators.pattern(FormUtils.currencyPattern)]);
      expect(control.valid).toBeFalse();
      expect(FormUtils.getTextError(control.errors!)).toBe(CURRENCY_ERROR_MESSAGE);
    }
  });
});
