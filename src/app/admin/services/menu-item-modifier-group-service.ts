import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { withCompanyId } from '../../shared/utils/with-company-id.util';
import { CreateMenuItemModifierGroupBody } from '../interfaces/create-menu-item-modifier-group-body.interface';
import { UpdateMenuItemModifierGroupBody } from '../interfaces/update-menu-item-modifier-group-body.interface';
import { CreateMenuItemModifierOptionBody } from '../interfaces/create-menu-item-modifier-option-body.interface';
import { UpdateMenuItemModifierOptionBody } from '../interfaces/update-menu-item-modifier-option-body.interface';

@Injectable({
  providedIn: 'root'
})
export class MenuItemModifierGroupService {
  private http = inject(HttpClient);
  private baseUrl = environment.baseUrl;

  addGroup(
    companyId: number | null | undefined,
    menuId: number,
    menuCategoryId: number,
    itemId: number,
    body: CreateMenuItemModifierGroupBody,
  ): Observable<unknown> {
    return withCompanyId(companyId, (id) =>
      this.http.post(this.groupsUrl(id, menuId, menuCategoryId, itemId), body),
    );
  }

  updateGroup(
    companyId: number | null | undefined,
    menuId: number,
    menuCategoryId: number,
    itemId: number,
    groupId: number,
    body: UpdateMenuItemModifierGroupBody,
  ): Observable<unknown> {
    return withCompanyId(companyId, (id) =>
      this.http.put(`${this.groupsUrl(id, menuId, menuCategoryId, itemId)}/${groupId}`, body),
    );
  }

  removeGroup(
    companyId: number | null | undefined,
    menuId: number,
    menuCategoryId: number,
    itemId: number,
    groupId: number,
  ): Observable<unknown> {
    return withCompanyId(companyId, (id) =>
      this.http.delete(`${this.groupsUrl(id, menuId, menuCategoryId, itemId)}/${groupId}`),
    );
  }

  addOption(
    companyId: number | null | undefined,
    menuId: number,
    menuCategoryId: number,
    itemId: number,
    groupId: number,
    body: CreateMenuItemModifierOptionBody,
  ): Observable<unknown> {
    return withCompanyId(companyId, (id) =>
      this.http.post(this.optionsUrl(id, menuId, menuCategoryId, itemId, groupId), body),
    );
  }

  updateOption(
    companyId: number | null | undefined,
    menuId: number,
    menuCategoryId: number,
    itemId: number,
    groupId: number,
    optionId: number,
    body: UpdateMenuItemModifierOptionBody,
  ): Observable<unknown> {
    return withCompanyId(companyId, (id) =>
      this.http.put(`${this.optionsUrl(id, menuId, menuCategoryId, itemId, groupId)}/${optionId}`, body),
    );
  }

  removeOption(
    companyId: number | null | undefined,
    menuId: number,
    menuCategoryId: number,
    itemId: number,
    groupId: number,
    optionId: number,
  ): Observable<unknown> {
    return withCompanyId(companyId, (id) =>
      this.http.delete(`${this.optionsUrl(id, menuId, menuCategoryId, itemId, groupId)}/${optionId}`),
    );
  }

  private groupsUrl(companyId: number, menuId: number, menuCategoryId: number, itemId: number): string {
    return `${this.baseUrl}/menu/${companyId}/${menuId}/category/${menuCategoryId}/item/${itemId}/modifier-group`;
  }

  private optionsUrl(companyId: number, menuId: number, menuCategoryId: number, itemId: number, groupId: number): string {
    return `${this.groupsUrl(companyId, menuId, menuCategoryId, itemId)}/${groupId}/option`;
  }
}
