import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { buildPagedParams } from '../../shared/utils/http-params.utils';
import { omitAppliesToBranches } from '../../shared/utils/omit-applies-to-branches.util';
import { withCompanyId } from '../../shared/utils/with-company-id.util';
import { cloneCatalogItem } from '../../shared/utils/clone-catalog-item.util';
import { normalizeCollectionClonedFromId } from '../utils/normalize-collection-cloned-from-id.util';
import { ImageUrlResponse } from '../../shared/interfaces/image-url-response.interface';
import { FileUploadService } from '../../shared/services/file-upload.service';
import { Category } from '../interfaces/category.interface';
import { CategoryResponse } from '../interfaces/category-response.interface';
import { CreateCategoryBody } from '../interfaces/create-category-body.interface';
import { UpdateCategoryBody } from '../interfaces/update-category-body.interface';

@Injectable({
  providedIn: 'root'
})
export class CategoryService {
  private http = inject(HttpClient);
  private baseUrl = environment.baseUrl;
  private fileUploadService = inject(FileUploadService);

  getCategories(companyId: number | null | undefined, page: number = 1, limit: number = 25, all: boolean = false): Observable<CategoryResponse> {
    let params = buildPagedParams(page, limit);

    if (all) params = params.set('all', 'true');

    return withCompanyId(companyId, (id) =>
      this.http
        .get<CategoryResponse>(`${this.baseUrl}/category/${id}`, { params })
        .pipe(map((resp) => normalizeCollectionClonedFromId(resp, 'categories'))),
    );
  }

  createCategory(companyId: number | null | undefined, body: CreateCategoryBody): Observable<Category> {
    return withCompanyId(companyId, (id) =>
      this.http.post<Category>(`${this.baseUrl}/category/${id}`, omitAppliesToBranches(body)),
    );
  }

  updateCategory(companyId: number | null | undefined, categoryId: number, body: Partial<UpdateCategoryBody>): Observable<Category> {
    return withCompanyId(companyId, (id) =>
      this.http.put<Category>(`${this.baseUrl}/category/${id}/${categoryId}`, omitAppliesToBranches(body)),
    );
  }

  deleteCategory(companyId: number | null | undefined, categoryId: number): Observable<void> {
    return withCompanyId(companyId, (id) =>
      this.http.delete<void>(`${this.baseUrl}/category/${id}/${categoryId}`),
    );
  }

  uploadCategoryFile(companyId: number | null | undefined, categoryId: number, file: File): Observable<ImageUrlResponse> {
    return withCompanyId(companyId, (id) => this.fileUploadService.upload(id, 'category', categoryId, file));
  }

  getCategoryFileUrl(companyId: number | null | undefined, categoryId: number): Observable<ImageUrlResponse> {
    return withCompanyId(companyId, (id) => this.fileUploadService.getUrl(id, 'category', categoryId));
  }

  deleteCategoryFile(companyId: number | null | undefined, categoryId: number): Observable<void> {
    return withCompanyId(companyId, (id) => this.fileUploadService.delete(id, 'category', categoryId));
  }

  cloneCategory(companyId: number | null | undefined, categoryId: number, targetCompanyId: number): Observable<Category> {
    return withCompanyId(companyId, (id) =>
      cloneCatalogItem<Category>(this.http, this.baseUrl, 'category', id, categoryId, targetCompanyId),
    );
  }
}
