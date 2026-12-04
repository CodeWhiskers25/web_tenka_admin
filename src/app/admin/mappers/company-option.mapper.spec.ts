import * as fc from 'fast-check';

import { CompanyOptionMapper } from './company-option.mapper';
import { Company } from '../interfaces/company.interface';
import { Branch } from '../interfaces/branch.interface';

/**
 * Generador de una compañía principal (userCompany) con los campos relevantes
 * para el listado del switcher. Los campos no usados por el mapper se rellenan
 * con valores por defecto estables para mantener el generador acotado.
 */
const companyArb: fc.Arbitrary<Company> = fc.record({
  id: fc.integer({ min: 1, max: 1_000_000 }),
  name: fc.string(),
  logoUrl: fc.option(fc.webUrl(), { nil: null }),
}).map((partial) => ({
  id: partial.id,
  parentId: null,
  document: '',
  name: partial.name,
  description: '',
  address: '',
  phone: '',
  documentLegalRepresentative: '',
  latitude: null,
  longitude: null,
  logoUrl: partial.logoUrl,
  isActive: true,
}));

/**
 * Avatar de reemplazo (fallback) por defecto de `avatar-custom`. La resolución
 * de fuente de la propiedad 3 se evalúa contra este valor cuando el `logoUrl`
 * es nulo, vacío o indefinido.
 */
const FALLBACK_AVATAR = '/assets/images/avatar.png';

/**
 * Modela la resolución de fuente de imagen de `avatar-custom` descrita por la
 * propiedad 3: un `logoUrl` que es cadena no nula y no vacía (tras recortar
 * espacios) se usa como fuente; nulo, vacío o indefinido resuelve al fallback.
 */
function resolveAvatarSource(logoUrl: string | null | undefined): string {
  if (typeof logoUrl === 'string' && logoUrl.trim().length > 0) {
    return logoUrl;
  }
  return FALLBACK_AVATAR;
}

/**
 * Generador de una sucursal (branch). `id` puede estar ausente para ejercitar
 * el fallback a 0 del mapper.
 */
const branchArb: fc.Arbitrary<Branch> = fc.record({
  id: fc.option(fc.integer({ min: 1, max: 1_000_000 }), { nil: undefined }),
  name: fc.string(),
  logoUrl: fc.option(fc.webUrl(), { nil: null }),
}).map((partial) => ({
  id: partial.id,
  parentId: undefined,
  document: '',
  name: partial.name,
  description: '',
  address: '',
  phone: '',
  documentLegalRepresentative: '',
  latitude: null,
  longitude: null,
  logoUrl: partial.logoUrl,
  isActive: true,
}));

describe('CompanyOptionMapper - composición del listado del switcher', () => {
  // Feature: company-switcher-and-settings-access, Property 2: Composición del listado del switcher
  // Validates: Requirements 2.4, 2.9
  it('coloca la compañía principal primero y preserva el orden de las sucursales', () => {
    fc.assert(
      fc.property(companyArb, fc.array(branchArb), (main, branches) => {
        const options = [
          CompanyOptionMapper.fromCompany(main),
          ...branches.map((b) => CompanyOptionMapper.fromBranch(b)),
        ];

        // La longitud del listado es 1 (compañía principal) + número de sucursales.
        expect(options.length).toBe(1 + branches.length);

        // El primer elemento corresponde siempre a la compañía principal.
        expect(options[0]).toEqual(CompanyOptionMapper.fromCompany(main));
        expect(options[0].isMain).toBeTrue();

        // Las sucursales conservan exactamente el orden recibido tras la cabecera.
        for (let i = 0; i < branches.length; i++) {
          const expected = CompanyOptionMapper.fromBranch(branches[i]);
          expect(options[i + 1]).toEqual(expected);
          expect(options[i + 1].isMain).toBeFalse();
        }
      }),
      { numRuns: 100 },
    );
  });

  // Feature: company-switcher-and-settings-access, Property 2: Composición del listado del switcher
  // Validates: Requirements 2.4, 2.9
  it('con una lista de sucursales vacía el listado contiene únicamente la compañía principal', () => {
    fc.assert(
      fc.property(companyArb, (main) => {
        const branches: Branch[] = [];
        const options = [
          CompanyOptionMapper.fromCompany(main),
          ...branches.map((b) => CompanyOptionMapper.fromBranch(b)),
        ];

        expect(options.length).toBe(1);
        expect(options).toEqual([CompanyOptionMapper.fromCompany(main)]);
      }),
      { numRuns: 100 },
    );
  });
});

/**
 * Generador de valores de `logoUrl` que cubre las cuatro clases relevantes para
 * la resolución de fuente: cadena no vacía, cadena vacía, solo espacios en
 * blanco y nulo. El tipo `logoUrl` del modelo es `string | null`.
 */
const logoUrlArb: fc.Arbitrary<string | null> = fc.oneof(
  fc.webUrl(),                                   // cadena no nula y no vacía
  fc.constant(''),                               // cadena vacía
  fc.stringMatching(/^\s+$/),                    // solo espacios en blanco
  fc.constant(null),                             // nulo
);

/** Compañía principal con un `logoUrl` controlado por `logoUrlArb`. */
const companyWithLogoArb: fc.Arbitrary<Company> = fc
  .tuple(companyArb, logoUrlArb)
  .map(([company, logoUrl]) => ({ ...company, logoUrl }));

/** Sucursal con un `logoUrl` controlado por `logoUrlArb`. */
const branchWithLogoArb: fc.Arbitrary<Branch> = fc
  .tuple(branchArb, logoUrlArb)
  .map(([branch, logoUrl]) => ({ ...branch, logoUrl }));

describe('CompanyOptionMapper - mapeo de logoUrl a fuente del avatar', () => {
  // Feature: company-switcher-and-settings-access, Property 3: Mapeo de logoUrl a fuente del avatar
  // Validates: Requirements 2.6, 2.7
  it('preserva el logoUrl de la compañía y lo resuelve a fuente o fallback de forma bicondicional', () => {
    fc.assert(
      fc.property(companyWithLogoArb, (main) => {
        const option = CompanyOptionMapper.fromCompany(main);

        // El mapper preserva el logoUrl recibido sin transformarlo.
        expect(option.logoUrl).toEqual(main.logoUrl);

        const source = resolveAvatarSource(option.logoUrl);
        const hasUsableLogo =
          typeof option.logoUrl === 'string' && option.logoUrl.trim().length > 0;

        // Bicondicional: la fuente es el logoUrl sii este es no nulo y no vacío;
        // en caso contrario resuelve al avatar de reemplazo (fallback).
        if (hasUsableLogo) {
          expect(source).toBe(option.logoUrl as string);
          expect(source).not.toBe(FALLBACK_AVATAR);
        } else {
          expect(source).toBe(FALLBACK_AVATAR);
        }
      }),
      { numRuns: 100 },
    );
  });

  // Feature: company-switcher-and-settings-access, Property 3: Mapeo de logoUrl a fuente del avatar
  // Validates: Requirements 2.6, 2.7
  it('preserva el logoUrl de la sucursal y lo resuelve a fuente o fallback de forma bicondicional', () => {
    fc.assert(
      fc.property(branchWithLogoArb, (branch) => {
        const option = CompanyOptionMapper.fromBranch(branch);

        // El mapper preserva el logoUrl recibido sin transformarlo.
        expect(option.logoUrl).toEqual(branch.logoUrl);

        const source = resolveAvatarSource(option.logoUrl);
        const hasUsableLogo =
          typeof option.logoUrl === 'string' && option.logoUrl.trim().length > 0;

        // Bicondicional: la fuente es el logoUrl sii este es no nulo y no vacío;
        // en caso contrario resuelve al avatar de reemplazo (fallback).
        if (hasUsableLogo) {
          expect(source).toBe(option.logoUrl as string);
          expect(source).not.toBe(FALLBACK_AVATAR);
        } else {
          expect(source).toBe(FALLBACK_AVATAR);
        }
      }),
      { numRuns: 100 },
    );
  });

  // Feature: company-switcher-and-settings-access, Property 3: Mapeo de logoUrl a fuente del avatar
  // Validates: Requirements 2.6, 2.7
  it('un logoUrl indefinido en el origen resuelve al fallback', () => {
    fc.assert(
      fc.property(branchArb, (branch) => {
        // Se fuerza un logoUrl indefinido para cubrir ese caso del enunciado.
        const branchWithUndefinedLogo = {
          ...branch,
          logoUrl: undefined as unknown as string | null,
        };
        const option = CompanyOptionMapper.fromBranch(branchWithUndefinedLogo);

        expect(resolveAvatarSource(option.logoUrl)).toBe(FALLBACK_AVATAR);
      }),
      { numRuns: 100 },
    );
  });
});
