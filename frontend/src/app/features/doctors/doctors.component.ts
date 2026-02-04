import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { SidebarComponent } from '../../layout/sidebar/sidebar.component';
import { TopbarComponent } from '../../layout/topbar/topbar.component';
import { UserStoreService } from '../../core/user-store.service';
import { ApiService } from '../../core/api.service';
import { ReactiveFormsModule, FormBuilder, Validators, FormGroup, FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { environment } from '../../../environments/environment';
import { DoctorModalComponent } from './doctor-modal/doctor-modal.component';

@Component({
  selector: 'app-doctors',
  standalone: true,
  imports: [
    CommonModule,
    SidebarComponent,
    TopbarComponent,
    ReactiveFormsModule,
    FormsModule,
    MatIconModule,
    DoctorModalComponent
  ],
  templateUrl: './doctors.component.html',
  styleUrl: './doctors.component.scss'
})
export class DoctorsComponent implements OnInit {
  userName = 'User';
  clinicId = '';
  doctors: any[] = [];
  loading = false;
  loadError = '';
  showModal = false;
  submitting = false;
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
  avatarUrl = '';
  modalStep = 0;
  specError = false;
  availabilityError = false;
  qualError = false;
  editingDoctorId: string | null = null;
  openMenuIndex: number | null = null;
  togglingDoctorId: string | null = null;
  searchQuery = '';
  statusFilter: 'all' | 'active' | 'inactive' = 'all';
  specFilter = 'all';
  qualFilter = 'all';
  submitAttempted = false;
  showPassword = false;

  form!: FormGroup;

  constructor(
    private userStore: UserStoreService,
    private api: ApiService,
    private fb: FormBuilder,
    private cdr: ChangeDetectorRef // Add ChangeDetectorRef
  ) {
    this.form = this.fb.group({
      name: ['', [Validators.required, this.minNonSpace(3)]],
      phoneNumber: ['', [Validators.required, Validators.pattern(/^[0-9]{7,15}$/)]],
      email: ['', [Validators.required, Validators.email]],
      registrationNumber: ['', [Validators.required]],
      password: ['', [Validators.minLength(8)]],
      consultationFee: [0, [Validators.required]],
      about: ['']
    });
  }

  private setDoctorValidators(isEdit: boolean) {
    const emailControl = this.form.get('email');
    const passwordControl = this.form.get('password');
    if (emailControl) {
      emailControl.setValidators([Validators.required, Validators.email]);
      emailControl.updateValueAndValidity({ emitEvent: false });
    }
    if (passwordControl) {
      const validators = isEdit ? [Validators.minLength(8)] : [Validators.required, Validators.minLength(8)];
      passwordControl.setValidators(validators);
      passwordControl.updateValueAndValidity({ emitEvent: false });
    }
  }

  ngOnInit(): void {
    // Load user data first, then load doctors
    this.userStore.load();
    this.userStore.user$.subscribe((user) => {
      if (user?.firstName || user?.lastName) {
        this.userName = `${user.firstName || ''} ${user.lastName || ''}`.trim();
      } else if (user?.name) {
        this.userName = user.name;
      }
      this.cdr.detectChanges(); // Trigger change detection
    });

    // Load doctors and metadata immediately
    this.loadClinicDoctors();
    this.loadMeta();
  }

  loadClinicDoctors() {
    this.loading = true;
    this.loadError = '';
    this.cdr.detectChanges(); // Ensure loading state is reflected
    
    this.api.getClinicMe().subscribe({
      next: (res: any) => {
        console.log("res", res);
        this.clinicId = res?.clinic?._id || res?.clinic?.id || '';
        this.doctors = res?.doctors || [];
        this.loading = false;
        this.cdr.detectChanges(); // Trigger change detection after data loads
      },
      error: (err) => {
        this.loading = false;
        this.loadError = 'Unable to load doctors. Please refresh.';
        this.cdr.detectChanges(); // Trigger change detection on error
        console.error('Error loading doctors:', err);
      }
    });
  }

  loadMeta() {
    this.api.getSpecializations().subscribe({
      next: (res: any) => {
        this.specOptions = res?.items || [];
        this.cdr.detectChanges();
      },
      error: (err) => console.error('Error loading specializations:', err)
    });
    this.api.getLanguages().subscribe({
      next: (res: any) => {
        this.langOptions = res?.items || [];
        this.cdr.detectChanges();
      },
      error: (err) => console.error('Error loading languages:', err)
    });
    this.api.getQualifications().subscribe({
      next: (res: any) => {
        this.qualOptions = res?.items || [];
        this.cdr.detectChanges();
      },
      error: (err) => console.error('Error loading qualifications:', err)
    });
  }

  openModal() {
    this.modalStep = 0;
    this.editingDoctorId = null;
    this.showModal = true;
    this.submitAttempted = false;
    this.showPassword = false;
    this.setDoctorValidators(false);
    // Reset availability to default times
    this.resetAvailabilityToDefault();
    this.avatarUrl = '';
     this.form.reset();
    this.cdr.detectChanges();
    
  }

  closeModal() {
    this.showModal = false;
    // Close any open menus when modal closes
    this.openMenuIndex = null;
    this.submitAttempted = false;
    this.showPassword = false;
    this.cdr.detectChanges();
  }

  // Simple toggle - menu will auto-close when clicking row or other menu buttons
  toggleMenu(index: number, event: Event) {
    event.stopPropagation();
    this.openMenuIndex = this.openMenuIndex === index ? null : index;
    this.cdr.detectChanges();
  }

  // Close menu when clicking on the row
  closeMenuOnRowClick() {
    this.openMenuIndex = null;
  }

  editDoctor(doc: any, event?: Event) {
    if (event) {
      event.stopPropagation();
    }
    this.editingDoctorId = doc.user?._id || null;
    this.avatarUrl = doc.user?.avatarUrl || '';
    this.selectedQuals = doc.qualifications || [];
    this.selectedSpecs = doc.specializations || [];
    this.selectedLangs = doc.languages || [];
    this.form.patchValue({
      name: doc.user?.name || '',
      phoneNumber: doc.user?.phoneNumber || '',
      email: doc.user?.email || '',
      registrationNumber: doc.registrationNumber || '',
      password: '',
      consultationFee: doc.consultationFee || 0,
      about: doc.about || ''
    });
    
    // Load doctor's availability or use default
    if (doc.availability && doc.availability.length > 0) {
      this.loadDoctorAvailability(doc.availability);
    } else {
      this.resetAvailabilityToDefault();
    }
    
    this.modalStep = 0;
    this.showModal = true;
    this.submitAttempted = false;
    this.showPassword = false;
    this.setDoctorValidators(true);
    this.openMenuIndex = null;
    this.cdr.detectChanges();
  }

  // Helper method to load doctor's existing availability
  loadDoctorAvailability(availability: any[]) {
    // Reset all to default first
    this.resetAvailabilityToDefault();
    
    // Then populate with doctor's actual availability
    availability.forEach((slot: any) => {
      const dayIndex = this.availability.findIndex(a => a.dayOfWeek === slot.dayOfWeek);
      if (dayIndex !== -1) {
        this.availability[dayIndex].start = slot.startTime || '10:00';
        this.availability[dayIndex].end = slot.endTime || '18:00';
      }
    });
  }

  // Helper method to reset availability to default
  resetAvailabilityToDefault() {
    this.availability = [
      { day: 'Mon', dayOfWeek: 1, start: '10:00', end: '18:00' },
      { day: 'Tue', dayOfWeek: 2, start: '10:00', end: '18:00' },
      { day: 'Wed', dayOfWeek: 3, start: '10:00', end: '18:00' },
      { day: 'Thu', dayOfWeek: 4, start: '10:00', end: '18:00' },
      { day: 'Fri', dayOfWeek: 5, start: '10:00', end: '18:00' },
      { day: 'Sat', dayOfWeek: 6, start: '10:00', end: '18:00' },
      { day: 'Sun', dayOfWeek: 0, start: '10:00', end: '18:00' }
    ];
  }

  toggleDoctorActive(doc: any, event: Event) {
    event.stopPropagation();
    if (!this.clinicId || !doc.user?._id) return;
    this.togglingDoctorId = doc.user._id;
    const next = !doc.isActive;
    this.api
      .updateDoctor(this.clinicId, doc.user._id, { isActive: next })
      .subscribe({
        next: () => {
          this.togglingDoctorId = null;
          this.loadClinicDoctors();
          this.cdr.detectChanges();
        },
        error: () => {
          this.togglingDoctorId = null;
          alert('Failed to update doctor status.');
          this.cdr.detectChanges();
        }
      });
    this.openMenuIndex = null;
  }

  toggleSpec(item: string) {
    if (this.selectedSpecs.includes(item)) {
      this.selectedSpecs = this.selectedSpecs.filter((v) => v !== item);
    } else {
      this.selectedSpecs = [...this.selectedSpecs, item];
    }
  }

  toggleLang(item: string) {
    if (this.selectedLangs.includes(item)) {
      this.selectedLangs = this.selectedLangs.filter((v) => v !== item);
    } else {
      this.selectedLangs = [...this.selectedLangs, item];
    }
  }

  toggleQual(item: string) {
    if (this.selectedQuals.includes(item)) {
      this.selectedQuals = this.selectedQuals.filter((v) => v !== item);
    } else {
      this.selectedQuals = [...this.selectedQuals, item];
    }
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

  get filteredDoctorsList() {
    const query = this.searchQuery.trim().toLowerCase();
    return this.doctors.filter((doc) => {
      const isActive = doc.isActive !== false;
      const matchesStatus =
        this.statusFilter === 'all' ||
        (this.statusFilter === 'active' && isActive) ||
        (this.statusFilter === 'inactive' && !isActive);

      const matchesSpec =
        this.specFilter === 'all' ||
        (doc.specializations || []).includes(this.specFilter);

      const matchesQual =
        this.qualFilter === 'all' ||
        (doc.qualifications || []).includes(this.qualFilter);

      const searchable = `${doc.user?.name || ''} ${doc.user?.phoneNumber || ''} ${doc.user?.email || ''}`.toLowerCase();
      const matchesQuery = !query || searchable.includes(query);

      return matchesStatus && matchesSpec && matchesQual && matchesQuery;
    });
  }

  resetFilters() {
    this.searchQuery = '';
    this.statusFilter = 'all';
    this.specFilter = 'all';
    this.qualFilter = 'all';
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
    } catch (error) {
      console.error('Error uploading image:', error);
      alert('Failed to upload image. Please try again.');
    } finally {
      this.uploading = false;
      this.cdr.detectChanges();
    }
  }

  saveDoctor() {
    this.submitAttempted = true;
    this.form.markAllAsTouched();
    const hasAvailability = this.availability.some((a) => a.start && a.end);
    this.specError = this.selectedSpecs.length === 0;
    this.qualError = this.selectedQuals.length === 0;
    this.availabilityError = !hasAvailability;

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      const controls = this.form.controls;
      if (
        controls['name'].invalid ||
        controls['phoneNumber'].invalid ||
        controls['email'].invalid
      ) {
        this.openModal();
        this.forceStep(0);
      } else if (controls['registrationNumber'].invalid || controls['consultationFee'].invalid || controls['password'].invalid) {
        this.forceStep(1);
      } else if (this.qualError || this.specError) {
        this.forceStep(2);
      } else if (this.availabilityError) {
        this.forceStep(3);
      }
      return;
    }
    if (this.qualError || this.specError || this.availabilityError) {
      if (this.qualError || this.specError) this.forceStep(2);
      if (this.availabilityError) this.forceStep(3);
      return;
    }
    if (!this.clinicId) return;

    this.submitting = true;
    this.cdr.detectChanges();
    
    const availability = this.availability
      .filter((a) => a.start && a.end)
      .map((a) => ({
        dayOfWeek: a.dayOfWeek,
        startTime: a.start,
        endTime: a.end
      }));

    const payload: any = {
      name: this.form.value.name,
      phoneNumber: this.form.value.phoneNumber,
      email: this.form.value.email,
      qualifications: this.selectedQuals,
      registrationNumber: this.form.value.registrationNumber,
      specializations: this.selectedSpecs,
      languages: this.selectedLangs,
      consultationFee: this.form.value.consultationFee,
      availability,
      about: this.form.value.about || '',
      avatarUrl: this.avatarUrl
    };
    if (this.form.value.password) {
      payload.password = this.form.value.password;
    }

    const request$ = this.editingDoctorId
      ? this.api.updateDoctor(this.clinicId, this.editingDoctorId, payload)
      : this.api.createDoctor(this.clinicId, payload);

    request$
      .subscribe({
        next: () => {
          this.submitting = false;
          this.closeModal();
          this.loadClinicDoctors();
          this.selectedQuals = [];
          this.selectedSpecs = [];
          this.selectedLangs = [];
          this.form.reset({ consultationFee: 0 });
          this.avatarUrl = '';
          this.editingDoctorId = null;
          this.resetAvailabilityToDefault();
          this.cdr.detectChanges();
        },
        error: (err) => {
          this.submitting = false;
          const msg = err?.error?.error || 'Failed to save doctor.';
          alert(msg);
          this.cdr.detectChanges();
        }
      });
  }

  onPhoneInput(event: Event) {
    const input = event.target as HTMLInputElement;
    input.value = input.value.replace(/[^0-9]/g, '');
    this.form.get('phoneNumber')?.setValue(input.value, { emitEvent: false });
  }

  minNonSpace(min: number) {
    return (control: any) => {
      const value = (control.value || '').toString();
      const cleaned = value.replace(/\s+/g, '');
      if (cleaned.length < min) return { minNonSpace: true };
      return null;
    };
  }

  forceStep(step: number) {
    this.modalStep = step;
  }
}
