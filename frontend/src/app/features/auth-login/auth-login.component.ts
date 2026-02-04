import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, Validators, FormGroup } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { UserStoreService } from '../../core/user-store.service';
import { MatIconModule } from '@angular/material/icon';

@Component({
  selector: 'app-auth-login',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink, MatIconModule],
  templateUrl: './auth-login.component.html',
  styleUrl: './auth-login.component.scss'
})
export class AuthLoginComponent {
  showPassword = false;
  strengthLabel = 'Weak';
  submitting = false;
  form!: FormGroup;

  constructor(
    private router: Router,
    private authService: AuthService,
    private fb: FormBuilder,
    private userStore: UserStoreService
  ) {
    this.form = this.fb.group({
      identifier: ['', [Validators.required]],
      password: ['', [Validators.required, Validators.minLength(8)]]
    });
    this.form.get('password')?.valueChanges.subscribe((value) => {
      this.updateStrength(value || '');
    });
  }

  submit() {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.submitting = true;
    this.authService
      .login({
        identifier: this.form.value.identifier || '',
        password: this.form.value.password || ''
      })
      .subscribe({
        next: (res: any) => {
          if (res?.user) {
            this.authService.setSession(res.user);
            this.userStore.setUser(res.user);
            this.userStore.refresh();
          }
          const role = res?.user?.role;
          if (role === 'doctor') {
            this.router.navigate(['/doctor-dashboard']);
          } else {
            this.router.navigate(['/dashboard']);
          }
          this.submitting = false;
        },
        error: () => {
          alert('Login failed. Please check your credentials.');
          this.submitting = false;
        }
      });
  }

  togglePassword() {
    this.showPassword = !this.showPassword;
  }

  updateStrength(value: string) {
    let score = 0;
    if (value.length >= 8) score += 1;
    if (/[A-Z]/.test(value)) score += 1;
    if (/[a-z]/.test(value)) score += 1;
    if (/[0-9]/.test(value)) score += 1;
    if (/[^A-Za-z0-9]/.test(value)) score += 1;

    if (score >= 4) this.strengthLabel = 'Strong';
    else if (score >= 3) this.strengthLabel = 'Medium';
    else this.strengthLabel = 'Weak';
  }
}
