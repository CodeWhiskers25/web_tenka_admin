import { Menu } from './menu.interface';

export interface MenuResponse {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  hasNextPage: boolean;
  menus: Menu[];
}
