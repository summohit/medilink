import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { SidebarComponent } from '../../layout/sidebar/sidebar.component';
import { TopbarComponent } from '../../layout/topbar/topbar.component';
import { ReactiveFormsModule, FormBuilder, Validators, FormGroup, FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { ApiService } from '../../core/api.service';
import { finalize } from 'rxjs';
import { UserStoreService } from '../../core/user-store.service';
import { environment } from '../../../environments/environment';

@Component({
  selector: 'app-doctor-profile',
  standalone: true,
  imports: [CommonModule, SidebarComponent, TopbarComponent, ReactiveFormsModule, FormsModule, MatIconModule],
  templateUrl: './doctor-profile.component.html',
  styleUrl: './doctor-profile.component.scss'
})
export class DoctorProfileComponent implements OnInit {
  userName = 'Doctor';
  loading = false;
  saving = false;
  submitAttempted = false;
  successMessage = '';
  errorMessage = '';
  avatarUrl = '';
  uploading = false;

  specOptions: string[] = [];
  langOptions: string[] = [];
  qualOptions: string[] = [];
  specQuery = '';
  langQuery = '';
  qualQuery = '';
  selectedSpecs: string[] = [];
  selectedLangs: string[] = [];
  selectedQuals: string[] = [];

  availability = [
    { day: 'Mon', dayOfWeek: 1, start: '10:00', end: '18:00' },
    { day: 'Tue', dayOfWeek: 2, start: '10:00', end: '18:00' },
    { day: 'Wed', dayOfWeek: 3, start: '10:00', end: '18:00' },
    { day: 'Thu', dayOfWeek: 4, start: '10:00', end: '18:00' },
    { day: 'Fri', dayOfWeek: 5, start: '10:00', end: '18:00' },
    { day: 'Sat', dayOfWeek: 6, start: '10:00', end: '18:00' },
    { day: 'Sun', dayOfWeek: 0, start: '10:00', end: '18:00' }
  ];

  form!: FormGroup;
  availabilityMissing = false;

  constructor(
    private api: ApiService,
    private userStore: UserStoreService,
    private fb: FormBuilder,
    private cdr: ChangeDetectorRef
  ) {
    this.form = this.fb.group({
      name: ['', [Validators.required, this.minNonSpace(3)]],
      phoneNumber: ['', [Validators.required, Validators.pattern(/^[0-9]{7,15}$/)]],
      email: ['', [Validators.required, Validators.email]],
      registrationNumber: ['', [Validators.required]],
      consultationFee: [0, [Validators.required]],
      about: ['']
    });
  }

  ngOnInit(): void {
    this.userStore.load();
    this.userStore.user$.subscribe((user) => {
      if (user?.firstName || user?.lastName) {
        this.userName = `${user.firstName || ''} ${user.lastName || ''}`.trim();
      } else if (user?.name) {
        this.userName = user.name || 'Doctor';
      }
    });

    this.loadMeta();
    this.loadProfile();
  }

  loadMeta() {
    this.api.getSpecializations().subscribe({ next: (res: any) => (this.specOptions = res?.items || []) });
    this.api.getLanguages().subscribe({ next: (res: any) => (this.langOptions = res?.items || []) });
    this.api.getQualifications().subscribe({ next: (res: any) => (this.qualOptions = res?.items || []) });
  }

  loadProfile() {
    this.loading = true;
    this.api.getDoctorMe().subscribe({
      next: (res: any) => {
        const profile = res?.profile || {};
        const user = profile?.user || {};
        if (user) {
          const role = localStorage.getItem('userRole') || 'doctor';
          const current = this.userStore.getSnapshot() || {};
          this.userStore.setUser({ ...current, ...user, role });
        }
        this.avatarUrl = user.avatarUrl || '';
        this.selectedQuals = profile.qualifications || [];
        this.selectedSpecs = profile.specializations || [];
        this.selectedLangs = profile.languages || [];
        this.form.patchValue({
          name: user.name || '',
          phoneNumber: user.phoneNumber || '',
          email: user.email || '',
          registrationNumber: profile.registrationNumber || '',
          consultationFee: profile.consultationFee || 0,
          about: profile.about || ''
        });
        if (profile.availability && profile.availability.length > 0) {
          this.loadAvailability(profile.availability);
        }
        this.loading = false;
        this.cdr.detectChanges();
      },
      error: () => {
        this.loading = false;
        this.cdr.detectChanges();
      }
    });
  }

  loadAvailability(avail: any[]) {
    this.availability = [
      { day: 'Mon', dayOfWeek: 1, start: '10:00', end: '18:00' },
      { day: 'Tue', dayOfWeek: 2, start: '10:00', end: '18:00' },
      { day: 'Wed', dayOfWeek: 3, start: '10:00', end: '18:00' },
      { day: 'Thu', dayOfWeek: 4, start: '10:00', end: '18:00' },
      { day: 'Fri', dayOfWeek: 5, start: '10:00', end: '18:00' },
      { day: 'Sat', dayOfWeek: 6, start: '10:00', end: '18:00' },
      { day: 'Sun', dayOfWeek: 0, start: '10:00', end: '18:00' }
    ];
    avail.forEach((slot: any) => {
      const dayIndex = this.availability.findIndex((a) => a.dayOfWeek === slot.dayOfWeek);
      if (dayIndex !== -1) {
        this.availability[dayIndex].start = slot.startTime || '10:00';
        this.availability[dayIndex].end = slot.endTime || '18:00';
      }
    });
  }

  filteredSpecs() {
    return this.specOptions.filter((s) => s.toLowerCase().includes(this.specQuery.toLowerCase()));
  }
  filteredLangs() {
    return this.langOptions.filter((s) => s.toLowerCase().includes(this.langQuery.toLowerCase()));
  }
  filteredQuals() {
    return this.qualOptions.filter((s) => s.toLowerCase().includes(this.qualQuery.toLowerCase()));
  }

  toggleSpec(item: string) {
    this.selectedSpecs = this.selectedSpecs.includes(item)
      ? this.selectedSpecs.filter((v) => v !== item)
      : [...this.selectedSpecs, item];
  }
  toggleLang(item: string) {
    this.selectedLangs = this.selectedLangs.includes(item)
      ? this.selectedLangs.filter((v) => v !== item)
      : [...this.selectedLangs, item];
  }
  toggleQual(item: string) {
    this.selectedQuals = this.selectedQuals.includes(item)
      ? this.selectedQuals.filter((v) => v !== item)
      : [...this.selectedQuals, item];
  }

  async onDoctorImageSelected(event: any) {
    let file: File | undefined;
    if (event instanceof File) {
      file = event;
    } else {
      const input = event.target as HTMLInputElement;
      if (!input.files || input.files.length === 0) return;
      file = input.files[0];
    }
    if (!file) return;
    this.uploading = true;
    this.cdr.detectChanges();

    const formData = new FormData();
    formData.append('file', file);
    formData.append('upload_preset', environment.cloudinaryUploadPreset);

    try {
      const res = await fetch(
        `https://api.cloudinary.com/v1_1/${environment.cloudinaryCloudName}/image/upload`,
        {
          method: 'POST',
          body: formData
        }
      );
      const data = await res.json();
      this.avatarUrl = data.secure_url || '';
      if (this.avatarUrl) {
        this.saveAvatarOnly();
      }
    } catch (error) {
      alert('Failed to upload image.');
    } finally {
      this.uploading = false;
      this.cdr.detectChanges();
    }
  }

  onPhoneInput(event: Event) {
    const input = event.target as HTMLInputElement;
    input.value = input.value.replace(/[^0-9]/g, '');
    this.form.get('phoneNumber')?.setValue(input.value, { emitEvent: false });
  }

  saveProfile() {
    this.submitAttempted = true;
    this.successMessage = '';
    this.errorMessage = '';
    this.form.markAllAsTouched();
    if (this.form.invalid) return;
    if (this.selectedQuals.length === 0 || this.selectedSpecs.length === 0) {
      this.availabilityMissing = false;
      return;
    }
    const hasAvailability = this.availability.some((a) => a.start && a.end);
    this.availabilityMissing = !hasAvailability;
    if (!hasAvailability) return;

    this.saving = true;
    const availability = this.availability
      .filter((a) => a.start && a.end)
      .map((a) => ({
        dayOfWeek: a.dayOfWeek,
        startTime: a.start,
        endTime: a.end
      }));

    const payload = {
      name: this.form.value.name,
      phoneNumber: this.form.value.phoneNumber,
      email: this.form.value.email,
      registrationNumber: this.form.value.registrationNumber,
      consultationFee: this.form.value.consultationFee,
      qualifications: this.selectedQuals,
      specializations: this.selectedSpecs,
      languages: this.selectedLangs,
      availability,
      about: this.form.value.about || '',
      avatarUrl: this.avatarUrl
    };

    this.api
      .updateDoctorMe(payload)
      .pipe(
        finalize(() => {
          this.saving = false;
          this.cdr.detectChanges();
        })
      )
      .subscribe({
        next: (res: any) => {
          this.submitAttempted = false;
          this.successMessage = 'Profile updated successfully.';
          this.errorMessage = '';
          const updatedUser = res?.profile?.user;
          if (updatedUser) {
            const role = localStorage.getItem('userRole') || 'doctor';
            const current = this.userStore.getSnapshot() || {};
            this.userStore.setUser({ ...current, ...updatedUser, role });
            this.userStore.refresh();
          }
          this.cdr.detectChanges();
        },
        error: (err) => {
          this.errorMessage = err?.error?.error || 'Failed to update profile.';
          this.successMessage = '';
          this.cdr.detectChanges();
        }
      });
  }


  private saveAvatarOnly() {
    this.successMessage = '';
    this.errorMessage = '';
    this.saving = true;
    this.api
      .updateDoctorMe({ avatarUrl: this.avatarUrl })
      .pipe(
        finalize(() => {
          this.saving = false;
          this.cdr.detectChanges();
        })
      )
      .subscribe({
        next: (res: any) => {
          const updatedUser = res?.profile?.user;
          if (updatedUser) {
            const role = localStorage.getItem('userRole') || 'doctor';
            const current = this.userStore.getSnapshot() || {};
            this.userStore.setUser({ ...current, ...updatedUser, role });
            this.userStore.refresh();
          }
          this.successMessage = 'Profile photo updated.';
          this.errorMessage = '';
          this.cdr.detectChanges();
        },
        error: (err) => {
          this.errorMessage = err?.error?.error || 'Failed to update photo.';
          this.successMessage = '';
          this.cdr.detectChanges();
        }
      });
  }

  minNonSpace(min: number) {
    return (control: any) => {
      const value = (control.value || '').toString();
      const cleaned = value.replace(/\s+/g, '');
      if (cleaned.length < min) return { minNonSpace: true };
      return null;
    };
  }
}
