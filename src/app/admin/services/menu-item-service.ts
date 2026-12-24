import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { buildPagedParams } from '../../shared/utils/http-params.utils';
import { withCompanyId } from '../../shared/utils/with-company-id.util';
import { normalizeModifierGroups } from '../../shared/utils/normalize-modifier-groups.util';
import { extractCollection } from '../../shared/utils/extract-collection.util';
import { MenuItem } from '../interfaces/menu-item.interface';
import { MenuItemResponse } from '../interfaces/menu-item-response.interface';
import { CreateMenuItemBody } from '../interfaces/create-menu-item-body.interface';
import { UpdateMenuItemBody } from '../interfaces/update-menu-item-body.interface';

@Injectable({
  providedIn: 'root'
})
export class MenuItemService {
  private http = inject(HttpClient);
  private baseUrl = environment.baseUrl;

  getMenuItems(
    companyId: number | null | undefined,
    menuId: number,
    page: number = 1,
    limit: number = 10,
    menuCategoryId?: number | null,
  ): Observable<MenuItemResponse> {
    let params = buildPagedParams(page, limit);
    if (menuCategoryId) params = params.set('menuCategoryId', String(menuCategoryId));
    return withCompanyId(companyId, (id) =>
      this.http
        .get<MenuItemResponse>(`${this.baseUrl}/menu/${id}/${menuId}/items`, { params })
        .pipe(map((resp) => ({ ...resp, items: extractCollection<MenuItem>(resp, 'items').map((item) => normalizeModifierGroups(item)) }))),
    );
  }

  createMenuItem(
    companyId: number | null | undefined,
    menuId: number,
    menuCategoryId: number,
    body: CreateMenuItemBody,
  ): Observable<unknown> {
    return withCompanyId(companyId, (id) =>
      this.http.post(`${this.baseUrl}/menu/${id}/${menuId}/category/${menuCategoryId}/item`, body),
    );
  }

  updateMenuItem(
    companyId: number | null | undefined,
    menuId: number,
    menuCategoryId: number,
    itemId: number,
    body: Partial<UpdateMenuItemBody>,
  ): Observable<unknown> {
    return withCompanyId(companyId, (id) =>
      this.http.put(`${this.baseUrl}/menu/${id}/${menuId}/category/${menuCategoryId}/item/${itemId}`, body),
    );
  }

  deleteMenuItem(
    companyId: number | null | undefined,
    menuId: number,
    menuCategoryId: number,
    itemId: number,
  ): Observable<unknown> {
    return withCompanyId(companyId, (id) =>
      this.http.delete(`${this.baseUrl}/menu/${id}/${menuId}/category/${menuCategoryId}/item/${itemId}`),
    );
  }
}
