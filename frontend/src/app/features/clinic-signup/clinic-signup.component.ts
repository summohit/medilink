import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, Validators, FormGroup } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { MatIconModule } from '@angular/material/icon';

@Component({
  selector: 'app-clinic-signup',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink, MatIconModule],
  templateUrl: './clinic-signup.component.html',
  styleUrl: './clinic-signup.component.scss'
})
export class ClinicSignupComponent {
  showPassword = false;
  strengthLabel = 'Weak';
  submitting = false;
  form!: FormGroup;

  constructor(private router: Router, private authService: AuthService, private fb: FormBuilder) {
    this.form = this.fb.group({
      clinicName: ['', [Validators.required]],
      email: ['', [Validators.email]],
      phone: ['', [Validators.required]],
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
      .registerClinic({
        clinicName: this.form.value.clinicName || '',
        email: this.form.value.email || '',
        phone: this.form.value.phone || '',
        password: this.form.value.password || ''
      })
      .subscribe({
        next: (res: any) => {
          if (res?.user) {
            this.authService.setSession(res.user);
          }
          this.router.navigate(['/dashboard']);
          this.submitting = false;
        },
        error: () => {
          alert('Registration failed. Please try again.');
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
