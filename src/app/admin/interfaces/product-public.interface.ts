import { ProductCategory } from './product-category.interface';
import { ProductComponent } from './product-component.interface';

export interface ProductPublic {
  id: number;
  name: string;
  code: string;
  description: string;
  unitMeasure: string;
  isActive: boolean;
  category: ProductCategory | null;
  clonedFromId: number | null;
  components: ProductComponent[];
}
