import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { finalize, map, Observable } from 'rxjs';
import { AlertCustom } from '../../../shared/components/alert-custom/alert-custom';
import { BadgeCustom } from '../../../shared/components/badge-custom/badge-custom';
import { ButtonCustom } from '../../../shared/components/button-custom/button-custom';
import { ModalCustom } from '../../../shared/components/modal-custom/modal-custom';
import { TableCellDef } from '../../../shared/components/table-custom/table-cell-def.directive';
import { TableCustom } from '../../../shared/components/table-custom/table-custom';
import { createCompanyScopedList } from '../../../shared/utils/create-company-scoped-list.util';
import { extractErrorMessages } from '../../../shared/utils/extract-error-messages.util';
import { ModifierGroupForm } from '../../components/modifier-group-form/modifier-group-form';
import { ModifierOptionList } from '../../components/modifier-option-list/modifier-option-list';
import { MODIFIER_GROUP_TEXTS } from '../../constants/modifier-group-texts.constant';
import { ModifierGroup } from '../../interfaces/modifier-group.interface';
import { ModifierGroupFormValue } from '../../interfaces/modifier-group-form-value.interface';
import { ModifierService } from '../../services/modifier-service';
import { UserService } from '../../services/user-service';
const HTTP_NOT_FOUND = 404;
const HTTP_CONFLICT = 409;
@Component({
  selector: 'app-modifier-group-page',
  imports: [TableCustom, TableCellDef, BadgeCustom, ButtonCustom, AlertCustom, ModalCustom, ModifierGroupForm, ModifierOptionList],
  templateUrl: './modifier-group-page.html',
  styleUrl: './modifier-group-page.scss'
})
export class ModifierGroupPage {
  private modifierService = inject(ModifierService);
  private userService = inject(UserService);
  private list = createCompanyScopedList<void, ModifierGroup>({
    fetch: (companyId) =>
      this.modifierService.getGroups(companyId).pipe(map(items => ({ items, total: items.length }))),
    errorMessage: MODIFIER_GROUP_TEXTS.listError,
  });
  readonly texts = MODIFIER_GROUP_TEXTS;
  readonly columns = [
    { key: 'name', label: MODIFIER_GROUP_TEXTS.nameColumn, expand: true, sentenceCase: true },
    { key: 'isActive', label: MODIFIER_GROUP_TEXTS.activeColumn },
    { key: 'options', label: MODIFIER_GROUP_TEXTS.optionsColumn },
  ];
  groups = this.list.items;
  listError = this.list.error;
  isLoading = this.list.isLoading;
  companyId = this.list.companyId;
  canCreate = this.userService.hasPermission('modifier_group', 'C');
  canUpdate = this.userService.hasPermission('modifier_group', 'U');
  canDelete = this.userService.hasPermission('modifier_group', 'D');
  showForm = signal(false);
  selectedGroup = signal<ModifierGroup | null>(null);
  groupToDelete = signal<ModifierGroup | null>(null);
  isSaving = signal(false);
  formError = signal<string | null>(null);
  pageError = signal<string | null>(null);
  constructor() {
    this.reload();
  }
  reload(): void {
    this.list.reload();
  }
  newGroup(): void {
    this.openForm(null);
  }
  editGroup(group: ModifierGroup): void {
    this.openForm(group);
  }
  closeForm(): void {
    this.showForm.set(false);
    this.selectedGroup.set(null);
    this.formError.set(null);
  }
  saveGroup(value: ModifierGroupFormValue): void {
    const group = this.selectedGroup();
    const companyId = this.companyId();
    if (this.isSaving() || companyId === null) return;
    const request$ = group
      ? this.modifierService.updateGroup(companyId, group.id, value)
      : this.modifierService.createGroup(companyId, value);
    this.formError.set(null);
    this.run(request$, {
      onSuccess: () => this.closeForm(),
      onError: err => this.handleSaveError(err),
    });
  }
  askDelete(group: ModifierGroup): void {
    this.pageError.set(null);
    this.groupToDelete.set(group);
  }
  cancelDelete(): void {
    this.groupToDelete.set(null);
  }
  confirmDelete(): void {
    const group = this.groupToDelete();
    const companyId = this.companyId();
    if (this.isSaving() || group === null || companyId === null) return;
    this.run(this.modifierService.deleteGroup(companyId, group.id), {
      onSuccess: () => this.groupToDelete.set(null),
      onError: err => {
        this.groupToDelete.set(null);
        this.pageError.set(this.messageFor(err, MODIFIER_GROUP_TEXTS.deleteError));
        this.reloadIfNotFound(err);
      },
    });
  }
  private openForm(group: ModifierGroup | null): void {
    this.pageError.set(null);
    this.formError.set(null);
    this.selectedGroup.set(group);
    this.showForm.set(true);
  }
  private run<T>(
    request$: Observable<T>,
    handlers: { onSuccess: () => void; onError: (err: unknown) => void },
  ): void {
    this.isSaving.set(true);
    request$.pipe(finalize(() => this.isSaving.set(false))).subscribe({
      next: () => {
        handlers.onSuccess();
        this.reload();
      },
      error: handlers.onError,
    });
  }
  private handleSaveError(err: unknown): void {
    if (this.statusOf(err) === HTTP_CONFLICT) {
      this.formError.set(MODIFIER_GROUP_TEXTS.duplicateName);
      return;
    }
    if (this.statusOf(err) === HTTP_NOT_FOUND) {
      this.closeForm();
      this.pageError.set(this.messageFor(err, MODIFIER_GROUP_TEXTS.notFound));
      this.reload();
      return;
    }
    this.formError.set(this.messageFor(err, MODIFIER_GROUP_TEXTS.saveError));
  }
  private reloadIfNotFound(err: unknown): void {
    if (this.statusOf(err) === HTTP_NOT_FOUND) this.reload();
  }
  private statusOf(err: unknown): number | null {
    return err instanceof HttpErrorResponse ? err.status : null;
  }
  private messageFor(err: unknown, fallback: string): string {
    const messages = extractErrorMessages(err);
    return messages.length > 0 ? messages.join(' ') : fallback;
  }
}
