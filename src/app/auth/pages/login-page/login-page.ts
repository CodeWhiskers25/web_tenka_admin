import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Component, inject, signal } from '@angular/core';

import { ButtonCustom } from '../../../shared/components/button-custom/button-custom';
import { InputCustom } from '../../../shared/components/input-custom/input-custom';
import { AuthService } from '../../services/auth-service';
import { UserService } from '../../../admin/services/user-service';
import { Router } from '@angular/router';

@Component({
  selector: 'app-login-page',
  imports: [ReactiveFormsModule ,ButtonCustom, InputCustom],
  templateUrl: './login-page.html',
})
export class LoginPage {
  private router = inject(Router);
  private fb = inject(FormBuilder);
  private authService = inject(AuthService);
  private userService = inject(UserService);

  loading = signal<boolean>(false);

  loginForm = this.fb.group({
    userName: [ '', Validators.required],
    password: ['', Validators.required],
  });

  onSubmit() {
    this.loginForm.markAllAsTouched();

    if(this.loginForm.invalid) return;

    this.loading.set(true);

    const {userName, password} = this.loginForm.value;
    this.authService.login(userName!, password!)
      .subscribe({
        next: (resp) => {
          if (!resp) return;
          this.userService.resetProfile();
          this.router.navigateByUrl('/admin');
        },
        complete: () => this.loading.set(false)
      });
  }
}
