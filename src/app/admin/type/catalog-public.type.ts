import { CategoryPublic } from '../interfaces/category-public.interface';
import { ProductPublic } from '../interfaces/product-public.interface';
import { MenuPublic } from '../interfaces/menu-public.interface';

export type CatalogPublic = CategoryPublic | ProductPublic | MenuPublic;
