import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { withCompanyId } from '../../shared/utils/with-company-id.util';
import { CreateMenuItemModifierBody } from '../interfaces/create-menu-item-modifier-body.interface';
import { UpdateMenuItemModifierBody } from '../interfaces/update-menu-item-modifier-body.interface';
@Injectable({
  providedIn: 'root'
})
export class MenuItemModifierService {
  private http = inject(HttpClient);
  private baseUrl = environment.baseUrl;
  addModifier(
    companyId: number | null | undefined,
    menuId: number,
    menuCategoryId: number,
    itemId: number,
    body: CreateMenuItemModifierBody,
  ): Observable<unknown> {
    return withCompanyId(companyId, (id) =>
      this.http.post(`${this.modifiersUrl(id, menuId, menuCategoryId, itemId)}`, body),
    );
  }
  updateModifier(
    companyId: number | null | undefined,
    menuId: number,
    menuCategoryId: number,
    itemId: number,
    modifierId: number,
    body: UpdateMenuItemModifierBody,
  ): Observable<unknown> {
    return withCompanyId(companyId, (id) =>
      this.http.put(`${this.modifiersUrl(id, menuId, menuCategoryId, itemId)}/${modifierId}`, body),
    );
  }
  removeModifier(
    companyId: number | null | undefined,
    menuId: number,
    menuCategoryId: number,
    itemId: number,
    modifierId: number,
  ): Observable<unknown> {
    return withCompanyId(companyId, (id) =>
      this.http.delete(`${this.modifiersUrl(id, menuId, menuCategoryId, itemId)}/${modifierId}`),
    );
  }
  private modifiersUrl(companyId: number, menuId: number, menuCategoryId: number, itemId: number): string {
    return `${this.baseUrl}/menu/${companyId}/${menuId}/category/${menuCategoryId}/item/${itemId}/modifier`;
  }
}
