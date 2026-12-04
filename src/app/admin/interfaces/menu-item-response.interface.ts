import { MenuItem } from './menu-item.interface';

export interface MenuItemResponse {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  hasNextPage: boolean;
  menus: MenuItem[];
}
