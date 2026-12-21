import * as fc from 'fast-check';
import { ProductModifier } from '../../admin/interfaces/product-modifier.interface';
import { validateClientSelection } from './validate-client-selection.util';

const NUM_RUNS = 100;
const MAX_GROUPS = 5;
const MAX_OPTIONS_PER_GROUP = 6;

interface GroupSpec {
  minSelection: number;
  maxSelection: number;
  optionCount: number;
}

const groupSpecArb: fc.Arbitrary<GroupSpec> = fc.record({
  minSelection: fc.integer({ min: 0, max: 4 }),
  maxSelection: fc.integer({ min: 0, max: 6 }),
  optionCount: fc.integer({ min: 0, max: MAX_OPTIONS_PER_GROUP }),
});

const scenarioArb = fc
  .tuple(
    fc.array(groupSpecArb, { maxLength: MAX_GROUPS }),
    fc.array(fc.boolean(), {
      minLength: MAX_GROUPS * MAX_OPTIONS_PER_GROUP,
      maxLength: MAX_GROUPS * MAX_OPTIONS_PER_GROUP,
    }),
    fc.array(fc.integer({ min: 1000, max: 2000 }), { maxLength: 5 }),
  )
  .map(([specs, mask, foreignIds]) => {
    let nextOptionId = 1;
    const groups: ProductModifier[] = specs.map((spec, index) => ({
      assignmentId: index + 1,
      groupId: index + 1,
      groupName: `Grupo ${index + 1}`,
      minSelection: spec.minSelection,
      maxSelection: spec.maxSelection,
      isRequired: spec.minSelection > 0,
      options: Array.from({ length: spec.optionCount }, () => ({
        id: nextOptionId++,
        productId: 1,
        name: `Opción ${nextOptionId}`,
      })),
    }));
    const selectedIds = [
      ...groups.flatMap((group) => group.options.map((option) => option.id)).filter((_, i) => mask[i]),
      ...foreignIds,
    ];
    return { groups, selectedIds };
  });

describe('validateClientSelection', () => {
  describe('Feature: product-modifiers, Property 8: Validación de selección en el cliente', () => {
    it('devuelve error para un grupo si y solo si la cantidad elegida es menor que minSelection o mayor que maxSelection', () => {
      fc.assert(
        fc.property(scenarioArb, ({ groups, selectedIds }) => {
          const errors = validateClientSelection(groups, selectedIds);
          const selected = new Set(selectedIds);

          return groups.every((group) => {
            const count = group.options.filter((option) => selected.has(option.id)).length;
            const shouldHaveError = count < group.minSelection || count > group.maxSelection;
            return (group.groupId in errors) === shouldHaveError;
          });
        }),
        { numRuns: NUM_RUNS },
      );
    });

    it('no devuelve errores para ids que no pertenecen a un grupo asignado', () => {
      fc.assert(
        fc.property(scenarioArb, ({ groups, selectedIds }) => {
          const errors = validateClientSelection(groups, selectedIds);
          const groupIds = new Set(groups.map((group) => group.groupId));
          return Object.keys(errors).every((key) => groupIds.has(Number(key)));
        }),
        { numRuns: NUM_RUNS },
      );
    });
  });
});
