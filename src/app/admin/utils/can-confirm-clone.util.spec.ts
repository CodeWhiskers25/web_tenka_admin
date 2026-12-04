import * as fc from 'fast-check';
import { BranchSelectorState } from '../interfaces/branch-selector-state.interface';
import { canConfirmClone } from './can-confirm-clone.util';

const validKinds = ['category', 'product', 'menu'];
const runs = { numRuns: 100 };

const kindArb = fc.oneof(fc.constantFrom(...validKinds), fc.string());
const validKindArb = fc.constantFrom(...validKinds);
const branchIdArb = fc.oneof(fc.constant(null), fc.integer({ min: 0, max: 10000 }));

const stateArb: fc.Arbitrary<BranchSelectorState> = fc.record({
  kind: kindArb,
  isLoadingBranches: fc.boolean(),
  branchesFailed: fc.boolean(),
  selectedBranchId: branchIdArb,
  isSubmitting: fc.boolean(),
});

const enabledStateArb: fc.Arbitrary<BranchSelectorState> = fc.record({
  kind: validKindArb,
  isLoadingBranches: fc.constant(false),
  branchesFailed: fc.constant(false),
  selectedBranchId: fc.integer({ min: 0, max: 10000 }),
  isSubmitting: fc.constant(false),
});

const oracle = (state: BranchSelectorState): boolean =>
  state.selectedBranchId != null &&
  !state.isLoadingBranches &&
  !state.branchesFailed &&
  !state.isSubmitting &&
  validKinds.includes(state.kind);

describe('canConfirmClone', () => {
  it('Feature: catalog-clone-to-branches, Property 9: Habilitación del botón de confirmación', () => {
    fc.assert(
      fc.property(stateArb, (state) => canConfirmClone(state) === oracle(state)),
      runs,
    );
  });

  it('Feature: catalog-clone-to-branches, Property 9: habilita cuando se cumplen todas las condiciones', () => {
    fc.assert(
      fc.property(enabledStateArb, (state) => canConfirmClone(state) === true),
      runs,
    );
  });

  it('Feature: catalog-clone-to-branches, Property 9: deshabilita sin sucursal seleccionada', () => {
    fc.assert(
      fc.property(enabledStateArb, (state) => canConfirmClone({ ...state, selectedBranchId: null }) === false),
      runs,
    );
  });

  it('Feature: catalog-clone-to-branches, Property 9: deshabilita mientras se cargan las sucursales', () => {
    fc.assert(
      fc.property(enabledStateArb, (state) => canConfirmClone({ ...state, isLoadingBranches: true }) === false),
      runs,
    );
  });

  it('Feature: catalog-clone-to-branches, Property 9: deshabilita si falló la carga de sucursales', () => {
    fc.assert(
      fc.property(enabledStateArb, (state) => canConfirmClone({ ...state, branchesFailed: true }) === false),
      runs,
    );
  });

  it('Feature: catalog-clone-to-branches, Property 9: deshabilita mientras se envía el clonado', () => {
    fc.assert(
      fc.property(enabledStateArb, (state) => canConfirmClone({ ...state, isSubmitting: true }) === false),
      runs,
    );
  });

  it('Feature: catalog-clone-to-branches, Property 9: deshabilita con un tipo de catálogo inválido', () => {
    fc.assert(
      fc.property(
        enabledStateArb,
        fc.string().filter((kind) => !validKinds.includes(kind)),
        (state, kind) => canConfirmClone({ ...state, kind }) === false,
      ),
      runs,
    );
  });
});
