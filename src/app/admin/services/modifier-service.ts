import { HttpClient, HttpContext } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { HANDLE_ERROR_LOCALLY } from '../../shared/tokens/handle-error-locally.token';
import { withCompanyId } from '../../shared/utils/with-company-id.util';
import { ModifierGroup } from '../interfaces/modifier-group.interface';
import { ProductModifier } from '../interfaces/product-modifier.interface';
import { CreateModifierGroupBody } from '../interfaces/create-modifier-group-body.interface';
import { UpdateModifierGroupBody } from '../interfaces/update-modifier-group-body.interface';
import { AddModifierOptionBody } from '../interfaces/add-modifier-option-body.interface';
import { UpdateModifierOptionBody } from '../interfaces/update-modifier-option-body.interface';
import { CreateAssignmentBody } from '../interfaces/create-assignment-body.interface';
import { UpdateAssignmentBody } from '../interfaces/update-assignment-body.interface';
import { ValidateSelectionBody } from '../interfaces/validate-selection-body.interface';
import { SelectionResult } from '../interfaces/selection-result.interface';
import { MessageResponse } from '../interfaces/message-response.interface';

@Injectable({
  providedIn: 'root'
})
export class ModifierService {
  private http = inject(HttpClient);
  private baseUrl = environment.baseUrl;
  private localErrors = { context: new HttpContext().set(HANDLE_ERROR_LOCALLY, true) };

  getGroups(companyId: number | null | undefined): Observable<ModifierGroup[]> {
    return withCompanyId(companyId, (id) =>
      this.http.get<ModifierGroup[]>(`${this.baseUrl}/modifier/${id}`),
    );
  }

  createGroup(companyId: number | null | undefined, body: CreateModifierGroupBody): Observable<ModifierGroup> {
    return withCompanyId(companyId, (id) =>
      this.http.post<ModifierGroup>(`${this.baseUrl}/modifier/${id}`, body, this.localErrors),
    );
  }

  updateGroup(companyId: number | null | undefined, groupId: number, body: UpdateModifierGroupBody): Observable<ModifierGroup> {
    return withCompanyId(companyId, (id) =>
      this.http.put<ModifierGroup>(`${this.baseUrl}/modifier/${id}/${groupId}`, body, this.localErrors),
    );
  }

  deleteGroup(companyId: number | null | undefined, groupId: number): Observable<MessageResponse> {
    return withCompanyId(companyId, (id) =>
      this.http.delete<MessageResponse>(`${this.baseUrl}/modifier/${id}/${groupId}`, this.localErrors),
    );
  }

  addOption(companyId: number | null | undefined, groupId: number, body: AddModifierOptionBody): Observable<ModifierGroup> {
    return withCompanyId(companyId, (id) =>
      this.http.post<ModifierGroup>(`${this.baseUrl}/modifier/${id}/${groupId}/option`, body, this.localErrors),
    );
  }

  updateOption(companyId: number | null | undefined, groupId: number, optionId: number, body: UpdateModifierOptionBody): Observable<ModifierGroup> {
    return withCompanyId(companyId, (id) =>
      this.http.put<ModifierGroup>(`${this.baseUrl}/modifier/${id}/${groupId}/option/${optionId}`, body, this.localErrors),
    );
  }

  removeOption(companyId: number | null | undefined, groupId: number, optionId: number): Observable<MessageResponse> {
    return withCompanyId(companyId, (id) =>
      this.http.delete<MessageResponse>(`${this.baseUrl}/modifier/${id}/${groupId}/option/${optionId}`, this.localErrors),
    );
  }

  getProductAssignments(companyId: number | null | undefined, productId: number): Observable<ProductModifier[]> {
    return withCompanyId(companyId, (id) =>
      this.http.get<ProductModifier[]>(`${this.baseUrl}/modifier/${id}/product/${productId}`),
    );
  }

  createAssignment(companyId: number | null | undefined, productId: number, body: CreateAssignmentBody): Observable<ProductModifier> {
    return withCompanyId(companyId, (id) =>
      this.http.post<ProductModifier>(`${this.baseUrl}/modifier/${id}/product/${productId}/assignment`, body, this.localErrors),
    );
  }

  updateAssignment(companyId: number | null | undefined, productId: number, assignmentId: number, body: UpdateAssignmentBody): Observable<ProductModifier> {
    return withCompanyId(companyId, (id) =>
      this.http.put<ProductModifier>(`${this.baseUrl}/modifier/${id}/product/${productId}/assignment/${assignmentId}`, body, this.localErrors),
    );
  }

  removeAssignment(companyId: number | null | undefined, productId: number, assignmentId: number): Observable<MessageResponse> {
    return withCompanyId(companyId, (id) =>
      this.http.delete<MessageResponse>(`${this.baseUrl}/modifier/${id}/product/${productId}/assignment/${assignmentId}`, this.localErrors),
    );
  }

  validateSelection(companyId: number | null | undefined, menuItemId: number, body: ValidateSelectionBody): Observable<SelectionResult> {
    return withCompanyId(companyId, (id) =>
      this.http.post<SelectionResult>(`${this.baseUrl}/modifier/${id}/menu-item/${menuItemId}/selection`, body, this.localErrors),
    );
  }
}
