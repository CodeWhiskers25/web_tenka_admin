import { Component, computed, effect, inject, input, output, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { finalize } from 'rxjs';
import { ButtonCustom } from '../../../shared/components/button-custom/button-custom';
import { InputCustom } from '../../../shared/components/input-custom/input-custom';
import { SelectCustom } from '../../../shared/components/select-custom/select-custom';
import { SwitchCustom } from '../../../shared/components/switch-custom/switch-custom';
import { BadgeCustom } from '../../../shared/components/badge-custom/badge-custom';
import { SelectOption } from '../../../shared/interfaces/select-option.interface';
import { FormUtils } from '../../../shared/utils/form-utils';
import { formatPrice } from '../../../shared/utils/format-price.util';
import { selectionRangeValidator } from '../../../shared/utils/selection-range.validator';
import { toSentenceCase } from '../../../shared/utils/to-sentence-case.util';
import { MenuItemModifierService } from '../../services/menu-item-modifier-service';
import { ProductService } from '../../services/product-service';
import { UserService } from '../../services/user-service';
import { MenuItem } from '../../interfaces/menu-item.interface';
import { MenuItemModifier } from '../../interfaces/menu-item-modifier.interface';
import { MenuItemModifierFormValue } from '../../interfaces/menu-item-modifier-form-value.interface';
import { MENU_ITEM_MODIFIER_TEXTS } from '../../constants/menu-item-modifier-texts.constant';
const CATALOG_PAGE_SIZE = 100;
@Component({
  selector: 'app-menu-item-modifier-list',
  imports: [ButtonCustom, InputCustom, SelectCustom, SwitchCustom, BadgeCustom, ReactiveFormsModule],
  templateUrl: './menu-item-modifier-list.html',
  styleUrl: './menu-item-modifier-list.scss'
})
export class MenuItemModifierList {
  private fb                      = inject(FormBuilder);
  private modifierService         = inject(MenuItemModifierService);
  private productService          = inject(ProductService);
  private userService             = inject(UserService);
  item      = input.required<MenuItem>();
  companyId = input.required<number | null>();
  menuId    = input.required<number>();
  changed   = output<void>();
  readonly texts = MENU_ITEM_MODIFIER_TEXTS;
  canCreate = this.userService.hasPermission('menu_item_modifier', 'C');
  canUpdate = this.userService.hasPermission('menu_item_modifier', 'U');
  canDelete = this.userService.hasPermission('menu_item_modifier', 'D');
  showModal        = signal(false);
  isLoading        = signal(false);
  selectedModifier = signal<MenuItemModifier | null>(null);
  catalogProducts  = signal<{ id: number; label: string }[]>([]);
  productOptions = computed<SelectOption[]>(() => {
    const used = new Set(this.item().modifiers.map(m => m.productId));
    return this.catalogProducts().filter(p => !used.has(p.id)).map(p => ({ value: p.id, label: p.label }));
  });
  form = this.fb.group(
    {
      productId:    [null as number | null, Validators.required],
      price:        [null as number | null, [Validators.required, Validators.min(0)]],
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
  get isEditMode() { return this.selectedModifier() !== null; }
  get rangeInvalid() {
    const { minSelection, maxSelection } = this.form.controls;
    return this.form.hasError('selectionRange') && (minSelection.touched || maxSelection.touched);
  }
  formatPrice(value: number): string {
    return formatPrice(value);
  }
  private loadModifierProducts() {
    this.productService
      .getProducts(this.companyId(), 1, CATALOG_PAGE_SIZE, '', '', true, true, undefined, 'modifier')
      .subscribe(resp =>
        this.catalogProducts.set(resp.products.map(p => ({ id: p.id, label: `${p.code} - ${toSentenceCase(p.name)}` }))),
      );
  }
  newModifier() {
    this.selectedModifier.set(null);
    this.form.reset({ productId: null, price: null, minSelection: 0, maxSelection: 1, isActive: true });
    this.form.controls.productId.enable();
    this.showModal.set(true);
  }
  editModifier(modifier: MenuItemModifier) {
    this.selectedModifier.set(modifier);
    this.form.reset({
      productId: modifier.productId,
      price: modifier.price,
      minSelection: modifier.minSelection,
      maxSelection: modifier.maxSelection,
      isActive: modifier.isActive,
    });
    this.form.controls.productId.disable();
    this.showModal.set(true);
  }
  onSubmit() {
    this.form.markAllAsTouched();
    if (this.form.invalid) return;
    const v: MenuItemModifierFormValue = this.form.getRawValue();
    const { id, menuCategoryId } = this.item();
    const current = this.selectedModifier();
    const limits = { price: Number(v.price), minSelection: Number(v.minSelection), maxSelection: Number(v.maxSelection) };
    this.isLoading.set(true);
    const request$ = current
      ? this.modifierService.updateModifier(this.companyId(), this.menuId(), menuCategoryId, id, current.id, {
          ...limits,
          isActive: v.isActive ?? true,
        })
      : this.modifierService.addModifier(this.companyId(), this.menuId(), menuCategoryId, id, {
          ...limits,
          productId: v.productId!,
          isActive: v.isActive ?? true,
        });
    request$.pipe(finalize(() => this.isLoading.set(false))).subscribe({
      next: () => this.finish(),
    });
  }
  removeModifier(modifier: MenuItemModifier) {
    const { id, menuCategoryId } = this.item();
    this.modifierService
      .removeModifier(this.companyId(), this.menuId(), menuCategoryId, id, modifier.id)
      .subscribe({ next: () => this.changed.emit() });
  }
  onCancel() {
    this.form.reset();
    this.selectedModifier.set(null);
    this.showModal.set(false);
  }
  private finish() {
    this.onCancel();
    this.changed.emit();
  }
}
