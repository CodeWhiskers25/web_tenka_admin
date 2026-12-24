import { Component, computed, effect, inject, signal, untracked, viewChild } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { FormBuilder, FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { debounceTime, distinctUntilChanged, finalize, map, Subject } from 'rxjs';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { TableCustom, PageEvent } from '../../../shared/components/table-custom/table-custom';
import { BadgeCustom } from '../../../shared/components/badge-custom/badge-custom';
import { TableCellDef } from '../../../shared/components/table-custom/table-cell-def.directive';
import { ButtonCustom } from '../../../shared/components/button-custom/button-custom';
import { InputCustom } from '../../../shared/components/input-custom/input-custom';
import { UploadFileCustom } from '../../../shared/components/upload-file-custom/upload-file-custom';
import { SelectPaginatedCustom, SelectOption } from '../../../shared/components/select-paginated-custom/select-paginated-custom';
import { SelectCustom } from '../../../shared/components/select-custom/select-custom';
import { ProductService } from '../../services/product-service';
import { CategoryService } from '../../services/category-service';
import { UserService } from '../../services/user-service';
import { ProductComponent } from '../../interfaces/product-component.interface';
import { ProductType } from '../../interfaces/product-type.type';
import { toProductType } from '../../utils/to-product-type.util';
import { TabsCustom } from '../../../shared/components/tabs-custom/tabs-custom';
import { Product } from '../../interfaces/product.interface';
import { ProductListParams } from '../../interfaces/product-list-params.interface';
import { CatalogClonePanel } from '../../components/catalog-clone-panel/catalog-clone-panel';
import { FileAccessService } from '../../services/file-access.service';
import { CatalogCloneAccessService } from '../../services/catalog-clone-access-service';
import { createCompanyScopedList } from '../../../shared/utils/create-company-scoped-list.util';
import { AlertCustom } from '../../../shared/components/alert-custom/alert-custom';
import { getErrorMessage } from '../../../shared/utils/http-error.utils';
import { SentenceCasePipe } from '../../../shared/pipes/sentence-case.pipe';
import { MODIFIERS_CATEGORY_ID } from '../../constants/modifiers-category-id.constant';
import { toSentenceCase } from '../../../shared/utils/to-sentence-case.util';

@Component({
  selector: 'app-product-page',
  imports: [SentenceCasePipe, TableCustom, BadgeCustom, TableCellDef, ButtonCustom, InputCustom, ReactiveFormsModule, SelectPaginatedCustom, SelectCustom, UploadFileCustom, CatalogClonePanel, AlertCustom, TabsCustom],
  templateUrl: './product-page.html',
  styleUrl: './product-page.scss'
})
export class ProductPage {
  private productService  = inject(ProductService);
  private categoryService = inject(CategoryService);
  private userService     = inject(UserService);
  private fb              = inject(FormBuilder);

  private productList = createCompanyScopedList<ProductListParams, Product>({
    fetch: (companyId, p) =>
      this.productService
        .getProducts(companyId, p.page, p.limit, p.search, p.unitMeasure, p.isActive, false, p.categoryId, p.type)
        .pipe(map(resp => ({ items: resp.products, total: resp.total }))),
    errorMessage: 'No se pudieron cargar los productos.',
  });

  clonePanel = viewChild(CatalogClonePanel);

  companyId = this.productList.companyId;
  listError = this.productList.error;
  canClone  = inject(CatalogCloneAccessService).canClone('product');

  columns = [
    { key: 'code',        label: 'Código' },
    { key: 'name',        label: 'Nombre',      expand: true },
    { key: 'description', label: 'Descripción', expand: true, sentenceCase: true },
    { key: 'category',    label: 'Categoría' },
    { key: 'unitMeasure', label: 'Unidad' },
    { key: 'isActive',    label: 'Activo' },
  ];

  readonly UNITS = ['kg', 'g', 'l', 'ml', 'unidad'];

  readonly unitOptions: SelectOption[] = [
    { value: '', label: 'Todas las unidades' },
    ...this.UNITS.map(unit => ({ value: unit, label: unit })),
  ];

  readonly typeOptions: SelectOption[] = [
    { value: 'product',   label: 'Productos' },
    { value: 'component', label: 'Sub productos' },
    { value: 'modifier',  label: 'Modificadores' },
  ];

  unitFilterControl     = new FormControl<string>('', { nonNullable: true });
  categoryFilterControl = new FormControl<string | number>('', { nonNullable: true });

  data              = this.productList.items;
  total             = this.productList.total;
  page              = signal(1);
  pageSize          = signal(10);
  showModal         = signal(false);
  modalStep         = signal<1 | 2>(1);
  isLoading         = signal(false);
  isUploading       = signal(false);
  formError         = signal<string | null>(null);
  selectedProduct   = signal<Product | null>(null);
  createdProduct    = signal<Product | null>(null);
  selectedFile      = signal<File | null>(null);
  imageUrl          = signal<string | null>(null);
  hasImage          = signal(false);
  categories        = signal<SelectOption[]>([]);
  allCategories     = signal<SelectOption[]>([]);
  categoriesLoading = signal(false);
  search            = signal('');
  filterUnit        = signal('');
  filterActive      = signal<boolean | undefined>(undefined);
  filterCategory    = signal<number | undefined>(undefined);
  filterType        = signal<ProductType>('product');

  isModifierTab = computed(() => this.filterType() === 'modifier');
  formCategories = computed<SelectOption[]>(() =>
    this.isModifierTab() ? this.categories() : this.categories().filter(c => c.value !== MODIFIERS_CATEGORY_ID)
  );
  categoryFilterOptions = computed<SelectOption[]>(() => [
    { value: '', label: 'Todas las categorías' },
    ...this.allCategories(),
  ]);

  private search$ = new Subject<string>();

  canCreate = this.userService.hasPermission('product', 'C');
  canUpdate = this.userService.hasPermission('product', 'U');
  fileAccess = inject(FileAccessService).access('product', this.companyId, this.hasImage);

  form = this.fb.group({
    name:        ['', Validators.required],
    code:        ['', Validators.required],
    description: [''],
    unitMeasure: ['kg', Validators.required],
    categoryId:  ['', Validators.required],
  });

  componentForm = this.fb.group({
    childrenProductId: ['', Validators.required],
    quantity:          ['', [Validators.required, Validators.min(1)]],
  });

  componentOptions = computed<SelectOption[]>(() =>
    this.allProducts().map(p => ({ value: p.id, label: `${p.code} - ${toSentenceCase(p.name)}` }))
  );

  getComponentOptions(excludeId: number): SelectOption[] {
    return this.componentOptions().filter(o => o.value !== excludeId);
  }

  addingComponentTo = signal<Product | null>(null);
  isAddingComponent = signal(false);
  allProducts       = signal<Product[]>([]);
  allProductsPage   = signal(1);
  allProductsHasMore = signal(false);
  allProductsLoading = signal(false);

  loadAllProducts(page: number = 1) {
    const companyId = this.companyId();
    if (!companyId) return;

    this.allProductsLoading.set(true);
    this.productService.getProducts(companyId, page, 10, '', '', undefined, false, undefined, undefined, true).pipe(
      finalize(() => this.allProductsLoading.set(false))
    ).subscribe(resp => {
      this.allProducts.update(prev => page === 1 ? resp.products : [...prev, ...resp.products]);
      this.allProductsHasMore.set(resp.hasNextPage);
      this.allProductsPage.set(page);
    });
  }

  onLoadMoreProducts() {
    this.loadAllProducts(this.allProductsPage() + 1);
  }

  loadCategories() {
    const companyId = this.companyId();
    if (!companyId) return;

    this.categoriesLoading.set(true);
    this.categoryService.getCategories(companyId, 1, 25, true).pipe(
      finalize(() => this.categoriesLoading.set(false))
    ).subscribe(resp => {
      const toOption = (c: { id: number; name: string }): SelectOption => ({ value: c.id, label: toSentenceCase(c.name) });
      this.allCategories.set(resp.categories.map(toOption));
      this.categories.set(resp.categories.filter(c => c.isActive).map(toOption));
    });
  }

  constructor() {
    this.loadProducts(1, this.pageSize());

    effect(() => {
      if (this.companyId() === null) return;
      untracked(() => this.resetCategoryFilter());
      this.loadCategories();
      this.loadAllProducts(1);
    });

    this.search$.pipe(
      debounceTime(400),
      distinctUntilChanged(),
      takeUntilDestroyed(),
    ).subscribe(term => {
      this.search.set(term);
      this.reloadFromFirstPage();
    });
  }

  loadProducts(page: number, limit: number) {
    this.productList.reload({
      page,
      limit,
      search:      this.search(),
      unitMeasure: this.filterUnit(),
      isActive:    this.filterActive(),
      categoryId:  this.filterCategory(),
      type:        this.filterType(),
    });
  }

  private resetCategoryFilter() {
    if (this.filterCategory() === undefined) return;
    this.filterCategory.set(undefined);
    this.categoryFilterControl.setValue('');
    this.reloadFromFirstPage();
  }

  private reloadFromFirstPage() {
    this.page.set(1);
    this.loadProducts(1, this.pageSize());
  }

  onListChanged() {
    this.loadProducts(this.page(), this.pageSize());
    this.loadAllProducts(1);
  }

  sendToBranch(product: Product) {
    this.clonePanel()?.open(product);
  }

  onSearch(value: string | number) {
    this.search$.next(String(value));
  }

  toString(value: string | number): string {
    return String(value);
  }

  onFilterUnit(unit: string) {
    this.filterUnit.set(unit);
    this.reloadFromFirstPage();
  }

  onFilterType(value: string | number) {
    this.filterType.set(toProductType(value));
    this.reloadFromFirstPage();
  }

  onFilterActive(value: boolean | undefined) {
    this.filterActive.set(value);
    this.reloadFromFirstPage();
  }

  onFilterCategory(value: string | number) {
    this.filterCategory.set(value === '' ? undefined : Number(value));
    this.reloadFromFirstPage();
  }

  onPageChange(event: PageEvent) {
    this.loadProducts(event.page, event.pageSize);
  }

  get isEditMode() { return this.selectedProduct() !== null; }

  newProduct() {
    this.selectedProduct.set(null);
    this.createdProduct.set(null);
    this.selectedFile.set(null);
    this.clearImage();
    this.modalStep.set(1);
    this.form.reset({ unitMeasure: 'kg' });
    this.form.controls.categoryId.enable();
    if (this.isModifierTab()) {
      this.form.controls.categoryId.setValue(String(MODIFIERS_CATEGORY_ID));
      this.form.controls.categoryId.disable();
    }
    this.showModal.set(true);
  }

  editProduct(product: Product) {
    this.formError.set(null);
    this.selectedProduct.set(product);
    this.createdProduct.set(null);
    this.selectedFile.set(null);
    this.clearImage();
    this.form.controls.categoryId.enable();
    this.form.patchValue({
      name:        product.name,
      code:        product.code,
      description: product.description,
      unitMeasure: product.unitMeasure,
      categoryId:  String(product.category?.id ?? ''),
    });
    const companyId = this.companyId();
    if (companyId && product.id && this.fileAccess().canRead) {
      this.productService.getProductFileUrl(companyId, product.id).subscribe({
        next: (resp) => this.showImage(resp.url),
        error: () => this.clearImage(),
      });
    }
    this.showModal.set(true);
  }

  private showImage(url: string | null) {
    this.imageUrl.set(url);
    this.hasImage.set(url !== null);
  }

  private clearImage() {
    this.showImage(null);
  }

  onDeleteImage() {
    const companyId = this.companyId();
    const productId = this.selectedProduct()?.id;
    if (!companyId || !productId) return;

    this.productService.deleteProductFile(companyId, productId).subscribe({
      next: () => this.clearImage(),
      error: (err: unknown) => {
        if (err instanceof HttpErrorResponse && err.status === 404) this.clearImage();
      },
    });
  }

  onSubmit() {
    this.formError.set(null);
    this.form.markAllAsTouched();
    if (this.form.invalid) return;

    const companyId = this.companyId();
    if (!companyId) return;

    const v = this.form.getRawValue();
    this.isLoading.set(true);

    const body = {
      name:        v.name!,
      code:        v.code!,
      description: v.description ?? '',
      unitMeasure: v.unitMeasure!,
      categoryId:  v.categoryId!,
    };

    if (this.isEditMode) {
      const file      = this.selectedFile();
      const productId = this.selectedProduct()!.id;

      this.productService.updateProduct(companyId, productId, body)
        .pipe(finalize(() => this.isLoading.set(false)))
        .subscribe({
          next: () => {
            this.loadProducts(this.page(), this.pageSize());
            this.loadAllProducts(1);
            if (!file) {
              this.closeModal();
              return;
            }
            this.isUploading.set(true);
            this.productService.uploadProductFile(companyId, productId, file).pipe(
              finalize(() => this.isUploading.set(false))
            ).subscribe({
              next: (resp) => {
                this.showImage(resp.url);
                this.closeModal();
              },
              error: (err: unknown) => console.error('Error al subir imagen:', err),
            });
          },
          error: (err: unknown) => this.handleUpdateError(err),
        });
    } else {
      this.productService.createProduct(companyId, body)
        .pipe(finalize(() => this.isLoading.set(false)))
        .subscribe({
          next: (created) => {
            this.createdProduct.set(created);
            this.selectedFile.set(null);
            this.modalStep.set(2);
            this.loadProducts(this.page(), this.pageSize());
            this.loadAllProducts(1);
          },
          error: (err: unknown) => console.error('Error al crear producto:', err),
        });
    }
  }

  private handleUpdateError(err: unknown) {
    if (err instanceof HttpErrorResponse && err.status === 409) {
      this.formError.set(getErrorMessage(err, 'No se puede cambiar la categoría del producto.'));
      return;
    }
    console.error('Error al actualizar producto:', err);
  }

  onCancel() {
    this.closeModal();
  }

  onFileSelected(file: File) {
    this.selectedFile.set(file);
  }

  onUploadPhoto() {
    const file      = this.selectedFile();
    const product   = this.createdProduct();
    const companyId = this.companyId();

    if (!file || !product?.id || !companyId) return;

    this.isUploading.set(true);
    this.productService.uploadProductFile(companyId, product.id, file).pipe(
      finalize(() => this.isUploading.set(false))
    ).subscribe({
      next: (resp) => {
        this.showImage(resp.url);
        this.closeModal();
      },
      error: (err: unknown) => console.error('Error al subir imagen:', err),
    });
  }

  onSkipPhoto() {
    this.closeModal();
  }

  closeModal() {
    this.formError.set(null);
    this.form.controls.categoryId.enable();
    this.form.reset();
    this.selectedProduct.set(null);
    this.createdProduct.set(null);
    this.selectedFile.set(null);
    this.clearImage();
    this.modalStep.set(1);
    this.showModal.set(false);
  }

  toggleActive(product: Product) {
    const companyId = this.companyId();
    if (!companyId) return;

    this.productService.updateProduct(companyId, product.id, {
      name:        product.name,
      code:        product.code,
      description: product.description,
      unitMeasure: product.unitMeasure,
      categoryId:  String(product.category?.id ?? ''),
      isActive:    !product.isActive,
    }).subscribe({
      next: () => this.loadProducts(this.page(), this.pageSize()),
      error: (err: unknown) => console.error('Error al cambiar estado:', err),
    });
  }

  deleteProduct(product: Product) {
    const companyId = this.companyId();
    if (!companyId) return;

    this.productService.deleteProduct(companyId, product.id).subscribe({
      next: () => {
        this.loadProducts(this.page(), this.pageSize()); 
        this.loadAllProducts(1);
      },
      error: (err: unknown) => console.error('Error al eliminar producto:', err),
    });
  }

  onUpdateComponent(component: ProductComponent, value: string) {
    const quantity = Number(value);
    const companyId = this.companyId();
    if (!companyId || !Number.isFinite(quantity) || quantity < 1) return;
    this.productService.updateComponent(companyId, component.id, { quantity }).subscribe({
      next: () => this.loadProducts(this.page(), this.pageSize()),
      error: (err: unknown) => console.error('Error al actualizar componente:', err),
    });
  }

  onRemoveComponent(component: ProductComponent) {
    const companyId = this.companyId();
    if (!companyId) return;
    this.productService.removeComponent(companyId, component.id).subscribe({
      next: () => this.loadProducts(this.page(), this.pageSize()),
      error: (err: unknown) => console.error('Error al eliminar componente:', err),
    });
  }

  onAddComponent(parentProduct: Product) {
    this.componentForm.markAllAsTouched();
    if (this.componentForm.invalid) return;

    const companyId = this.companyId();
    if (!companyId) return;

    const v = this.componentForm.value;
    this.isAddingComponent.set(true);

    this.productService.addComponent(companyId, {
      parentProductId:   Number(parentProduct.id),
      childrenProductId: Number(v.childrenProductId!),
      quantity:          Number(v.quantity!),
    }).pipe(finalize(() => this.isAddingComponent.set(false)))
    .subscribe({
      next: () => {
        this.componentForm.reset();
        this.loadProducts(this.page(), this.pageSize());
        this.loadAllProducts(1);
      },
      error: (err: unknown) => console.error('Error al agregar componente:', err),
    });
  }
}
