import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, Validators, FormGroup, AbstractControl, ValidationErrors } from '@angular/forms';
import { SidebarComponent } from '../../layout/sidebar/sidebar.component';
import { TopbarComponent } from '../../layout/topbar/topbar.component';
import { ApiService } from '../../core/api.service';
import { environment } from '../../../environments/environment';
import { UserStoreService } from '../../core/user-store.service';
import { MatIconModule } from '@angular/material/icon';

@Component({
  selector: 'app-settings',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, SidebarComponent, TopbarComponent, MatIconModule],
  templateUrl: './settings.component.html',
  styleUrl: './settings.component.scss'
})
export class SettingsComponent implements OnInit {
  form!: FormGroup;
  passwordForm!: FormGroup;
  avatarUrl = '';
  uploading = false;
  submitting = false;
  passwordSubmitting = false;
  passwordSuccess = '';
  passwordError = '';
  showCurrentPassword = false;
  showNewPassword = false;
  showConfirmPassword = false;
  uploadError = '';
  maxFileSize = 5 * 1024 * 1024; // 5MB

  constructor(
    private api: ApiService,
    private userStore: UserStoreService,
    private fb: FormBuilder
  ) {
    this.form = this.fb.group({
      firstName: ['', [
        Validators.required, 
        this.minNonSpace(3),
        this.maxNonSpace(50),
        this.noSpecialChars()
      ]],
      lastName: ['', [
        Validators.required, 
        this.minNonSpace(3),
        this.maxNonSpace(50),
        this.noSpecialChars()
      ]],
      email: ['', [
        Validators.required, 
        Validators.email,
        this.validEmailDomain()
      ]],
      phoneNumber: ['', [
        Validators.required, 
        Validators.pattern(/^[0-9]{7,15}$/),
        this.validPhoneLength()
      ]]
    });

    this.passwordForm = this.fb.group({
      currentPassword: ['', [Validators.required]],
      newPassword: ['', [Validators.required, Validators.minLength(8)]],
      confirmPassword: ['', [Validators.required]]
    });
  }

  ngOnInit(): void {
    this.api.getUserMe().subscribe({
      next: (res: any) => {
        const user = res?.user || {};
        this.form.patchValue({
          firstName: user.firstName || '',
          lastName: user.lastName || '',
          email: user.email || '',
          phoneNumber: user.phoneNumber || ''
        });
        this.avatarUrl = user.avatarUrl || '';
      },
      error: (err) => {
        console.error('Failed to load user data', err);
      }
    });
  }

  async onFileSelected(event: Event) {
    const input = event.target as HTMLInputElement;
    if (!input.files || input.files.length === 0) return;

    const file = input.files[0];
    this.uploadError = '';

    // Validate file type
    const validTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp'];
    if (!validTypes.includes(file.type)) {
      this.uploadError = 'Please upload a valid image file (JPEG, PNG, GIF, or WebP)';
      input.value = '';
      return;
    }

    // Validate file size
    if (file.size > this.maxFileSize) {
      this.uploadError = 'File size must be less than 5MB';
      input.value = '';
      return;
    }

    // Validate image dimensions
    const isValidDimension = await this.validateImageDimensions(file);
    if (!isValidDimension) {
      this.uploadError = 'Image dimensions must be at least 100x100 pixels';
      input.value = '';
      return;
    }

    this.uploading = true;

    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('upload_preset', environment.cloudinaryUploadPreset);

      const res = await fetch(
        `https://api.cloudinary.com/v1_1/${environment.cloudinaryCloudName}/image/upload`,
        {
          method: 'POST',
          body: formData
        }
      );

      if (!res.ok) {
        throw new Error('Upload failed');
      }

      const data = await res.json();
      this.avatarUrl = data.secure_url || '';
    } catch (error) {
      this.uploadError = 'Failed to upload image. Please try again.';
      console.error('Upload error:', error);
    } finally {
      this.uploading = false;
      input.value = '';
    }
  }

  private validateImageDimensions(file: File): Promise<boolean> {
    return new Promise((resolve) => {
      const img = new Image();
      const url = URL.createObjectURL(file);
      
      img.onload = () => {
        URL.revokeObjectURL(url);
        resolve(img.width >= 100 && img.height >= 100);
      };
      
      img.onerror = () => {
        URL.revokeObjectURL(url);
        resolve(false);
      };
      
      img.src = url;
    });
  }

  save() {
    // Mark all fields as touched to show validation errors
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    // Trim whitespace from text fields
    const firstName = this.form.value.firstName?.trim() || '';
    const lastName = this.form.value.lastName?.trim() || '';
    const email = this.form.value.email?.trim().toLowerCase() || '';

    this.submitting = true;
    this.api
      .updateUserMe({
        firstName,
        lastName,
        email,
        phoneNumber: this.form.value.phoneNumber || '',
        avatarUrl: this.avatarUrl
      })
      .subscribe({
        next: (res: any) => {
          if (res?.user) {
            this.userStore.setUser(res.user);
            this.userStore.refresh();
          }
          alert('Profile updated successfully!');
          this.submitting = false;
        },
        error: (err) => {
          const errorMsg = err?.error?.message || 'Update failed. Please try again.';
          alert(errorMsg);
          this.submitting = false;
        }
      });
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
          this.passwordForm.reset();
        },
        error: (err) => {
          this.passwordSubmitting = false;
          this.passwordError = err?.error?.error || 'Failed to update password.';
        }
      });
  }

  // Custom validator: minimum non-whitespace characters
  minNonSpace(min: number) {
    return (control: AbstractControl): ValidationErrors | null => {
      if (!control.value) return null;
      const value = control.value.toString();
      const cleaned = value.replace(/\s+/g, '');
      if (cleaned.length < min) {
        return { minNonSpace: { requiredLength: min, actualLength: cleaned.length } };
      }
      return null;
    };
  }

  // Custom validator: maximum non-whitespace characters
  maxNonSpace(max: number) {
    return (control: AbstractControl): ValidationErrors | null => {
      if (!control.value) return null;
      const value = control.value.toString();
      const cleaned = value.replace(/\s+/g, '');
      if (cleaned.length > max) {
        return { maxNonSpace: { requiredLength: max, actualLength: cleaned.length } };
      }
      return null;
    };
  }

  // Custom validator: no special characters in names
  noSpecialChars() {
    return (control: AbstractControl): ValidationErrors | null => {
      if (!control.value) return null;
      const value = control.value.toString();
      // Allow letters, spaces, hyphens, and apostrophes only
      const pattern = /^[a-zA-Z\s'-]+$/;
      if (!pattern.test(value)) {
        return { noSpecialChars: true };
      }
      return null;
    };
  }

  // Custom validator: valid email domain
  validEmailDomain() {
    return (control: AbstractControl): ValidationErrors | null => {
      if (!control.value) return null;
      const email = control.value.toString().toLowerCase();
      
      // Check for common typos in email domains
      const suspiciousDomains = ['gmial.com', 'gmai.com', 'yahooo.com', 'hotmial.com'];
      const domain = email.split('@')[1];
      
      if (domain && suspiciousDomains.includes(domain)) {
        return { suspiciousDomain: true };
      }
      
      return null;
    };
  }

  // Custom validator: phone length validation
  validPhoneLength() {
    return (control: AbstractControl): ValidationErrors | null => {
      if (!control.value) return null;
      const value = control.value.toString();
      
      if (value.length < 7) {
        return { tooShort: true };
      }
      
      if (value.length > 15) {
        return { tooLong: true };
      }
      
      return null;
    };
  }

  onPhoneInput(event: Event) {
    const input = event.target as HTMLInputElement;
    // Remove all non-numeric characters
    input.value = input.value.replace(/[^0-9]/g, '');
    // Limit to 15 characters
    if (input.value.length > 15) {
      input.value = input.value.slice(0, 15);
    }
    this.form.get('phoneNumber')?.setValue(input.value, { emitEvent: false });
  }

  // Helper method to get error message for a field
  getErrorMessage(fieldName: string): string {
    const control = this.form.get(fieldName);
    if (!control || !control.touched || !control.errors) return '';

    const errors = control.errors;
    
    if (errors['required']) return `${this.getFieldLabel(fieldName)} is required.`;
    if (errors['email']) return 'Enter a valid email address.';
    if (errors['minNonSpace']) return `${this.getFieldLabel(fieldName)} must be at least ${errors['minNonSpace'].requiredLength} letters.`;
    if (errors['maxNonSpace']) return `${this.getFieldLabel(fieldName)} cannot exceed ${errors['maxNonSpace'].requiredLength} letters.`;
    if (errors['noSpecialChars']) return `${this.getFieldLabel(fieldName)} can only contain letters, spaces, hyphens, and apostrophes.`;
    if (errors['suspiciousDomain']) return 'Please check your email domain for typos.';
    if (errors['pattern']) return 'Enter a valid phone number (digits only).';
    if (errors['tooShort']) return 'Phone number is too short (minimum 7 digits).';
    if (errors['tooLong']) return 'Phone number is too long (maximum 15 digits).';
    
    return '';
  }

  private getFieldLabel(fieldName: string): string {
    const labels: { [key: string]: string } = {
      firstName: 'First name',
      lastName: 'Last name',
      email: 'Email',
      phoneNumber: 'Phone number'
    };
    return labels[fieldName] || fieldName;
  }
}
