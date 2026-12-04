import { Product } from './product.interface';

export interface ProductResponse {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  hasNextPage: boolean;
  products: Product[];
}
