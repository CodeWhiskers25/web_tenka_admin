import { CategoryPublic } from '../interfaces/category-public.interface';
import { ProductPublic } from '../interfaces/product-public.interface';
import { MenuPublic } from '../interfaces/menu-public.interface';
import { PaymentMethod } from '../interfaces/payment-method.interface';
export type CatalogPublic = CategoryPublic | ProductPublic | MenuPublic | PaymentMethod;
