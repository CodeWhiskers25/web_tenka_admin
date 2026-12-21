import { describeImagePageBehavior } from '../../../shared/testing/image-page/describe-image-page-behavior';
import { Category } from '../../interfaces/category.interface';
import { CategoryPage } from './category-page';

const category: Category = { id: 5, name: 'Bebidas', description: '', isActive: true, isSystem: false, clonedFromId: null };

describeImagePageBehavior<CategoryPage>({
  resourceType: 'category',
  pageClass: CategoryPage,
  entity: category,
  edit: (page) => page.editCategory(category),
});
