import { ProductComponent } from './product-component.interface';
import { ProductCategory } from './product-category.interface';

export interface Product {
  id: number;
  name: string;
  code: string;
  description: string;
  unitMeasure: string;
  isActive: boolean;
  category: ProductCategory | null;
  components: ProductComponent[];
}
