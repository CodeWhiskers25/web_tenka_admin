import { FormControl } from '@angular/forms';
import * as fc from 'fast-check';

import { PAYMENT_METHOD_NAME_MAX_LENGTH } from '../constants/payment-method-name-max-length.constant';
import { CreatePaymentMethodBody } from '../interfaces/create-payment-method-body.interface';
import { normalizePaymentMethodName } from './normalize-payment-method-name.util';
import { paymentMethodNameValidator } from './payment-method-name.validator';

describe('Nombre de método de pago', () => {
  const numRuns = 100;

  const whitespace = fc.string({ unit: fc.constantFrom(' ', '\t', '\n', '\r', '\u00a0'), maxLength: 5 });
  const visibleChar = fc.constantFrom(...'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789-_.');
  const trimmedName = (min: number, max: number) =>
    fc.string({ unit: visibleChar, minLength: min, maxLength: max });

  const createBody = (name: string): CreatePaymentMethodBody => ({ name: normalizePaymentMethodName(name) });
  const errorsOf = (value: string) => new FormControl(value, paymentMethodNameValidator).errors;

  it('Feature: payment-methods, Property 4: el cuerpo de creación es el nombre recortado y nada más', () => {
    fc.assert(
      fc.property(whitespace, trimmedName(1, PAYMENT_METHOD_NAME_MAX_LENGTH), whitespace, (left, name, right) => {
        const body = createBody(`${left}${name}${right}`);
        return (
          Object.keys(body).length === 1 &&
          body.name === name &&
          !('companyId' in body) &&
          !('company_id' in body) &&
          errorsOf(`${left}${name}${right}`) === null
        );
      }),
      { numRuns },
    );
  });

  it('Feature: payment-methods, Property 4: el validador reporta required con nombres vacíos o de solo espacios', () => {
    fc.assert(
      fc.property(whitespace, (value) => errorsOf(value)?.['required'] === true),
      { numRuns },
    );
  });

  it('Feature: payment-methods, Property 4: el validador reporta maxlength con nombres recortados de más de 100 caracteres', () => {
    fc.assert(
      fc.property(
        whitespace,
        trimmedName(PAYMENT_METHOD_NAME_MAX_LENGTH + 1, PAYMENT_METHOD_NAME_MAX_LENGTH + 50),
        whitespace,
        (left, name, right) => {
          const errors = errorsOf(`${left}${name}${right}`);
          return errors !== null && 'maxlength' in errors && !('required' in errors);
        },
      ),
      { numRuns },
    );
  });
});
