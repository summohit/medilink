import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatIconModule } from '@angular/material/icon';
import { UserStoreService, UserProfile } from '../../core/user-store.service';
import { ReactiveFormsModule, FormBuilder, Validators, FormGroup } from '@angular/forms';
import { ApiService } from '../../core/api.service';

@Component({
  selector: 'app-topbar',
  standalone: true,
  imports: [CommonModule, MatIconModule, ReactiveFormsModule],
  templateUrl: './topbar.component.html',
  styleUrl: './topbar.component.scss'
})
export class TopbarComponent implements OnInit {
  user: UserProfile | null = null;
  showPasswordModal = false;
  passwordForm!: FormGroup;
  passwordSubmitting = false;
  passwordSuccess = '';
  passwordError = '';
  showCurrentPassword = false;
  showNewPassword = false;
  showConfirmPassword = false;

  constructor(
    private userStore: UserStoreService,
    private cdr: ChangeDetectorRef,
    private fb: FormBuilder,
    private api: ApiService
  ) {
    this.passwordForm = this.fb.group({
      currentPassword: ['', [Validators.required]],
      newPassword: ['', [Validators.required, Validators.minLength(8)]],
      confirmPassword: ['', [Validators.required]]
    });
  }

  ngOnInit(): void {
    this.userStore.refresh();
    this.userStore.user$.subscribe((user) => {
      this.user = user;
      this.cdr.detectChanges();
    });
  }

  openPasswordModal() {
    this.showPasswordModal = true;
    this.passwordSuccess = '';
    this.passwordError = '';
    this.passwordForm.reset();
  }

  closePasswordModal() {
    this.showPasswordModal = false;
    this.passwordSuccess = '';
    this.passwordError = '';
    this.passwordForm.reset();
  }

  updatePassword() {
    this.passwordSuccess = '';
    this.passwordError = '';
    if (this.passwordForm.invalid) {
      this.passwordForm.markAllAsTouched();
      return;
    }
    if (this.passwordForm.value.newPassword !== this.passwordForm.value.confirmPassword) {
      this.passwordError = 'Passwords do not match.';
      return;
    }
    this.passwordSubmitting = true;
    this.api
      .updateMyPassword({
        currentPassword: this.passwordForm.value.currentPassword || '',
        newPassword: this.passwordForm.value.newPassword || ''
      })
      .subscribe({
        next: () => {
          this.passwordSubmitting = false;
          this.passwordSuccess = 'Password updated successfully.';
          this.passwordError = '';
          this.passwordForm.reset();
        },
        error: (err) => {
          this.passwordSubmitting = false;
          this.passwordError = err?.error?.error || 'Failed to update password.';
        }
      });
  }
}
