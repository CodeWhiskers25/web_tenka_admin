import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Component, computed, inject, signal } from '@angular/core';

import { InputCustom } from '../../../shared/components/input-custom/input-custom';
import { ButtonCustom } from '../../../shared/components/button-custom/button-custom';
import { FormUtils } from '../../../shared/utils/form-utils';
import { AuthService } from '../../services/auth-service';
import { AlertCustom } from "../../../shared/components/alert-custom/alert-custom";
import { AlertType } from '../../../shared/modules/types/alert-type';
import { Router } from '@angular/router';

@Component({
  selector: 'app-change-password-page',
  imports: [ReactiveFormsModule, ButtonCustom, InputCustom, AlertCustom],
  templateUrl: './change-password-page.html'
})
export class ChangePasswordPage {
  private router = inject(Router);
  private fb = inject(FormBuilder);
  private authService = inject(AuthService);

  private _alert = signal<{msg: string, type: AlertType, isOpen: boolean}>({
    msg: "",
    type: "SUCCESS",
    isOpen: false
  })
  loading = signal<boolean>(false);

  alert = computed(() => this._alert());

  changeForm = this.fb.group(
    {
      currentPassword: [''],
      password: ['', [Validators.required, Validators.minLength(6)]],
      password2: ['', [Validators.required, Validators.minLength(6)], ],
    },
    {
      validators: FormUtils.isFieldOneEqualFieldTwo('password', 'password2')
    }
  )

  onSubmit() {
    this.changeForm.markAllAsTouched();

    if(this.changeForm.invalid) {
      this.validationError();
      return
    }

    this.loading.set(true);

    const {currentPassword, password} = this.changeForm.value;

    this.authService.changePassword(currentPassword!, password!)
      .subscribe({
        next: (resp) => {if(resp) this.router.navigateByUrl('/admin')},
        complete: () => this.loading.set(false)
      })
  }

  private validationError () {
    const errors  = this.changeForm.errors;
    if(!errors) {
      this.clearAlert()
      return;
    };
    const keys = Object.keys(errors!);
    const isError = keys.includes('isNotEqual');
    if(!isError) {
      this.clearAlert();
      return;
    } else {
      this._alert.update((alert) => {
        alert.isOpen = true;
        alert.msg = 'Los campos no coinciden';
        alert.type = "ERROR";
        return alert;
      })
    }
  }

  private clearAlert():void {
    this._alert.update((alert) => {
      alert.isOpen = false;
      alert.msg = '';
      alert.type = "SUCCESS";
      return alert;
    })
  }

}
