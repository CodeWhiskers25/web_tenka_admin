import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { buildPagedParams } from '../../shared/utils/http-params.utils';
import { omitAppliesToBranches } from '../../shared/utils/omit-applies-to-branches.util';
import { withCompanyId } from '../../shared/utils/with-company-id.util';
import { cloneCatalogItem } from '../../shared/utils/clone-catalog-item.util';
import { Menu } from '../interfaces/menu.interface';
import { MenuResponse } from '../interfaces/menu-response.interface';

@Injectable({
  providedIn: 'root'
})
export class MenuService {
  private http = inject(HttpClient);
  private baseUrl = environment.baseUrl;

  getMenus(companyId: number | null | undefined, page: number = 1, limit: number = 25, search: string = ''): Observable<MenuResponse> {
    const params = buildPagedParams(page, limit, search);

    return withCompanyId(companyId, (id) =>
      this.http.get<MenuResponse>(`${this.baseUrl}/menu/${id}`, { params }),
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

  cloneMenu(companyId: number | null | undefined, menuId: number, targetCompanyId: number): Observable<Menu> {
    return withCompanyId(companyId, (id) =>
      cloneCatalogItem<Menu>(this.http, this.baseUrl, 'menu', id, menuId, targetCompanyId),
    );
  }
}
