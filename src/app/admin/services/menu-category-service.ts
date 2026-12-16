import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { buildPagedParams } from '../../shared/utils/http-params.utils';
import { withCompanyId } from '../../shared/utils/with-company-id.util';
import { extractCollection } from '../../shared/utils/extract-collection.util';
import { MenuCategory } from '../interfaces/menu-category.interface';
import { MenuCategoryResponse } from '../interfaces/menu-category-response.interface';
import { UpdateMenuCategoryBody } from '../interfaces/update-menu-category-body.interface';

@Injectable({
  providedIn: 'root'
})
export class MenuCategoryService {
  private http = inject(HttpClient);
  private baseUrl = environment.baseUrl;

  getMenuCategories(
    companyId: number | null | undefined,
    menuId: number,
    page: number = 1,
    limit: number = 25,
    search: string = '',
  ): Observable<MenuCategoryResponse> {
    const params = buildPagedParams(page, limit, search);
    return withCompanyId(companyId, (id) =>
      this.http
        .get<MenuCategoryResponse>(`${this.baseUrl}/menu/${id}/${menuId}/categories`, { params })
        .pipe(map((resp) => ({ ...resp, categories: extractCollection<MenuCategory>(resp, 'categories') }))),
    );
  }

  createMenuCategory(companyId: number | null | undefined, menuId: number, name: string): Observable<unknown> {
    return withCompanyId(companyId, (id) =>
      this.http.post(`${this.baseUrl}/menu/${id}/${menuId}/category`, { name }),
    );
  }

  updateMenuCategory(
    companyId: number | null | undefined,
    menuId: number,
    categoryId: number,
    body: Partial<UpdateMenuCategoryBody>,
  ): Observable<unknown> {
    return withCompanyId(companyId, (id) =>
      this.http.put(`${this.baseUrl}/menu/${id}/${menuId}/category/${categoryId}`, body),
    );
  }

  deleteMenuCategory(companyId: number | null | undefined, menuId: number, categoryId: number): Observable<unknown> {
    return withCompanyId(companyId, (id) =>
      this.http.delete(`${this.baseUrl}/menu/${id}/${menuId}/category/${categoryId}`),
    );
  }
}
