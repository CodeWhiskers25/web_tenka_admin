import * as fc from 'fast-check';
import { PermissionType } from '../type/permission-type.type';
import { buildPermissionKey } from './build-permission-key.util';
import { toggleGrant } from './toggle-grant.util';

const SINGLE_TYPES: PermissionType[] = ['C', 'R', 'U', 'D'];
const MODULE_IDS = [1, 2, 3];

const permissionTypeArb = fc.constantFrom<PermissionType>('C', 'R', 'U', 'D', 'CRUD');
const moduleIdArb = fc.constantFrom(...MODULE_IDS);

const moduleKeysArb = (moduleId: number) =>
  fc
    .oneof(
      fc.constant<PermissionType[]>(['CRUD']),
      fc.subarray(SINGLE_TYPES),
      fc.constant<PermissionType[]>([]),
    )
    .map((types) => types.map((type) => buildPermissionKey(moduleId, type)));

const selectionArb = fc
  .tuple(...MODULE_IDS.map(moduleKeysArb))
  .map((groups) => groups.flat());

const scenarioArb = selectionArb.chain((keys) =>
  fc.record({
    selected: fc.constant(new Set(keys)),
    systemKeys: fc.subarray(keys).map((subset) => new Set(subset)),
    moduleId: moduleIdArb,
    type: permissionTypeArb,
  }),
);

const keysOfModule = (keys: ReadonlySet<string>, moduleId: number) =>
  [...keys].filter((key) => key.startsWith(`${moduleId}:`));

describe('toggleGrant', () => {
  it('Feature: roles-module-refinements, Property 3: Alternar una selección respeta los permisos de sistema', () => {
    fc.assert(
      fc.property(scenarioArb, ({ selected, systemKeys, moduleId, type }) => {
        const result = toggleGrant(selected, moduleId, type, systemKeys);

        const keepsSystemKeys = [...systemKeys].every((key) => result.has(key));

        const keepsOtherModules = MODULE_IDS.filter((id) => id !== moduleId).every((id) => {
          const before = keysOfModule(selected, id).sort();
          const after = keysOfModule(result, id).sort();
          return before.join() === after.join();
        });

        const crudKey = buildPermissionKey(moduleId, 'CRUD');
        const conflictsRespectSystem = SINGLE_TYPES.every((single) => {
          const singleKey = buildPermissionKey(moduleId, single);
          const coexist = result.has(crudKey) && result.has(singleKey);
          return !coexist || systemKeys.has(crudKey) || systemKeys.has(singleKey);
        });

        return keepsSystemKeys && keepsOtherModules && conflictsRespectSystem;
      }),
      { numRuns: 100 },
    );
  });
});
