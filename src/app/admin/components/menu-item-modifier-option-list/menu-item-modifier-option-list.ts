import { Component, computed, inject, input, output, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { finalize } from 'rxjs';
import { ButtonCustom } from '../../../shared/components/button-custom/button-custom';
import { InputCustom } from '../../../shared/components/input-custom/input-custom';
import { SelectCustom } from '../../../shared/components/select-custom/select-custom';
import { SwitchCustom } from '../../../shared/components/switch-custom/switch-custom';
import { BadgeCustom } from '../../../shared/components/badge-custom/badge-custom';
import { SelectOption } from '../../../shared/interfaces/select-option.interface';
import { formatPrice } from '../../../shared/utils/format-price.util';
import { MenuItemModifierGroupService } from '../../services/menu-item-modifier-group-service';
import { UserService } from '../../services/user-service';
import { MenuItem } from '../../interfaces/menu-item.interface';
import { MenuItemModifierGroup } from '../../interfaces/menu-item-modifier-group.interface';
import { MenuItemModifierOption } from '../../interfaces/menu-item-modifier-option.interface';
import { MenuItemModifierOptionFormValue } from '../../interfaces/menu-item-modifier-option-form-value.interface';
import { ModifierProductOption } from '../../interfaces/modifier-product-option.interface';
import { MENU_ITEM_MODIFIER_OPTION_TEXTS } from '../../constants/menu-item-modifier-option-texts.constant';

@Component({
  selector: 'app-menu-item-modifier-option-list',
  imports: [ButtonCustom, InputCustom, SelectCustom, SwitchCustom, BadgeCustom, ReactiveFormsModule],
  templateUrl: './menu-item-modifier-option-list.html',
  styleUrl: './menu-item-modifier-option-list.scss'
})
export class MenuItemModifierOptionList {
  private fb            = inject(FormBuilder);
  private groupService  = inject(MenuItemModifierGroupService);
  private userService   = inject(UserService);

  item      = input.required<MenuItem>();
  group     = input.required<MenuItemModifierGroup>();
  companyId = input.required<number | null>();
  menuId    = input.required<number>();
  products  = input<ModifierProductOption[]>([]);
  changed   = output<void>();

  readonly texts = MENU_ITEM_MODIFIER_OPTION_TEXTS;

  canCreate = this.userService.hasPermission('menu_item_modifier', 'C');
  canUpdate = this.userService.hasPermission('menu_item_modifier', 'U');
  canDelete = this.userService.hasPermission('menu_item_modifier', 'D');

  showModal      = signal(false);
  isLoading      = signal(false);
  selectedOption = signal<MenuItemModifierOption | null>(null);

  productOptions = computed<SelectOption[]>(() => {
    const used = new Set(this.group().options.map(o => o.productId));
    return this.products().filter(p => !used.has(p.id)).map(p => ({ value: p.id, label: p.label }));
  });

  form = this.fb.group({
    productId: [null as number | null, Validators.required],
    price:     [null as number | null, [Validators.required, Validators.min(0)]],
    isActive:  [true as boolean | null],
  });

  get isEditMode() { return this.selectedOption() !== null; }

  formatPrice(value: number): string {
    return formatPrice(value);
  }

  newOption() {
    this.selectedOption.set(null);
    this.form.reset({ productId: null, price: null, isActive: true });
    this.form.controls.productId.enable();
    this.showModal.set(true);
  }

  editOption(option: MenuItemModifierOption) {
    this.selectedOption.set(option);
    this.form.reset({ productId: option.productId, price: option.price, isActive: option.isActive });
    this.form.controls.productId.disable();
    this.showModal.set(true);
  }

  onSubmit() {
    this.form.markAllAsTouched();
    if (this.form.invalid) return;
    const v: MenuItemModifierOptionFormValue = this.form.getRawValue();
    const { id, menuCategoryId } = this.item();
    const groupId = this.group().id;
    const current = this.selectedOption();
    const price = Number(v.price);
    const isActive = v.isActive ?? true;
    this.isLoading.set(true);
    const request$ = current
      ? this.groupService.updateOption(this.companyId(), this.menuId(), menuCategoryId, id, groupId, current.id, { price, isActive })
      : this.groupService.addOption(this.companyId(), this.menuId(), menuCategoryId, id, groupId, {
          productId: v.productId!,
          price,
          isActive,
        });
    request$.pipe(finalize(() => this.isLoading.set(false))).subscribe({
      next: () => this.finish(),
    });
  }

  removeOption(option: MenuItemModifierOption) {
    const { id, menuCategoryId } = this.item();
    this.groupService
      .removeOption(this.companyId(), this.menuId(), menuCategoryId, id, this.group().id, option.id)
      .subscribe({ next: () => this.changed.emit() });
  }

  onCancel() {
    this.form.reset();
    this.selectedOption.set(null);
    this.showModal.set(false);
  }

  private finish() {
    this.onCancel();
    this.changed.emit();
  }
}
