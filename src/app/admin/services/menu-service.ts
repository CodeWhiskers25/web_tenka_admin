import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { buildPagedParams } from '../../shared/utils/http-params.utils';
import { omitAppliesToBranches } from '../../shared/utils/omit-applies-to-branches.util';
import { withCompanyId } from '../../shared/utils/with-company-id.util';
import { cloneCatalogItem } from '../../shared/utils/clone-catalog-item.util';
import { extractCollection } from '../../shared/utils/extract-collection.util';
import { normalizeCollectionClonedFromId } from '../utils/normalize-collection-cloned-from-id.util';
import { Menu } from '../interfaces/menu.interface';
import { MenuResponse } from '../interfaces/menu-response.interface';
import { MenuItem } from '../interfaces/menu-item.interface';
import { MenuItemResponse } from '../interfaces/menu-item-response.interface';

@Injectable({
  providedIn: 'root'
})
export class MenuService {
  private http = inject(HttpClient);
  private baseUrl = environment.baseUrl;

  getMenus(companyId: number | null | undefined, page: number = 1, limit: number = 25, search: string = ''): Observable<MenuResponse> {
    const params = buildPagedParams(page, limit, search);

    return withCompanyId(companyId, (id) =>
      this.http
        .get<MenuResponse>(`${this.baseUrl}/menu/${id}`, { params })
        .pipe(map((resp) => normalizeCollectionClonedFromId(resp, 'menus'))),
    );
  }

  createMenu(companyId: number | null | undefined, name: string): Observable<Menu> {
    return withCompanyId(companyId, (id) => this.http.post<Menu>(`${this.baseUrl}/menu/${id}`, { name }));
  }

  updateMenu(companyId: number | null | undefined, menuId: number, body: Partial<{ name: string; isActive: boolean }>): Observable<Menu> {
    return withCompanyId(companyId, (id) =>
      this.http.put<Menu>(`${this.baseUrl}/menu/${id}/${menuId}`, omitAppliesToBranches(body)),
    );
  }

  deleteMenu(companyId: number | null | undefined, menuId: number): Observable<void> {
    return withCompanyId(companyId, (id) => this.http.delete<void>(`${this.baseUrl}/menu/${id}/${menuId}`));
  }

  getMenuItems(companyId: number | null | undefined, menuId: number, page: number = 1, limit: number = 10): Observable<MenuItemResponse> {
    const params = buildPagedParams(page, limit);
    return withCompanyId(companyId, (id) =>
      this.http
        .get<MenuItemResponse>(`${this.baseUrl}/menu/${id}/${menuId}`, { params })
        .pipe(map((resp) => ({ ...resp, menus: extractCollection<MenuItem>(resp, 'menus') }))),
    );
  }

  cloneMenu(companyId: number | null | undefined, menuId: number, targetCompanyId: number): Observable<Menu> {
    return withCompanyId(companyId, (id) =>
      cloneCatalogItem<Menu>(this.http, this.baseUrl, 'menu', id, menuId, targetCompanyId),
    );
  }
}
