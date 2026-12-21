import { ProductComponent } from './product-component.interface';
import { ProductModifier } from './product-modifier.interface';
import { ProductCategory } from './product-category.interface';

export interface Product {
  id: number;
  name: string;
  code: string;
  description: string;
  unitMeasure: string;
  isActive: boolean;
  clonedFromId: number | null;
  category: ProductCategory | null;
  components: ProductComponent[];
  modifiers: ProductModifier[];
}
