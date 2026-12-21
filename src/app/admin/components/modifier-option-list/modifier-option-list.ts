import { Component, inject, input, output, signal } from '@angular/core';
import { FormControl } from '@angular/forms';
import { finalize, Observable } from 'rxjs';
import { ButtonCustom } from '../../../shared/components/button-custom/button-custom';
import { ModalCustom } from '../../../shared/components/modal-custom/modal-custom';
import { SelectPaginatedCustom } from '../../../shared/components/select-paginated-custom/select-paginated-custom';
import { SwitchCustom } from '../../../shared/components/switch-custom/switch-custom';
import { SelectOption } from '../../../shared/interfaces/select-option.interface';
import { ADD_OPTION_STATUS_MESSAGES } from '../../constants/add-option-status-messages.constant';
import { MODIFIER_OPTION_TEXTS } from '../../constants/modifier-option-texts.constant';
import { ModifierGroup } from '../../interfaces/modifier-group.interface';
import { ModifierOption } from '../../interfaces/modifier-option.interface';
import { CategoryService } from '../../services/category-service';
import { ModifierService } from '../../services/modifier-service';
import { ProductService } from '../../services/product-service';
import { UserService } from '../../services/user-service';
import { getHttpStatus } from '../../utils/get-http-status.util';
import { resolveErrorMessage } from '../../utils/resolve-error-message.util';
import { resolveSystemCategoryId } from '../../utils/resolve-system-category-id.util';
const MODIFIER_OPTION_MODULE = 'modifier_option';
const PRODUCTS_PAGE_SIZE = 10;
const HTTP_NOT_FOUND = 404;
@Component({
  selector: 'app-modifier-option-list',
  imports: [ButtonCustom, ModalCustom, SelectPaginatedCustom, SwitchCustom],
  templateUrl: './modifier-option-list.html',
})
export class ModifierOptionList {
  private modifierService = inject(ModifierService);
  private categoryService = inject(CategoryService);
  private productService = inject(ProductService);
  private userService = inject(UserService);
  companyId = input.required<number>();
  group = input.required<ModifierGroup>();
  changed = output<void>();
  failed = output<string>();
  readonly texts = MODIFIER_OPTION_TEXTS;
  canCreate = this.userService.hasPermission(MODIFIER_OPTION_MODULE, 'C');
  canUpdate = this.userService.hasPermission(MODIFIER_OPTION_MODULE, 'U');
  canDelete = this.userService.hasPermission(MODIFIER_OPTION_MODULE, 'D');
  isAdding = signal(false);
  isSaving = signal(false);
  isLoadingProducts = signal(false);
  hasMoreProducts = signal(false);
  productOptions = signal<SelectOption[]>([]);
  optionToRemove = signal<ModifierOption | null>(null);
  productControl = new FormControl<number | null>(null);
  private systemCategoryId: number | null = null;
  private nextPage = 1;
  openSelector(): void {
    this.productControl.reset(null);
    this.productOptions.set([]);
    this.nextPage = 1;
    this.hasMoreProducts.set(false);
    this.isAdding.set(true);
    this.isLoadingProducts.set(true);
    resolveSystemCategoryId(this.categoryService, this.companyId()).subscribe((categoryId) => {
      this.systemCategoryId = categoryId;
      if (categoryId === null) {
        this.isLoadingProducts.set(false);
        this.failed.emit(MODIFIER_OPTION_TEXTS.productsError);
        return;
      }
      this.loadMoreProducts();
    });
  }
  closeSelector(): void {
    this.isAdding.set(false);
  }
  loadMoreProducts(): void {
    if (this.systemCategoryId === null) return;
    this.isLoadingProducts.set(true);
    this.productService
      .getProducts(this.companyId(), this.nextPage, PRODUCTS_PAGE_SIZE, '', '', true, false, this.systemCategoryId)
      .pipe(finalize(() => this.isLoadingProducts.set(false)))
      .subscribe({
        next: (response) => {
          this.nextPage += 1;
          this.hasMoreProducts.set(response.hasNextPage);
          this.productOptions.update((current) => [
            ...current,
            ...response.products.map((product) => ({ value: product.id, label: product.name })),
          ]);
        },
        error: () => this.failed.emit(MODIFIER_OPTION_TEXTS.productsError),
      });
  }
  confirmAdd(): void {
    const productId = this.productControl.value;
    if (productId === null) return;
    this.run(this.modifierService.addOption(this.companyId(), this.group().id, { productId }), {
      fallback: MODIFIER_OPTION_TEXTS.addError,
      statusMessages: ADD_OPTION_STATUS_MESSAGES,
      reloadOnError: (error) => getHttpStatus(error) === HTTP_NOT_FOUND,
      onSuccess: () => this.closeSelector(),
    });
  }
  setActive(option: ModifierOption, isActive: boolean): void {
    this.run(this.modifierService.updateOption(this.companyId(), this.group().id, option.id, { isActive }), {
      fallback: MODIFIER_OPTION_TEXTS.updateError,
      reloadOnError: () => true,
    });
  }
  askRemove(option: ModifierOption): void {
    this.optionToRemove.set(option);
  }
  cancelRemove(): void {
    this.optionToRemove.set(null);
  }
  confirmRemove(): void {
    const option = this.optionToRemove();
    if (option === null) return;
    this.run(this.modifierService.removeOption(this.companyId(), this.group().id, option.id), {
      fallback: MODIFIER_OPTION_TEXTS.removeError,
      reloadOnError: () => true,
      onSuccess: () => this.optionToRemove.set(null),
      onError: () => this.optionToRemove.set(null),
    });
  }
  isActive(option: ModifierOption): boolean {
    return option.isActive !== false;
  }
  private run<T>(
    request$: Observable<T>,
    config: {
      fallback: string;
      statusMessages?: Partial<Record<number, string>>;
      reloadOnError: (error: unknown) => boolean;
      onSuccess?: () => void;
      onError?: () => void;
    },
  ): void {
    if (this.isSaving()) return;
    this.isSaving.set(true);
    request$.pipe(finalize(() => this.isSaving.set(false))).subscribe({
      next: () => {
        config.onSuccess?.();
        this.changed.emit();
      },
      error: (error: unknown) => {
        config.onError?.();
        this.failed.emit(resolveErrorMessage(error, config.fallback, config.statusMessages));
        if (config.reloadOnError(error)) this.changed.emit();
      },
    });
  }
}
