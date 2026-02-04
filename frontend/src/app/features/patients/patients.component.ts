import { Component, OnInit, ChangeDetectionStrategy, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { SidebarComponent } from '../../layout/sidebar/sidebar.component';
import { TopbarComponent } from '../../layout/topbar/topbar.component';
import { ApiService } from '../../core/api.service';
import { UserStoreService } from '../../core/user-store.service';
import { ReactiveFormsModule, FormBuilder, Validators, FormGroup, FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';

@Component({
  selector: 'app-patients',
  standalone: true,
  imports: [CommonModule, SidebarComponent, TopbarComponent, ReactiveFormsModule, FormsModule, MatIconModule],
  templateUrl: './patients.component.html',
  styleUrl: './patients.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class PatientsComponent implements OnInit {
  userName = 'User';
  patients: any[] = [];
  loading = false;
  showCreate = false;
  openMenuIndex: number | null = null;
  submitAttempted = false;
  editingPatientId: string | null = null;
  saving = false;
  togglingId: string | null = null;
  searchQuery = '';
  statusFilter: 'all' | 'active' | 'inactive' = 'all';

  form!: FormGroup;

  constructor(
    private api: ApiService,
    private userStore: UserStoreService,
    private fb: FormBuilder,
    private cdr: ChangeDetectorRef
  ) {
    this.form = this.fb.group({
      name: ['', [Validators.required]],
      phoneNumber: ['', [Validators.required, Validators.pattern(/^[0-9]{7,15}$/)]],
      email: ['', [Validators.email]]
    });
  }

  ngOnInit(): void {
    this.userStore.load();
    this.userStore.user$.subscribe((user) => {
      if (user?.firstName || user?.lastName) {
        this.userName = `${user.firstName || ''} ${user.lastName || ''}`.trim();
      } else if (user?.name) {
        this.userName = user.name;
      }
      this.cdr.markForCheck();
    });

    this.loadPatients();
  }

  loadPatients() {
    this.loading = true;
    this.api.getPatients().subscribe({
      next: (res: any) => {
        this.patients = res?.patients || [];
        this.loading = false;
        this.cdr.markForCheck();
      },
      error: () => {
        this.loading = false;
        this.cdr.markForCheck();
      }
    });
  }

  get filteredPatientsList() {
    const query = this.searchQuery.trim().toLowerCase();
    return this.patients.filter((p) => {
      const matchesStatus =
        this.statusFilter === 'all' ||
        (this.statusFilter === 'active' && p.isActive !== false) ||
        (this.statusFilter === 'inactive' && p.isActive === false);

      const matchesQuery =
        !query ||
        `${p.name || ''} ${p.phoneNumber || ''} ${p.email || ''}`
          .toLowerCase()
          .includes(query);

      return matchesStatus && matchesQuery;
    });
  }

  resetFilters() {
    this.searchQuery = '';
    this.statusFilter = 'all';
  }

  toggleMenu(index: number) {
    this.openMenuIndex = this.openMenuIndex === index ? null : index;
  }

  togglePatientActive(p: any) {
    if (!p?._id) return;
    this.togglingId = p._id;
    const next = p.isActive === false ? true : false;
    this.api.updatePatient(p._id, { isActive: next }).subscribe({
      next: () => {
        this.togglingId = null;
        this.loadPatients();
      },
      error: () => {
        this.togglingId = null;
        alert('Failed to update patient status.');
      }
    });
    this.openMenuIndex = null;
  }

  openCreate() {
    this.showCreate = true;
    this.submitAttempted = false;
    this.form.reset();
    this.editingPatientId = null;
  }

  closeCreate() {
    this.showCreate = false;
    this.submitAttempted = false;
    this.editingPatientId = null;
  }

  editPatient(p: any) {
    this.editingPatientId = p._id;
    this.showCreate = true;
    this.submitAttempted = false;
    this.form.patchValue({
      name: p.name || '',
      phoneNumber: p.phoneNumber || '',
      email: p.email || ''
    });
  }

  createPatient() {
    this.submitAttempted = true;

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.saving = true;
    const payload = this.form.value;
    const request$ = this.editingPatientId
      ? this.api.updatePatient(this.editingPatientId, payload)
      : this.api.createPatient(payload);

    request$.subscribe({
      next: () => {
        this.saving = false;
        this.form.reset();
        this.submitAttempted = false;
        this.closeCreate();
        this.loadPatients();
      },
      error: (err) => {
        this.saving = false;
        if (err?.status === 409) {
          alert('Patient phone or email already exists.');
        } else {
          alert(err?.error?.error || 'Failed to create patient.');
        }
      }
    });
  }

  onPhoneInput(event: Event) {
    const input = event.target as HTMLInputElement;
    input.value = input.value.replace(/[^0-9]/g, '');
    this.form.get('phoneNumber')?.setValue(input.value, { emitEvent: false });
  }

  // Helper methods for template
  isFieldInvalid(fieldName: string): boolean {
    const field = this.form.get(fieldName);
    return !!(this.submitAttempted && field && field.invalid);
  }

  getFieldError(fieldName: string): string {
    const field = this.form.get(fieldName);
    if (!field || !field.errors) {
      return '';
    }

    if (field.errors['required']) {
      return `${this.formatFieldName(fieldName)} is required`;
    }
    if (field.errors['pattern']) {
      return `${this.formatFieldName(fieldName)} format is invalid`;
    }
    if (field.errors['email']) {
      return 'Email format is invalid';
    }

    return '';
  }

  private formatFieldName(fieldName: string): string {
    return fieldName.charAt(0).toUpperCase() + fieldName.slice(1).replace(/([A-Z])/g, ' $1');
  }
}
