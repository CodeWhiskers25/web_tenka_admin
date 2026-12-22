import { Component, computed, inject, signal, viewChild } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { finalize, map } from 'rxjs';
import { TableCustom, PageEvent } from '../../../shared/components/table-custom/table-custom';
import { BadgeCustom } from '../../../shared/components/badge-custom/badge-custom';
import { TableCellDef } from '../../../shared/components/table-custom/table-cell-def.directive';
import { ButtonCustom } from '../../../shared/components/button-custom/button-custom';
import { InputCustom } from '../../../shared/components/input-custom/input-custom';
import { UploadFileCustom } from '../../../shared/components/upload-file-custom/upload-file-custom';
import { SwitchCustom } from '../../../shared/components/switch-custom/switch-custom';
import { CategoryService } from '../../services/category-service';
import { UserService } from '../../services/user-service';
import { FileAccessService } from '../../services/file-access.service';
import { CatalogCloneAccessService } from '../../services/catalog-clone-access-service';
import { CatalogClonePanel } from '../../components/catalog-clone-panel/catalog-clone-panel';
import { Category } from '../../interfaces/category.interface';
import { MainService } from '../../../shared/services/main-service';
import { getErrorMessage } from '../../../shared/utils/http-error.utils';
import { createCompanyScopedList } from '../../../shared/utils/create-company-scoped-list.util';
import { SentenceCasePipe } from '../../../shared/pipes/sentence-case.pipe';

@Component({
  selector: 'app-category-page',
  imports: [SentenceCasePipe, TableCustom, BadgeCustom, TableCellDef, ButtonCustom, InputCustom, ReactiveFormsModule, UploadFileCustom, SwitchCustom, CatalogClonePanel],
  templateUrl: './category-page.html',
  styleUrl: './category-page.scss'
})
export class CategoryPage {
  private categoryService = inject(CategoryService);
  private userService     = inject(UserService);
  private fb              = inject(FormBuilder);
  private cloneAccess     = inject(CatalogCloneAccessService);
  private fileAccess      = inject(FileAccessService);
  private mainService     = inject(MainService);

  private list = createCompanyScopedList<{ page: number; limit: number }, Category>({
    fetch: (companyId, { page, limit }) =>
      this.categoryService.getCategories(companyId, page, limit).pipe(
        map(resp => ({ items: resp.categories, total: resp.total })),
      ),
    errorMessage: 'No se pudieron cargar las categorías.',
  });

  columns = [
    { key: 'name',        label: 'Nombre',      expand: true, sentenceCase: true },
    { key: 'description', label: 'Descripción', expand: true, sentenceCase: true },
    { key: 'isActive',    label: 'Activo' },
  ];

  data             = this.list.items;
  total            = this.list.total;
  companyId        = this.list.companyId;
  page             = signal(1);
  pageSize         = signal(25);
  showModal        = signal(false);
  modalStep        = signal<1 | 2>(1);
  isLoading        = signal(false);
  isUploading      = signal(false);
  selectedCategory = signal<Category | null>(null);
  createdCategory  = signal<Category | null>(null);
  selectedFile     = signal<File | null>(null);
  imageUrl         = signal<string | null>(null);

  hasImage   = computed(() => this.imageUrl() !== null);
  imageAccess = this.fileAccess.access('category', this.companyId, this.hasImage);
  canCreate = this.userService.hasPermission('category', 'C');
  canUpdate = this.userService.hasPermission('category', 'U');
  clonePanel = viewChild(CatalogClonePanel);
  canClone  = this.cloneAccess.canClone('category');

  get isEditMode() { return this.selectedCategory() !== null; }

  form = this.fb.group({
    name:        ['', Validators.required],
    description: [''],
    isActive:    [true],
  });

  constructor() {
    this.loadCategories(1, this.pageSize());
  }

  loadCategories(page: number, limit: number) {
    this.list.reload({ page, limit });
  }

  openClone(category: Category) {
    this.clonePanel()?.open(category);
  }

  onPageChange(event: PageEvent) {
    this.loadCategories(event.page, event.pageSize);
  }

  newCategory() {
    this.selectedCategory.set(null);
    this.createdCategory.set(null);
    this.selectedFile.set(null);
    this.imageUrl.set(null);
    this.modalStep.set(1);
    this.form.reset({ name: '', description: '', isActive: true });
    this.showModal.set(true);
  }

  editCategory(category: Category) {
    this.selectedCategory.set(category);
    this.selectedFile.set(null);
    this.imageUrl.set(null);
    this.form.patchValue({
      name:        category.name,
      description: category.description,
      isActive:    category.isActive,
    });
    const companyId = this.companyId();
    if (companyId && category.id && this.imageAccess().canRead) {
      this.categoryService.getCategoryFileUrl(companyId, category.id).subscribe({
        next: (resp) => this.imageUrl.set(resp.url),
        error: () => this.imageUrl.set(null),
      });
    }
    this.showModal.set(true);
  }

  onSubmit() {
    this.form.markAllAsTouched();
    if (this.form.invalid) return;

    const companyId = this.companyId();
    if (!companyId) return;

    const v = this.form.value;
    this.isLoading.set(true);

    if (this.isEditMode) {
      const file  = this.selectedFile();
      const catId = this.selectedCategory()!.id;

      this.categoryService.updateCategory(companyId, catId, {
        name:        v.name!,
        description: v.description ?? '',
        isActive:    v.isActive ?? true,
      }).pipe(finalize(() => this.isLoading.set(false))).subscribe({
        next: () => {
          this.loadCategories(this.page(), this.pageSize());
          if (!file) {
            this.closeModal();
            return;
          }
          this.isUploading.set(true);
          this.categoryService.uploadCategoryFile(companyId, catId, file).pipe(
            finalize(() => this.isUploading.set(false))
          ).subscribe({
            next: (resp) => {
              this.imageUrl.set(resp.url);
              this.closeModal();
            },
            error: (err: unknown) => console.error('Error al subir imagen:', err),
          });
        },
        error: (err: unknown) => this.handleMutationError(err, 'Error al actualizar categoría:'),
      });

    } else {
      this.categoryService.createCategory(companyId, {
        name:        v.name!,
        description: v.description ?? '',
      }).pipe(finalize(() => this.isLoading.set(false))).subscribe({
        next: (created) => {
          this.createdCategory.set(created);
          this.selectedFile.set(null);
          this.modalStep.set(2);
          this.loadCategories(this.page(), this.pageSize());
        },
        error: (err: unknown) => console.error('Error al crear categoría:', err),
      });
    }
  }

  toggleActive(category: Category) {
    const companyId = this.companyId();
    if (!companyId) return;

    this.categoryService.updateCategory(companyId, category.id, {
      name:        category.name,
      description: category.description,
      isActive:    !category.isActive,
    }).subscribe({
      next: () => this.loadCategories(this.page(), this.pageSize()),
      error: (err: unknown) => this.handleMutationError(err, 'Error al cambiar estado:'),
    });
  }

  deleteCategory(category: Category) {
    const companyId = this.companyId();
    if (!companyId) return;

    this.categoryService.deleteCategory(companyId, category.id).subscribe({
      next: () => this.loadCategories(this.page(), this.pageSize()),
      error: (err: unknown) => this.handleMutationError(err, 'Error al eliminar categoría:'),
    });
  }

  onFileSelected(file: File) {
    this.selectedFile.set(file);
  }

  onDeleteImage() {
    const category  = this.selectedCategory() ?? this.createdCategory();
    const companyId = this.companyId();
    if (!category?.id || !companyId) return;
    this.categoryService.deleteCategoryFile(companyId, category.id).subscribe({
      next: () => this.clearImage(),
      error: (err: unknown) => {
        if (err instanceof HttpErrorResponse && err.status === 404) this.clearImage();
      },
    });
  }
  private handleMutationError(err: unknown, logLabel: string) {
    if (err instanceof HttpErrorResponse && err.status === 409) {
      this.mainService.errorModal(getErrorMessage(err, 'No se puede modificar la categoría de sistema.'));
      return;
    }
    console.error(logLabel, err);
  }
  private clearImage() {
    this.imageUrl.set(null);
    this.selectedFile.set(null);
  }
  onUploadPhoto() {
      const file      = this.selectedFile();
      const category  = this.createdCategory();
      const companyId = this.companyId();
      if (!file || !category?.id || !companyId) return;

      this.isUploading.set(true);
      this.categoryService.uploadCategoryFile(companyId, category.id, file).pipe(
        finalize(() => this.isUploading.set(false))
      ).subscribe({
        next: (resp) => {
          this.imageUrl.set(resp.url);
          this.closeModal();
        },
        error: (err: unknown) => console.error('Error al subir imagen:', err),
      }); 
  }

  onSkipPhoto() {
    this.closeModal();
  }

  closeModal() {
    this.form.reset();
    this.selectedCategory.set(null);
    this.createdCategory.set(null);
    this.selectedFile.set(null);
    this.imageUrl.set(null);
    this.modalStep.set(1);
    this.showModal.set(false);
  }

  onCancel() {
    this.closeModal();
  }
}
