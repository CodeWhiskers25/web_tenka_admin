export interface UpdateProductBody {
  name: string;
  code: string;
  description: string;
  unitMeasure: string;
  categoryId: string;
  isActive?: boolean;
}
