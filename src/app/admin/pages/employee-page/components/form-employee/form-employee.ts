import { Component, inject, input, output, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  AbstractControl,
  FormBuilder,
  FormControl,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import {
  catchError,
  debounceTime,
  distinctUntilChanged,
  EMPTY,
  finalize,
  of,
  switchMap,
} from 'rxjs';

import { ButtonCustom } from '../../../../../shared/components/button-custom/button-custom';
import { InputCustom } from '../../../../../shared/components/input-custom/input-custom';
import { SelectCustom } from '../../../../../shared/components/select-custom/select-custom';
import { SelectOption } from '../../../../../shared/interfaces/select-option.interface';
import { getControl } from '../../../../../shared/utils/form-utils';
import { idsCountValidator } from '../../../../../shared/utils/ids-count.validator';
import { Role } from '../../../../interfaces/role.interface';
import { RoleSelector } from '../role-selector/role-selector';
import { EmployeeService } from '../../../../services/employee-service';
import { DocumentType } from '../../../../interfaces/document-type.type';
import { EmployeeCreateRequest } from '../../../../interfaces/employee-create-request.interface';
import { EmployeeCreateResponse } from '../../../../interfaces/employee-create-response.interface';
import { UserDocumentView } from '../../../../interfaces/user-document-view.interface';

@Component({
  selector: 'app-form-employee',
  imports: [ReactiveFormsModule, ButtonCustom, InputCustom, SelectCustom, RoleSelector],
  templateUrl: './form-employee.html',
  styleUrl: './form-employee.scss',
})
export class FormEmployee {
  private fb = inject(FormBuilder);
  private employeeService = inject(EmployeeService);

  companyId = input.required<number>();
  roles = input<Role[]>([]);
  isLoadingRoles = input(false);

  saved = output<EmployeeCreateResponse>();
  cancel = output<void>();

  isCreating = signal(false);
  isSearching = signal(false);
  foundUserId = signal<number | null>(null);
  documentChecked = signal(false);

  static readonly DOCUMENT_TYPES: readonly DocumentType[] = ['CC', 'PP', 'TI', 'RC'];
  static readonly PERSONAL_FIELDS = [
    'firstName',
    'middleName',
    'lastName',
    'secondLastName',
  ] as const;

  readonly DOC_TYPE_OPTIONS: SelectOption[] = FormEmployee.DOCUMENT_TYPES.map(
    (value) => ({ value, label: value }),
  );

  private static documentTypeValidator(
    control: AbstractControl,
  ): ValidationErrors | null {
    const value = control.value as DocumentType;
    return FormEmployee.DOCUMENT_TYPES.includes(value)
      ? null
      : { documentType: true };
  }

  form = this.fb.group({
    userName: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(50)]],
    document: ['', [Validators.required, Validators.minLength(5), Validators.maxLength(20)]],
    password: ['', [Validators.required, Validators.minLength(8), Validators.maxLength(64)]],
    firstName: [{ value: '', disabled: true }, [Validators.required]],
    middleName: [{ value: '', disabled: true }],
    lastName: [{ value: '', disabled: true }, [Validators.required]],
    secondLastName: [{ value: '', disabled: true }],
    documentType: ['', [Validators.required, FormEmployee.documentTypeValidator]],
    roleIds: [[] as number[], [idsCountValidator(1, 50)]],
  });

  constructor() {
    this.getControl('document').valueChanges
      .pipe(
        debounceTime(400),
        distinctUntilChanged(),
        switchMap((value) => this.searchByDocument(value ?? '')),
        takeUntilDestroyed(),
      )
      .subscribe((user) => this.applyLookupResult(user));
  }

  getControl(name: keyof typeof this.form.controls): FormControl {
    return getControl(this.form, name);
  }

  onRolesChange(roleIds: number[]): void {
    const control = this.getControl('roleIds');
    control.setValue(roleIds);
    control.markAsTouched();
  }

  isExistingUser(): boolean {
    return this.foundUserId() != null;
  }

  arePersonalFieldsEditable(): boolean {
    return this.documentChecked() && !this.isExistingUser();
  }

  isSubmitDisabled(): boolean {
    return (
      this.isCreating() ||
      this.isSearching() ||
      !this.documentChecked() ||
      this.roles().length === 0 ||
      this.getControl('roleIds').invalid
    );
  }

  private searchByDocument(rawDocument: string) {
    const document = rawDocument.trim();
    this.resetLookupState();

    const documentControl = this.getControl('document');
    if (document.length < 5 || documentControl.invalid) {
      return of<UserDocumentView | null>(null);
    }

    const documentType = this.currentDocumentType();
    this.isSearching.set(true);

    return this.employeeService
      .getUserByDocument(document, documentType)
      .pipe(
        catchError(() => of<UserDocumentView | null>(null)),
        finalize(() => this.isSearching.set(false)),
      );
  }

  private applyLookupResult(user: UserDocumentView | null): void {
    const documentControl = this.getControl('document');
    if (documentControl.invalid || !documentControl.value?.trim()) {
      this.documentChecked.set(false);
      return;
    }

    this.documentChecked.set(true);

    if (user) {
      this.foundUserId.set(user.id);
      this.fillPersonalFields(user);
      this.disablePersonalFields();
      return;
    }

    this.foundUserId.set(null);
    this.clearPersonalFields();
    this.enablePersonalFields();
  }

  private currentDocumentType(): DocumentType | undefined {
    const value = this.getControl('documentType').value as DocumentType;
    return FormEmployee.DOCUMENT_TYPES.includes(value) ? value : undefined;
  }

  private fillPersonalFields(user: UserDocumentView): void {
    this.form.patchValue({
      documentType: user.documentType,
      firstName: user.firstName,
      middleName: user.middleName ?? '',
      lastName: user.lastName,
      secondLastName: user.secondLastName ?? '',
    });
  }

  private clearPersonalFields(): void {
    this.form.patchValue({
      firstName: '',
      middleName: '',
      lastName: '',
      secondLastName: '',
    });
  }

  private enablePersonalFields(): void {
    for (const name of FormEmployee.PERSONAL_FIELDS) {
      this.getControl(name).enable({ emitEvent: false });
    }
  }

  private disablePersonalFields(): void {
    for (const name of FormEmployee.PERSONAL_FIELDS) {
      this.getControl(name).disable({ emitEvent: false });
    }
  }

  private resetLookupState(): void {
    this.documentChecked.set(false);
    this.foundUserId.set(null);
    this.clearPersonalFields();
    this.disablePersonalFields();
  }

  onSubmit(): void {
    this.form.markAllAsTouched();
    if (this.form.invalid || this.isSubmitDisabled()) return;

    this.isCreating.set(true);

    this.employeeService
      .createEmployee(this.companyId(), this.buildCreateRequest())
      .pipe(
        catchError(() => EMPTY),
        finalize(() => this.isCreating.set(false)),
      )
      .subscribe({
        next: (resp) => this.saved.emit(resp),
      });
  }

  onCancel(): void {
    this.cancel.emit();
  }

  private buildCreateRequest(): EmployeeCreateRequest {
    const v = this.form.getRawValue();

    const body: EmployeeCreateRequest = {
      userName: v.userName!.trim(),
      password: v.password!,
      roleIds: [...new Set(v.roleIds!)],
      document: v.document!.trim(),
      documentType: v.documentType as DocumentType,
      firstName: v.firstName!.trim(),
      lastName: v.lastName!.trim(),
    };

    const middleName = v.middleName?.trim();
    if (middleName) body.middleName = middleName;

    const secondLastName = v.secondLastName?.trim();
    if (secondLastName) body.secondLastName = secondLastName;

    return body;
  }
}
