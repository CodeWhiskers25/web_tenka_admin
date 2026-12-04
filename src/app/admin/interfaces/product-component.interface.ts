export interface ProductComponent {
  quantity: number;
  isActive: boolean;
  child: {
    id: number;
    name: string;
    code: string;
    unitMeasure: string;
    isActive: boolean;
  };
}
