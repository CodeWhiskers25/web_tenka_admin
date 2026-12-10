import { HttpClient } from '@angular/common/http';
import { inject, Injectable, signal } from '@angular/core';

import { environment } from '../../../environments/environment';
import { buildPagedParams } from '../../shared/utils/http-params.utils';
import { ImageUrlResponse } from '../../shared/interfaces/image-url-response.interface';
import { FileUploadService } from '../../shared/services/file-upload.service';
import { Company } from '../interfaces/company.interface';
import { Branch } from '../interfaces/branch.interface';
import { catchError, Observable, of } from 'rxjs';
import { Response } from '../interfaces/response.interface';

@Injectable({
  providedIn: 'root'
})
export class CompanyService {

  private http = inject(HttpClient);
  private baseUrl = environment.baseUrl;
  private fileUploadService = inject(FileUploadService);

  private static readonly ACTIVE_COMPANY_KEY = 'activeCompanyId';

  userCompany = signal<Company | null>(null);

  activeCompany = signal<Company | null>(null);

  isLoadingActiveCompany = signal<boolean>(false);
  activeCompanyError = signal<string | null>(null);


  loadUserCompany(companyId: number): void {
    this.fetchCompany(companyId).subscribe((company) => {
      if (!company) return;
      this.userCompany.set(company);
      const persistedId = this.getPersistedActiveCompanyId();
      if (persistedId != null && persistedId !== company.id) {
        this.restoreActiveCompany(persistedId, company);
      } else {
        this.setActiveCompany(company);
      }
    });
  }

  selectCompany(companyId: number): void {
    this.isLoadingActiveCompany.set(true);
    this.activeCompanyError.set(null);
    this.fetchCompany(companyId).subscribe((company) => {
      this.isLoadingActiveCompany.set(false);
      if (!company) {
        this.activeCompanyError.set('No se pudo cambiar la compañía activa.');
        return;
      }
      this.setActiveCompany(company);
    });
  }

  private restoreActiveCompany(persistedId: number, fallback: Company): void {
    this.fetchCompany(persistedId).subscribe((persisted) => {
      this.setActiveCompany(persisted ?? fallback);
    });
  }

  private setActiveCompany(company: Company): void {
    this.activeCompany.set(company);
    this.persistActiveCompanyId(company.id);
  }

  private persistActiveCompanyId(companyId: number): void {
    try {
      localStorage.setItem(CompanyService.ACTIVE_COMPANY_KEY, String(companyId));
    } catch {
    }
  }

  private getPersistedActiveCompanyId(): number | null {
    try {
      const raw = localStorage.getItem(CompanyService.ACTIVE_COMPANY_KEY);
      if (raw == null) return null;
      const id = Number(raw);
      return Number.isFinite(id) ? id : null;
    } catch {
      return null;
    }
  }

  private fetchCompany(companyId: number): Observable<Company | null> {
    return this.http
      .get<Company>(`${this.baseUrl}/company/my_company/${companyId}`)
      .pipe(catchError(() => of(null)));
  }

  getBranches(companyId: number, page: number = 1, limit: number = 10, search: string = ''): Observable<Response & {branches: Branch[]}> {
    let params = buildPagedParams(page, limit, search);

    return this.http.get<Response & {branches: Branch[]}>(
      `${this.baseUrl}/company/my_company/${companyId}/branches`,
      { params }
    ).pipe(
      catchError(() => of({ total: 0, page: 1, limit, totalPages: 0, hasNextPage: false, branches: [] }))
    );
  }

  createBranch(body: Branch): Observable<Branch> {
    return this.http.post<Branch>(`${this.baseUrl}/company/branches`, body);
  }

  uploadBranchFile(companyId: number, file: File): Observable<ImageUrlResponse> {
    return this.fileUploadService.upload(companyId, 'company', companyId, file);
  }

  getBranchFileUrl(companyId: number): Observable<ImageUrlResponse> {
    return this.fileUploadService.getUrl(companyId, 'company', companyId);
  }

  deleteBranchFile(companyId: number): Observable<void> {
    return this.fileUploadService.delete(companyId, 'company', companyId);
  }

  updateBranch(companyId: number, body: Branch): Observable<Branch> {
    return this.http.put<Branch>(`${this.baseUrl}/company/${companyId}`, body);
  }

  deleteBranch(companyId: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/company/${companyId}`);
  }
}
