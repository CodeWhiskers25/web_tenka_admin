import { Component, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { catchError, finalize, Observable, of } from 'rxjs';
import { AlertCustom } from '../../../shared/components/alert-custom/alert-custom';
import { ButtonCustom } from '../../../shared/components/button-custom/button-custom';
import { ModalCustom } from '../../../shared/components/modal-custom/modal-custom';
import { isSelectionRequired } from '../../../shared/utils/is-selection-required.util';
import { PRODUCT_MODIFIER_TEXTS } from '../../constants/product-modifier-texts.constant';
import { CreateAssignmentBody } from '../../interfaces/create-assignment-body.interface';
import { ModifierGroup } from '../../interfaces/modifier-group.interface';
import { Product } from '../../interfaces/product.interface';
import { ProductModifier } from '../../interfaces/product-modifier.interface';
import { CategoryService } from '../../services/category-service';
import { ModifierService } from '../../services/modifier-service';
import { UserService } from '../../services/user-service';
import { resolveSystemCategoryId } from '../../utils/resolve-system-category-id.util';
import { resolveAssignmentErrors } from '../../utils/resolve-assignment-errors.util';
import { ProductModifierForm } from '../product-modifier-form/product-modifier-form';

const PRODUCT_MODIFIER_MODULE = 'product_modifier';

@Component({
  selector: 'app-product-modifier-panel',
  imports: [AlertCustom, ButtonCustom, ModalCustom, ProductModifierForm],
  templateUrl: './product-modifier-panel.html',
  styleUrl: './product-modifier-panel.scss'
})
export class ProductModifierPanel {
  private modifierService = inject(ModifierService);
  private categoryService = inject(CategoryService);
  private userService = inject(UserService);

  companyId = input.required<number>();
  product = input.required<Product>();

  readonly texts = PRODUCT_MODIFIER_TEXTS;
  readonly isSelectionRequired = isSelectionRequired;

  canRead = this.userService.hasPermission(PRODUCT_MODIFIER_MODULE, 'R');
  canCreate = this.userService.hasPermission(PRODUCT_MODIFIER_MODULE, 'C');
  canUpdate = this.userService.hasPermission(PRODUCT_MODIFIER_MODULE, 'U');
  canDelete = this.userService.hasPermission(PRODUCT_MODIFIER_MODULE, 'D');

  assignments = signal<ProductModifier[]>([]);
  groups = signal<ModifierGroup[]>([]);
  systemCategoryId = signal<number | null>(null);
  isFormOpen = signal(false);
  editing = signal<ProductModifier | null>(null);
  pendingRemoval = signal<ProductModifier | null>(null);
  isSaving = signal(false);
  isRemoving = signal(false);
  formErrors = signal<string[]>([]);
  panelErrors = signal<string[]>([]);

  isSystemProduct = computed(() => {
    const systemId = this.systemCategoryId();
    return systemId !== null && this.product().category?.id === systemId;
  });
  isVisible = computed(() => this.canRead() && !this.isSystemProduct());
  availableGroups = computed(() => {
    const assignedIds = new Set(this.assignments().map((assignment) => assignment.groupId));
    const editingGroupId = this.editing()?.groupId;
    return this.groups().filter(
      (group) => group.id === editingGroupId || (group.isActive && !assignedIds.has(group.id)),
    );
  });

  constructor() {
    effect(() => {
      const companyId = this.companyId();
      const productId = this.product().id;
      if (!this.canRead()) return;
      untracked(() => this.loadPanel(companyId, productId));
    });
  }

  openCreate(): void {
    this.openForm(null);
  }

  openEdit(assignment: ProductModifier): void {
    this.openForm(assignment);
  }

  closeForm(): void {
    this.isFormOpen.set(false);
    this.editing.set(null);
    this.formErrors.set([]);
  }

  save(body: CreateAssignmentBody): void {
    const editing = this.editing();
    const productId = this.product().id;
    const request$: Observable<ProductModifier> = editing
      ? this.modifierService.updateAssignment(this.companyId(), productId, editing.assignmentId, {
          minSelection: body.minSelection,
          maxSelection: body.maxSelection,
        })
      : this.modifierService.createAssignment(this.companyId(), productId, body);
    this.formErrors.set([]);
    this.isSaving.set(true);
    request$.pipe(finalize(() => this.isSaving.set(false))).subscribe({
      next: () => {
        this.closeForm();
        this.reloadAssignments();
      },
      error: (error: unknown) => this.formErrors.set(resolveAssignmentErrors(error)),
    });
  }

  askRemoval(assignment: ProductModifier): void {
    this.pendingRemoval.set(assignment);
  }

  cancelRemoval(): void {
    this.pendingRemoval.set(null);
  }

  confirmRemoval(): void {
    const assignment = this.pendingRemoval();
    if (!assignment) return;
    this.panelErrors.set([]);
    this.isRemoving.set(true);
    this.modifierService
      .removeAssignment(this.companyId(), this.product().id, assignment.assignmentId)
      .pipe(finalize(() => this.isRemoving.set(false)))
      .subscribe({
        next: () => {
          this.pendingRemoval.set(null);
          this.reloadAssignments();
        },
        error: (error: unknown) => {
          this.pendingRemoval.set(null);
          this.panelErrors.set(resolveAssignmentErrors(error));
          this.reloadAssignments();
        },
      });
  }

  private openForm(assignment: ProductModifier | null): void {
    this.formErrors.set([]);
    this.editing.set(assignment);
    this.isFormOpen.set(true);
    this.modifierService
      .getGroups(this.companyId())
      .pipe(catchError(() => of<ModifierGroup[]>([])))
      .subscribe((groups) => this.groups.set(groups));
  }

  private loadPanel(companyId: number, productId: number): void {
    this.closeForm();
    this.panelErrors.set([]);
    resolveSystemCategoryId(this.categoryService, companyId)
      .subscribe((systemId) => {
        this.systemCategoryId.set(systemId);
        if (this.isSystemProduct()) {
          this.assignments.set([]);
          return;
        }
        this.fetchAssignments(companyId, productId);
      });
  }

  private reloadAssignments(): void {
    this.fetchAssignments(this.companyId(), this.product().id);
  }

  private fetchAssignments(companyId: number, productId: number): void {
    this.modifierService.getProductAssignments(companyId, productId).subscribe({
      next: (assignments) => this.assignments.set(assignments),
      error: () => {
        this.assignments.set([]);
        this.panelErrors.set([this.texts.loadError]);
      },
    });
  }
}
