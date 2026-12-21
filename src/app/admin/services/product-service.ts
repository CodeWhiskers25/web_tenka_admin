import { HttpClient, HttpContext } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { catchError, map, Observable, of, timeout } from 'rxjs';
import { environment } from '../../../environments/environment';
import { buildPagedParams } from '../../shared/utils/http-params.utils';
import { omitAppliesToBranches } from '../../shared/utils/omit-applies-to-branches.util';
import { withCompanyId } from '../../shared/utils/with-company-id.util';
import { toImageCheckResult } from '../../shared/utils/to-image-check-result.util';
import { normalizeModifiers } from '../../shared/utils/normalize-modifiers.util';
import { cloneCatalogItem } from '../../shared/utils/clone-catalog-item.util';
import { HANDLE_ERROR_LOCALLY } from '../../shared/tokens/handle-error-locally.token';
import { normalizeCollectionClonedFromId } from '../utils/normalize-collection-cloned-from-id.util';
import { ImageUrlResponse } from '../../shared/interfaces/image-url-response.interface';
import { FileUploadService } from '../../shared/services/file-upload.service';
import { ProductType } from '../interfaces/product-type.type';
import { Product } from '../interfaces/product.interface';
import { ProductResponse } from '../interfaces/product-response.interface';
import { CreateProductBody } from '../interfaces/create-product-body.interface';
import { UpdateProductBody } from '../interfaces/update-product-body.interface';
import { AddComponentBody } from '../interfaces/add-component-body.interface';
import { UpdateComponentBody } from '../interfaces/update-component-body.interface';

@Injectable({
  providedIn: 'root'
})
export class ProductService {
  private http = inject(HttpClient);
  private baseUrl = environment.baseUrl;
  private fileUploadService = inject(FileUploadService);

  getProducts(
    companyId: number | null | undefined,
    page: number = 1,
    limit: number = 10,
    search: string = '',
    unitMeasure: string = '',
    isActive?: boolean,
    all: boolean = false,
    categoryId?: number,
    type?: ProductType
  ): Observable<ProductResponse> {
    let params = buildPagedParams(page, limit, search);

    if (unitMeasure)          params = params.set('unitMeasure', unitMeasure);
    if (isActive !== undefined) params = params.set('isActive', String(isActive));
    if (all)                  params = params.set('all', 'true');
    if (categoryId)           params = params.set('categoryId', String(categoryId));
    if (type)                 params = params.set('type', type);

    return withCompanyId(companyId, (id) =>
      this.http
        .get<ProductResponse>(`${this.baseUrl}/product/${id}`, { params })
        .pipe(
          map((resp) => normalizeCollectionClonedFromId(resp, 'products')),
          map((resp) => ({ ...resp, products: resp.products.map((product) => normalizeModifiers(product)) })),
        ),
    );
  }

  createProduct(companyId: number | null | undefined, body: CreateProductBody): Observable<Product> {
    return withCompanyId(companyId, (id) =>
      this.http.post<Product>(`${this.baseUrl}/product/${id}`, omitAppliesToBranches(body)),
    );
  }

  updateProduct(companyId: number | null | undefined, productId: number, body: Partial<UpdateProductBody>): Observable<Product> {
    return withCompanyId(companyId, (id) =>
      this.http.put<Product>(`${this.baseUrl}/product/${id}/${productId}`, omitAppliesToBranches(body)),
    );
  }

  deleteProduct(companyId: number | null | undefined, productId: number): Observable<void> {
    return withCompanyId(companyId, (id) =>
      this.http.delete<void>(`${this.baseUrl}/product/${id}/${productId}`),
    );
  }

  addComponent(companyId: number | null | undefined, body: AddComponentBody): Observable<void> {
    return withCompanyId(companyId, (id) =>
      this.http.post<void>(`${this.baseUrl}/product/${id}/component`, body),
    );
  }

  updateComponent(companyId: number | null | undefined, componentId: number, body: UpdateComponentBody): Observable<void> {
    return withCompanyId(companyId, (id) =>
      this.http.put<void>(`${this.baseUrl}/product/${id}/${componentId}/component`, body),
    );
  }

  removeComponent(companyId: number | null | undefined, componentId: number): Observable<void> {
    return withCompanyId(companyId, (id) =>
      this.http.delete<void>(`${this.baseUrl}/product/${id}/${componentId}/component`),
    );
  }

  uploadProductFile(companyId: number | null | undefined, productId: number, file: File): Observable<ImageUrlResponse> {
    return withCompanyId(companyId, (id) => this.fileUploadService.upload(id, 'product', productId, file));
  }

  getProductFileUrl(companyId: number | null | undefined, productId: number): Observable<ImageUrlResponse> {
    return withCompanyId(companyId, (id) => this.fileUploadService.getUrl(id, 'product', productId));
  }

  deleteProductFile(companyId: number | null | undefined, productId: number): Observable<void> {
    return withCompanyId(companyId, (id) => this.fileUploadService.delete(id, 'product', productId));
  }

  cloneProduct(companyId: number | null | undefined, productId: number, targetCompanyId: number): Observable<Product> {
    return withCompanyId(companyId, (id) =>
      cloneCatalogItem<Product>(this.http, this.baseUrl, 'product', id, productId, targetCompanyId),
    );
  }

  hasProductImage(companyId: number | null | undefined, productId: number): Observable<boolean | null> {
    const context = new HttpContext().set(HANDLE_ERROR_LOCALLY, true);
    return withCompanyId(companyId, (id) =>
      this.fileUploadService.getUrl(id, 'product', productId, context).pipe(
        timeout(10000),
        map(() => true),
        catchError((err) => of(toImageCheckResult(err))),
      ),
    );
  }
}
