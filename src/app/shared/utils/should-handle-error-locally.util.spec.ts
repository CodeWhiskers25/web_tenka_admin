import * as fc from 'fast-check';
import ErrorResponseEnum from '../modules/enums/error-response-enum';
import { shouldHandleErrorLocally } from './should-handle-error-locally.util';

const SESSION_STATUSES: string[] = [ErrorResponseEnum.PasswordChangeRequired, ErrorResponseEnum.UserLogged];

describe('shouldHandleErrorLocally', () => {
  it('Feature: catalog-clone-to-branches, Property 13: Supresión del modal genérico solo para errores no de sesión', () => {
    fc.assert(
      fc.property(
        fc.oneof(fc.string(), fc.constantFrom(...Object.values(ErrorResponseEnum)), fc.integer(), fc.constant(undefined)),
        status => {
          const isSessionStatus = SESSION_STATUSES.includes(status as string);
          return shouldHandleErrorLocally(status) === !isSessionStatus;
        },
      ),
      { numRuns: 100 },
    );
  });
});
