import { Category } from './category.interface';

export interface CategoryResponse {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  hasNextPage: boolean;
  categories: Category[];
}
