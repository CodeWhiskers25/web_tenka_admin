import { HttpErrorResponse } from '@angular/common/http';
import * as fc from 'fast-check';
import { getErrorMessage } from './http-error.utils';

const statusArbitrary = fc.integer({ min: 400, max: 599 }).filter(status => status !== 503);
const whitespaceArbitrary = fc.stringMatching(/^[ \t\n]{0,5}$/);
const coreArbitrary = fc.string({ minLength: 1 }).filter(value => value.trim().length > 0).map(value => value.trim());
const paddedMsgArbitrary = fc.tuple(whitespaceArbitrary, coreArbitrary, whitespaceArbitrary).map(([left, core, right]) => ({
  msg: `${left}${core}${right}`,
  core,
}));
const blankMsgArbitrary = fc.stringMatching(/^[ \t\n]{0,5}$/);
const nonStringArbitrary = fc.oneof(fc.integer(), fc.boolean(), fc.constant(null), fc.constant(undefined), fc.array(fc.string()), fc.object());

describe('getErrorMessage', () => {
  const fallback = 'Error por defecto';

  it('Feature: roles-api-alignment, Property 8: getErrorMessage recorta el msg', () => {
    fc.assert(
      fc.property(statusArbitrary, paddedMsgArbitrary, fc.boolean(), fc.string(), (status, { msg, core }, asArray, fb) => {
        const body = asArray ? [{ msg }, { msg: 'otro' }] : { msg };
        const err = new HttpErrorResponse({ status, error: body });
        expect(getErrorMessage(err, fb)).toBe(core);
        expect(getErrorMessage(err, fb)).toBe(msg.trim());
      }),
      { numRuns: 100 },
    );
  });

  it('Feature: roles-api-alignment, Property 9: getErrorMessage devuelve el respaldo sin modificarlo', () => {
    const noUsableBodyArbitrary = fc.oneof(
      fc.constant(null),
      fc.constant([]),
      fc.record({ other: fc.string() }),
      nonStringArbitrary.map(msg => ({ msg })),
      blankMsgArbitrary.map(msg => ({ msg })),
      blankMsgArbitrary.map(msg => [{ msg }]),
    );
    fc.assert(
      fc.property(statusArbitrary, noUsableBodyArbitrary, fc.string(), (status, body, fb) => {
        const err = new HttpErrorResponse({ status, error: body });
        expect(getErrorMessage(err, fb)).toBe(fb);
      }),
      { numRuns: 100 },
    );
  });

  it('lee el msg del primer elemento de un cuerpo array', () => {
    const err = new HttpErrorResponse({ status: 400, error: [{ msg: 'Nombre inválido' }, { msg: 'Otro' }] });
    expect(getErrorMessage(err, fallback)).toBe('Nombre inválido');
  });

  it('lee el msg de un cuerpo objeto', () => {
    const err = new HttpErrorResponse({ status: 409, error: { msg: 'Permiso duplicado' } });
    expect(getErrorMessage(err, fallback)).toBe('Permiso duplicado');
  });

  it('recorta los espacios del msg', () => {
    const err = new HttpErrorResponse({ status: 403, error: { msg: 'No tiene los permisos necesario para este cambio ' } });
    expect(getErrorMessage(err, fallback)).toBe('No tiene los permisos necesario para este cambio');
  });

  it('devuelve el fallback si el msg solo tiene espacios', () => {
    expect(getErrorMessage(new HttpErrorResponse({ status: 400, error: { msg: '   ' } }), fallback)).toBe(fallback);
  });

  it('devuelve el fallback si el objeto no tiene msg', () => {
    expect(getErrorMessage(new HttpErrorResponse({ status: 500, error: {} }), fallback)).toBe(fallback);
  });

  it('devuelve el fallback si el arreglo está vacío', () => {
    expect(getErrorMessage(new HttpErrorResponse({ status: 500, error: [] }), fallback)).toBe(fallback);
  });

  it('devuelve el fallback si el msg no es texto', () => {
    expect(getErrorMessage(new HttpErrorResponse({ status: 500, error: { msg: 42 } }), fallback)).toBe(fallback);
  });

  it('devuelve el fallback con cuerpo nulo', () => {
    expect(getErrorMessage(new HttpErrorResponse({ status: 500, error: null }), fallback)).toBe(fallback);
  });

  it('devuelve un mensaje genérico en español para 503', () => {
    const err = new HttpErrorResponse({ status: 503, error: { msg: 'down' } });
    const message = getErrorMessage(err, fallback);
    expect(message).not.toBe(fallback);
    expect(message).not.toBe('down');
    expect(message).toContain('servicio');
  });
});
