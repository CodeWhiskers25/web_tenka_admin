import { ModifierOption } from './modifier-option.interface';

export interface ModifierGroup {
  id: number;
  name: string;
  isActive: boolean;
  options: ModifierOption[];
}
