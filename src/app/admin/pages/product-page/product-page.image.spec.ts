import { describeImagePageBehavior } from '../../../shared/testing/image-page/describe-image-page-behavior';
import { Product } from '../../interfaces/product.interface';
import { ProductPage } from './product-page';

const product = {
  id: 5,
  code: 'P5',
  name: 'Agua',
  description: '',
  unitMeasure: 'l',
  isActive: true,
  category: { id: 3, name: 'Bebidas' },
  clonedFromId: null,
  components: [],
} as unknown as Product;

describeImagePageBehavior<ProductPage>({
  resourceType: 'product',
  pageClass: ProductPage,
  entity: product,
  edit: (page) => page.editProduct(product),
});
