import { HttpErrorResponse } from '@angular/common/http';
import * as fc from 'fast-check';
import ErrorResponseEnum from '../modules/enums/error-response-enum';
import { classifyCloneError } from './classify-clone-error.util';

const NOT_A_BRANCH_MESSAGE = 'La empresa destino debe ser una sucursal de la empresa propietaria';
const STALE_ITEM_MESSAGES = [
  'La categoría no se encuentra registrado',
  'El producto no se encuentra registrado',
  'El mnu no se encuentra registrado',
];
const STALE_ITEM_OUTCOME_MESSAGE = 'El elemento ya no existe.';
const PERMISSION_DENIED_MESSAGE = 'No tienes permiso para realizar esta operación.';
const GENERIC_MESSAGE = 'No se pudo enviar el elemento a la sucursal. Intenta de nuevo.';
const NUM_RUNS = 100;

const buildError = (status: number, error: unknown): HttpErrorResponse =>
  new HttpErrorResponse({ status, error });

const arbitraryBodyArb = fc.oneof(
  fc.constant(null),
  fc.constant(undefined),
  fc.string(),
  fc.integer(),
  fc.array(fc.jsonValue(), { maxLength: 3 }),
  fc.dictionary(fc.string(), fc.jsonValue(), { maxKeys: 3 })
);

const wrapBodyArb = (body: Record<string, unknown>) =>
  fc.oneof(fc.constant(body), fc.constant([body]));

describe('Feature: catalog-clone-to-branches, Property 12: Clasificación de errores de clonado', () => {
  it('409 con mensaje de empresa destino que no es sucursal permanece con ese mensaje', () => {
    fc.assert(
      fc.property(
        wrapBodyArb({ msg: NOT_A_BRANCH_MESSAGE }),
        (body) => {
          expect(classifyCloneError(buildError(409, body))).toEqual({
            action: 'stay',
            message: NOT_A_BRANCH_MESSAGE,
          });
        }
      ),
      { numRuns: NUM_RUNS }
    );
  });

  it('409 con mensaje de elemento inexistente cierra y recarga con mensaje fijo', () => {
    fc.assert(
      fc.property(
        fc.constantFrom(...STALE_ITEM_MESSAGES),
        fc.boolean(),
        (msg, asArray) => {
          const body = asArray ? [{ msg }] : { msg };
          expect(classifyCloneError(buildError(409, body))).toEqual({
            action: 'close-and-reload',
            message: STALE_ITEM_OUTCOME_MESSAGE,
          });
        }
      ),
      { numRuns: NUM_RUNS }
    );
  });

  it('400 con status permission_denied produce permission-denied', () => {
    fc.assert(
      fc.property(
        fc.string(),
        fc.boolean(),
        (msg, asArray) => {
          const body = { status: ErrorResponseEnum.PermissionDenied, msg };
          expect(classifyCloneError(buildError(400, asArray ? [body] : body))).toEqual({
            action: 'permission-denied',
            message: PERMISSION_DENIED_MESSAGE,
          });
        }
      ),
      { numRuns: NUM_RUNS }
    );
  });

  it('400 con arreglo cuyo primer elemento tiene msg de texto permanece con el primer msg', () => {
    fc.assert(
      fc.property(
        fc.string(),
        fc.array(fc.jsonValue(), { maxLength: 3 }),
        (firstMsg, rest) => {
          const body = [{ msg: firstMsg }, ...rest];
          expect(classifyCloneError(buildError(400, body))).toEqual({
            action: 'stay',
            message: firstMsg,
          });
        }
      ),
      { numRuns: NUM_RUNS }
    );
  });

  it('500 o status 0 permanece con el mensaje genérico', () => {
    fc.assert(
      fc.property(
        fc.constantFrom(500, 0),
        arbitraryBodyArb,
        (status, body) => {
          expect(classifyCloneError(buildError(status, body))).toEqual({
            action: 'stay',
            message: GENERIC_MESSAGE,
          });
        }
      ),
      { numRuns: NUM_RUNS }
    );
  });

  it('cualquier otro caso permanece con el mensaje genérico', () => {
    const otherStatusArb = fc
      .integer({ min: 100, max: 599 })
      .filter((status) => status !== 400 && status !== 409 && status !== 500 && status !== 200);
    const unknownConflictMessageArb = fc
      .string()
      .filter((msg) => msg !== NOT_A_BRANCH_MESSAGE && !STALE_ITEM_MESSAGES.includes(msg));
    const nonArrayWithoutPermissionArb = fc
      .oneof(
        fc.constant(null),
        fc.string(),
        fc.dictionary(fc.string(), fc.jsonValue(), { maxKeys: 3 })
      )
      .filter((body) => !(body && typeof body === 'object' && (body as Record<string, unknown>)['status'] === ErrorResponseEnum.PermissionDenied));

    fc.assert(
      fc.property(
        fc.oneof(
          fc.tuple(otherStatusArb, arbitraryBodyArb).map(([status, body]) => buildError(status, body)),
          unknownConflictMessageArb.map((msg) => buildError(409, { msg })),
          nonArrayWithoutPermissionArb.map((body) => buildError(400, body)),
          fc.constant(buildError(400, []))
        ),
        (error) => {
          expect(classifyCloneError(error)).toEqual({ action: 'stay', message: GENERIC_MESSAGE });
        }
      ),
      { numRuns: NUM_RUNS }
    );
  });
});

describe('classifyCloneError para payment_method', () => {
  it('404 con método de pago inexistente cierra y recarga con mensaje fijo', () => {
    const error = buildError(404, [{ msg: 'El método de pago no se encuentra registrado' }]);

    expect(classifyCloneError(error)).toEqual({
      action: 'close-and-reload',
      message: STALE_ITEM_OUTCOME_MESSAGE,
    });
  });

  it('404 con otro mensaje permanece con el mensaje genérico', () => {
    expect(classifyCloneError(buildError(404, { msg: 'Otro' }))).toEqual({
      action: 'stay',
      message: GENERIC_MESSAGE,
    });
  });

  it('409 con destino que no es sucursal permanece con ese mensaje', () => {
    expect(classifyCloneError(buildError(409, { msg: NOT_A_BRANCH_MESSAGE }))).toEqual({
      action: 'stay',
      message: NOT_A_BRANCH_MESSAGE,
    });
  });
});
