export interface ProductListParams {
  page: number;
  limit: number;
  search: string;
  unitMeasure: string;
  isActive: boolean | undefined;
  categoryId: number | undefined;
}
