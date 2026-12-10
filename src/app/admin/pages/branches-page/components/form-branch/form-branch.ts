import { Component, computed, effect, inject, input, OnInit, output, signal, untracked } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ButtonCustom } from '../../../../../shared/components/button-custom/button-custom';
import { InputCustom } from '../../../../../shared/components/input-custom/input-custom';
import { UploadFileCustom } from '../../../../../shared/components/upload-file-custom/upload-file-custom';
import { SwitchCustom } from '../../../../../shared/components/switch-custom/switch-custom';
import { Branch } from '../../../../interfaces/branch.interface';
import { CompanyService } from '../../../../services/company-service';
import { FileAccessService } from '../../../../services/file-access.service';

@Component({
  selector: 'app-form-branch',
  imports: [ReactiveFormsModule, ButtonCustom, InputCustom, UploadFileCustom, SwitchCustom],
  templateUrl: './form-branch.html',
  styleUrl: './form-branch.scss'
})
export class FormBranch implements OnInit {
  private fb             = inject(FormBuilder);
  private companyService = inject(CompanyService);
  private fileAccessService = inject(FileAccessService);

  branch    = input<Branch | null>(null);
  isLoading = input<boolean>(false);

  savedCreate = output<Branch>();
  savedUpdate = output<Branch>();
  cancelled   = output<void>();

  readonly FALLBACK_IMG = '/logo.png';

  step          = signal<1 | 2>(1);
  createdBranch = signal<Branch | null>(null);
  isUploading   = signal(false);
  selectedFile  = signal<File | null>(null);
  imageUrl      = signal<string | null>(null);

  private ownerCompanyId = computed(() => this.createdBranch()?.id ?? null);
  private hasImage       = computed(() => this.imageUrl() !== null);

  fileAccess = this.fileAccessService.access('company', this.ownerCompanyId, this.hasImage);

  private loadImage = effect(() => {
    const ownerId = this.ownerCompanyId();
    if (!this.isEditMode || ownerId === null || !this.fileAccess().canRead) return;

    untracked(() => this.companyService.getBranchFileUrl(ownerId).subscribe({
      next: ({ url }) => this.imageUrl.set(url),
      error: () => this.imageUrl.set(null),
    }));
  });

  form = this.fb.group({
    name:                        ['', Validators.required],
    document:                    ['', Validators.required],
    description:                 ['', Validators.required],
    address:                     ['', Validators.required],
    phone:                       ['', Validators.required],
    documentLegalRepresentative: ['', Validators.required],
    latitude:                    ['', Validators.required],
    longitude:                   ['', Validators.required],
    isActive:                    [true],
  });

  get isEditMode() { return this.branch() !== null; }

  ngOnInit() {
    const b = this.branch();
    if (!b) return;

    this.form.patchValue({
      name:                        b.name,
      document:                    b.document,
      description:                 b.description,
      address:                     b.address,
      phone:                       b.phone,
      documentLegalRepresentative: b.documentLegalRepresentative,
      latitude:                    b.latitude != null ? String(b.latitude) : '',
      longitude:                   b.longitude != null ? String(b.longitude) : '',
      isActive:                    b.isActive,
    });

    this.imageUrl.set(null);
    this.createdBranch.set(b);
  }

  onSubmit() {
    this.form.markAllAsTouched();
    if (this.form.invalid) return;

    const v = this.form.value;
    const base: Branch = {
      document:                    v.document!,
      name:                        v.name!,
      description:                 v.description!,
      address:                     v.address!,
      phone:                       v.phone!,
      documentLegalRepresentative: v.documentLegalRepresentative!,
      latitude:                    this.toNumber(v.latitude),
      longitude:                   this.toNumber(v.longitude),
      logoUrl:                     this.branch()?.logoUrl ?? null,
      isActive:                    v.isActive ?? true,
    };

    if (this.isEditMode) {
      const file   = this.selectedFile();
      const branch = this.branch()!;

      if (file && branch.id) {
        this.isUploading.set(true);
      } else {
        this.savedUpdate.emit(base);
      }
    } else {
      this.savedCreate.emit(base);
    }
  }

  goToStep2(branch: Branch) {
    this.createdBranch.set(branch);
    this.imageUrl.set(null);
    this.step.set(2);
  }

  onFileSelected(file: File) {
    this.selectedFile.set(file);
  }

  onUpload() {
    const file   = this.selectedFile();
    const branch = this.createdBranch();
    if (!file || !branch?.id) return;

    this.isUploading.set(true);
  }

  onDeleteRequested() {
    const branchId = this.ownerCompanyId();
    if (branchId === null) return;

    this.companyService.deleteBranchFile(branchId).subscribe({
      next: () => this.imageUrl.set(null),
    });
  }

  onSkip() {
    this.cancelled.emit();
  }

  onCancel() {
    this.cancelled.emit();
  }

  private toNumber(value: string | null | undefined): number | null {
    if (value == null || String(value).trim() === '') return null;
    const n = Number(value);
    return Number.isNaN(n) ? null : n;
  }
}
