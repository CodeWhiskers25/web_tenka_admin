import { toRoleScope } from './role-scope.mapper';

describe('toRoleScope', () => {
  it('devuelve Global cuando companyId es nulo', () => {
    expect(toRoleScope({ companyId: null, isSystem: true }).label).toBe('Global');
  });

  it('devuelve Sistema cuando isSystem es true y hay companyId', () => {
    expect(toRoleScope({ companyId: 1, isSystem: true }).label).toBe('Sistema');
  });

  it('devuelve Compañía en los demás casos', () => {
    expect(toRoleScope({ companyId: 1, isSystem: false }).label).toBe('Compañía');
  });
});
