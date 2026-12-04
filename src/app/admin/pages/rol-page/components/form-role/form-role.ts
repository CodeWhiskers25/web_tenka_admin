import { Component, computed, inject, input, OnInit, output } from '@angular/core';
import { FormBuilder, FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { ButtonCustom } from '../../../../../shared/components/button-custom/button-custom';
import { InputCustom } from '../../../../../shared/components/input-custom/input-custom';
import { FormUtils, getControl } from '../../../../../shared/utils/form-utils';
import { Role } from '../../../../interfaces/role.interface';
import { RoleCreateRequest } from '../../../../interfaces/role-create-request.interface';
import { RoleUpdateRequest } from '../../../../interfaces/role-update-request.interface';

@Component({
  selector: 'app-form-role',
  imports: [ReactiveFormsModule, ButtonCustom, InputCustom],
  templateUrl: './form-role.html',
  styleUrl: './form-role.scss',
})
export class FormRole implements OnInit {
  private fb = inject(FormBuilder);

  role      = input<Role | null>(null);
  isLoading = input<boolean>(false);

  savedCreate = output<RoleCreateRequest>();
  savedUpdate = output<RoleUpdateRequest>();
  cancelled   = output<void>();

  isEditMode = computed(() => this.role() !== null);

  form = this.fb.group({
    name:        ['', [Validators.required, Validators.maxLength(100)]],
    level:       [null as number | null, [Validators.required, FormUtils.integer, Validators.min(0), Validators.max(100)]],
    description: ['', [Validators.required, Validators.maxLength(100)]],
  });

  ngOnInit() {
    const role = this.role();
    if (!role) return;

    this.form.patchValue({
      name:        role.name,
      level:       role.level,
      description: role.description,
    });
  }

  getControl(name: string): FormControl {
    return getControl(this.form, name);
  }

  onSubmit() {
    this.form.markAllAsTouched();
    if (this.form.invalid) return;

    const v = this.form.value;
    const body = {
      name:        v.name!,
      level:       Number(v.level),
      description: v.description!,
    };

    if (this.isEditMode()) {
      this.savedUpdate.emit(body);
    } else {
      this.savedCreate.emit(body);
    }
  }

  onCancel() {
    this.cancelled.emit();
  }
}
