import { MenuCategory } from './menu-category.interface';

export interface MenuCategoryResponse {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  hasNextPage: boolean;
  categories: MenuCategory[];
}
