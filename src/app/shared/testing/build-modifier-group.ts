import { ModifierGroup } from '../../admin/interfaces/modifier-group.interface';

export const buildModifierGroup = (overrides: Partial<ModifierGroup> = {}): ModifierGroup => ({
  id: 1,
  name: 'Salsas',
  isActive: true,
  options: [
    { id: 10, productId: 100, name: 'Picante', isActive: true },
    { id: 11, productId: 101, name: 'Suave', isActive: false },
  ],
  ...overrides,
});
