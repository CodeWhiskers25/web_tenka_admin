export interface Category {
  id: number;
  name: string;
  description: string;
  isActive: boolean;
  clonedFromId: number | null;
}
