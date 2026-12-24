import { Component, effect, inject, input, output, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { finalize } from 'rxjs';
import { ButtonCustom } from '../../../shared/components/button-custom/button-custom';
import { InputCustom } from '../../../shared/components/input-custom/input-custom';
import { SwitchCustom } from '../../../shared/components/switch-custom/switch-custom';
import { BadgeCustom } from '../../../shared/components/badge-custom/badge-custom';
import { FormUtils } from '../../../shared/utils/form-utils';
import { selectionRangeValidator } from '../../../shared/utils/selection-range.validator';
import { toSentenceCase } from '../../../shared/utils/to-sentence-case.util';
import { MenuItemModifierGroupService } from '../../services/menu-item-modifier-group-service';
import { ProductService } from '../../services/product-service';
import { UserService } from '../../services/user-service';
import { MenuItem } from '../../interfaces/menu-item.interface';
import { MenuItemModifierGroup } from '../../interfaces/menu-item-modifier-group.interface';
import { MenuItemModifierGroupFormValue } from '../../interfaces/menu-item-modifier-group-form-value.interface';
import { ModifierProductOption } from '../../interfaces/modifier-product-option.interface';
import { MENU_ITEM_MODIFIER_GROUP_TEXTS } from '../../constants/menu-item-modifier-group-texts.constant';
import { MODIFIER_CATALOG_PAGE_SIZE } from '../../constants/modifier-catalog-page-size.constant';
import { MODIFIER_GROUP_NAME_MAX_LENGTH } from '../../constants/modifier-group-name-max-length.constant';
import { MenuItemModifierOptionList } from '../menu-item-modifier-option-list/menu-item-modifier-option-list';

@Component({
  selector: 'app-menu-item-modifier-group-list',
  imports: [ButtonCustom, InputCustom, SwitchCustom, BadgeCustom, MenuItemModifierOptionList, ReactiveFormsModule],
  templateUrl: './menu-item-modifier-group-list.html',
  styleUrl: './menu-item-modifier-group-list.scss'
})
export class MenuItemModifierGroupList {
  private fb                = inject(FormBuilder);
  private groupService      = inject(MenuItemModifierGroupService);
  private productService    = inject(ProductService);
  private userService       = inject(UserService);

  item      = input.required<MenuItem>();
  companyId = input.required<number | null>();
  menuId    = input.required<number>();
  changed   = output<void>();

  readonly texts = MENU_ITEM_MODIFIER_GROUP_TEXTS;

  canCreate = this.userService.hasPermission('menu_item_modifier', 'C');
  canUpdate = this.userService.hasPermission('menu_item_modifier', 'U');
  canDelete = this.userService.hasPermission('menu_item_modifier', 'D');

  showModal       = signal(false);
  isLoading       = signal(false);
  selectedGroup   = signal<MenuItemModifierGroup | null>(null);
  catalogProducts = signal<ModifierProductOption[]>([]);

  form = this.fb.group(
    {
      name:         ['', [Validators.required, Validators.maxLength(MODIFIER_GROUP_NAME_MAX_LENGTH)]],
      minSelection: [0 as number | null, [Validators.required, Validators.min(0), FormUtils.integer]],
      maxSelection: [1 as number | null, [Validators.required, Validators.min(1), FormUtils.integer]],
      isActive:     [true as boolean | null],
    },
    { validators: selectionRangeValidator('minSelection', 'maxSelection') },
  );

  constructor() {
    effect(() => {
      if (this.canCreate() && this.companyId()) this.loadModifierProducts();
    });
  }

  get isEditMode() { return this.selectedGroup() !== null; }

  get rangeInvalid() {
    const { minSelection, maxSelection } = this.form.controls;
    return this.form.hasError('selectionRange') && (minSelection.touched || maxSelection.touched);
  }

  private loadModifierProducts() {
    this.productService
      .getProducts(this.companyId(), 1, MODIFIER_CATALOG_PAGE_SIZE, '', '', true, true, undefined, 'modifier')
      .subscribe(resp =>
        this.catalogProducts.set(resp.products.map(p => ({ id: p.id, label: `${p.code} - ${toSentenceCase(p.name)}` }))),
      );
  }

  newGroup() {
    this.selectedGroup.set(null);
    this.form.reset({ name: '', minSelection: 0, maxSelection: 1, isActive: true });
    this.showModal.set(true);
  }

  editGroup(group: MenuItemModifierGroup) {
    this.selectedGroup.set(group);
    this.form.reset({
      name: group.name,
      minSelection: group.minSelection,
      maxSelection: group.maxSelection,
      isActive: group.isActive,
    });
    this.showModal.set(true);
  }

  onSubmit() {
    this.form.markAllAsTouched();
    if (this.form.invalid) return;
    const v: MenuItemModifierGroupFormValue = this.form.getRawValue();
    const { id, menuCategoryId } = this.item();
    const current = this.selectedGroup();
    const body = {
      name: (v.name ?? '').trim(),
      minSelection: Number(v.minSelection),
      maxSelection: Number(v.maxSelection),
      isActive: v.isActive ?? true,
    };
    this.isLoading.set(true);
    const request$ = current
      ? this.groupService.updateGroup(this.companyId(), this.menuId(), menuCategoryId, id, current.id, body)
      : this.groupService.addGroup(this.companyId(), this.menuId(), menuCategoryId, id, body);
    request$.pipe(finalize(() => this.isLoading.set(false))).subscribe({
      next: () => this.finish(),
    });
  }

  removeGroup(group: MenuItemModifierGroup) {
    const { id, menuCategoryId } = this.item();
    this.groupService
      .removeGroup(this.companyId(), this.menuId(), menuCategoryId, id, group.id)
      .subscribe({ next: () => this.changed.emit() });
  }

  onCancel() {
    this.form.reset();
    this.selectedGroup.set(null);
    this.showModal.set(false);
  }

  private finish() {
    this.onCancel();
    this.changed.emit();
  }
}
