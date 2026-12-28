import { inject, Injectable } from '@angular/core';
import { Observable, timeout } from 'rxjs';
import { CategoryService } from './category-service';
import { ProductService } from './product-service';
import { MenuService } from './menu-service';
import { PaymentMethodService } from './payment-method-service';
import { CatalogKind } from '../type/catalog-kind.type';
import { CatalogPublic } from '../type/catalog-public.type';

@Injectable({
  providedIn: 'root'
})
export class CatalogCloneService {
  private categoryService = inject(CategoryService);
  private productService = inject(ProductService);
  private menuService = inject(MenuService);
  private paymentMethodService = inject(PaymentMethodService);

  clone(kind: CatalogKind, companyId: number, id: number, targetCompanyId: number): Observable<CatalogPublic> {
    const handlers: Record<CatalogKind, () => Observable<unknown>> = {
      category: () => this.categoryService.cloneCategory(companyId, id, targetCompanyId),
      product: () => this.productService.cloneProduct(companyId, id, targetCompanyId),
      menu: () => this.menuService.cloneMenu(companyId, id, targetCompanyId),
      payment_method: () => this.paymentMethodService.clonePaymentMethod(companyId, id, targetCompanyId),
    };
    return handlers[kind]() as Observable<CatalogPublic>;
  }

  activate(kind: CatalogKind, targetCompanyId: number, copyId: number): Observable<unknown> {
    const body = { isActive: true };
    const handlers: Record<CatalogKind, () => Observable<unknown>> = {
      category: () => this.categoryService.updateCategory(targetCompanyId, copyId, body),
      product: () => this.productService.updateProduct(targetCompanyId, copyId, body),
      menu: () => this.menuService.updateMenu(targetCompanyId, copyId, body),
      payment_method: () => this.paymentMethodService.setPaymentMethodActive(targetCompanyId, copyId, true),
    };
    return handlers[kind]().pipe(timeout(30000));
  }

  checkProductImage(targetCompanyId: number, copyId: number): Observable<boolean | null> {
    return this.productService.hasProductImage(targetCompanyId, copyId);
  }
}
