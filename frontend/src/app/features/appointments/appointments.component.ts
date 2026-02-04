import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { SidebarComponent } from '../../layout/sidebar/sidebar.component';
import { TopbarComponent } from '../../layout/topbar/topbar.component';
import { ApiService } from '../../core/api.service';
import { UserStoreService } from '../../core/user-store.service';
import { ReactiveFormsModule, FormBuilder, Validators, FormGroup, FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { environment } from '../../../environments/environment';

@Component({
  selector: 'app-appointments',
  standalone: true,
  imports: [
    CommonModule,
    SidebarComponent,
    TopbarComponent,
    ReactiveFormsModule,
    FormsModule,
    MatIconModule
  ],
  templateUrl: './appointments.component.html',
  styleUrl: './appointments.component.scss'
})
export class AppointmentsComponent implements OnInit {
  userName = 'User';
  clinicId = '';
  doctors: any[] = [];
  patients: any[] = [];
  appointments: any[] = [];
  selected: any = null;
  loading = false;
  showCreate = false;
  createError = '';
  searchQuery = '';
  creatingAppointment = false;
  createAttempted = false;
  isDoctor = false;
  doctorId = '';
  doctorLabel = '';
  notesSaving = false;
  notesMessage = '';
  prescriptionLoading = false;
  prescription: any = null;
  prescriptionError = '';
  prescriptionSubmitting = false;
  diagnosis = '';
  prescriptionNotes = '';
  followUpInDays: number | null = null;
  medications: Array<{ name: string; strength?: string; dosage?: string; duration?: string; instructions?: string }> = [];
  prescriptionImageUrl = '';
  prescriptionUploading = false;
  showNotesModal = false;
  modalTab: 'notes' | 'prescription' = 'notes';
  editMode = false;
  prescriptionAttempted = false;

  // Track which appointment is being updated
  updatingAppointmentId: string | null = null;
  updatingStatus: string | null = null;

  filters = {
    status: 'all',
    from: '',
    to: ''
  };

  createForm!: FormGroup;
  patientQuery = '';
  selectedPatient: any = null;
  showPatientDropdown = false;
  showPatientCreate = false;
  creatingPatient = false;
  patientCreateError = '';
  patientForm!: FormGroup;

  constructor(
    private api: ApiService,
    private userStore: UserStoreService,
    private fb: FormBuilder,
    private cdr: ChangeDetectorRef
  ) {
    this.createForm = this.fb.group({
      patientId: ['', [Validators.required]],
      doctorId: ['', [Validators.required]],
      date: ['', [Validators.required]],
      time: ['', [Validators.required]],
      mode: ['video', [Validators.required]]
    });

    this.patientForm = this.fb.group({
      name: ['', [Validators.required]],
      phoneNumber: ['', [Validators.required, Validators.pattern(/^[0-9]{7,15}$/)]],
      email: ['', [Validators.email]]
    });
  }

  ngOnInit(): void {
    const cachedRole = localStorage.getItem('userRole');
    this.isDoctor = cachedRole === 'doctor';
    this.doctorId = localStorage.getItem('userId') || '';
    this.userStore.load();
    this.userStore.user$.subscribe((user) => {
      if (user?.firstName || user?.lastName) {
        this.userName = `${user.firstName || ''} ${user.lastName || ''}`.trim();
      } else if (user?.name) {
        this.userName = user.name;
      }
      this.isDoctor = user?.role === 'doctor';
      this.doctorId = user?.id || '';
      this.doctorLabel = user?.name || '';
      if (this.isDoctor && this.doctorId) {
        this.createForm.patchValue({ doctorId: this.doctorId });
        this.loadAppointments();
      }
    });

    if (!this.isDoctor) {
      this.api.getClinicMe().subscribe({
        next: (res: any) => {
          this.clinicId = res?.clinic?._id || res?.clinic?.id || '';
          this.doctors = res?.doctors || [];
          // Load appointments after clinic ID is available
          this.loadAppointments();
          this.cdr.detectChanges();
        }
      });
    }

    this.api.getPatients().subscribe({
      next: (res: any) => {
        this.patients = res?.patients || [];
        this.cdr.detectChanges();
      }
    });
  }

  loadAppointments() {
    if (this.isDoctor) {
      if (!this.doctorId) return;
    } else {
      // Don't load if clinic ID is not available yet
      if (!this.clinicId) {
        setTimeout(() => this.loadAppointments(), 100);
        return;
      }
    }

    this.loading = true;
    const params: any = this.isDoctor ? { doctorId: this.doctorId } : { clinicId: this.clinicId };
    if (this.filters.status !== 'all') params.status = this.filters.status;
    if (this.filters.from) params.from = this.filters.from;
    if (this.filters.to) params.to = this.filters.to;

    this.api.listAppointments(params).subscribe({
      next: (res: any) => {
        this.appointments = res?.appointments || [];
        // Only set selected if it's not already set
        if (!this.selected && this.appointments.length > 0) {
          this.selected = this.appointments[0];
        }
        // Load prescription only when opening modal
        this.loading = false;
        this.cdr.detectChanges();
      },
      error: () => {
        this.loading = false;
        this.cdr.detectChanges();
      }
    });
  }

  selectAppointment(item: any) {
    this.selected = item;
  }

  openCreate() {
    this.showCreate = true;
    this.createError = '';
    this.showPatientCreate = false;
    this.createAttempted = false;
  }

  closeCreate() {
    this.showCreate = false;
    this.createError = '';
    this.showPatientCreate = false;
    this.createAttempted = false;
  }

  createAppointment() {
    this.createAttempted = true;
    if (this.createForm.invalid) {
      this.createForm.markAllAsTouched();
      return;
    }

    const { patientId, doctorId, date, time, mode } = this.createForm.value;
    const scheduledTime = new Date(`${date}T${time}:00.000Z`).toISOString();

    this.createError = '';
    this.creatingAppointment = true;
    this.api
      .createAppointment({
        patientId,
        doctorId,
        scheduledTime,
        mode,
        clinicId: this.clinicId
      })
      .subscribe({
        next: () => {
          this.creatingAppointment = false;
          this.createForm.reset({ mode: 'video' });
          this.selectedPatient = null;
          this.patientQuery = '';
          this.closeCreate();
          this.loadAppointments();
        },
        error: (err) => {
          this.creatingAppointment = false;
          this.createError = err?.error?.error || 'Failed to create appointment.';
        }
      });
  }

  filteredPatients() {
    return this.patients.filter((p) => {
      const matchesActive = p.isActive !== false;
      const matchesQuery = `${p.name} ${p.phoneNumber} ${p.email || ''}`
        .toLowerCase()
        .includes(this.patientQuery.toLowerCase());
      return matchesActive && matchesQuery;
    });
  }

  selectPatient(p: any) {
    this.selectedPatient = p;
    this.patientQuery = `${p.name} (${p.phoneNumber})`;
    this.createForm.patchValue({ patientId: p._id });
    this.showPatientDropdown = false;
  }

  onPatientFocus() {
    this.showPatientDropdown = true;
  }

  onPatientBlur() {
    setTimeout(() => {
      this.showPatientDropdown = false;
    }, 150);
  }

  togglePatientCreate() {
    this.showPatientCreate = !this.showPatientCreate;
    this.patientCreateError = '';
    if (this.showPatientCreate) {
      this.patientForm.reset();
    }
  }

  createPatientInline() {
    this.patientCreateError = '';
    if (this.patientForm.invalid) {
      this.patientForm.markAllAsTouched();
      return;
    }
    this.creatingPatient = true;
    const payload = this.patientForm.value;
    this.api.createPatient(payload).subscribe({
      next: (res: any) => {
        this.creatingPatient = false;
        const newPatient = res?.patient;
        if (newPatient) {
          this.patients = [newPatient, ...this.patients];
          this.selectPatient(newPatient);
        }
        this.showPatientCreate = false;
      },
      error: (err) => {
        this.creatingPatient = false;
        if (err?.status === 409) {
          this.patientCreateError = 'Patient already exists. Please select from the list.';
        } else {
          this.patientCreateError = err?.error?.error || 'Failed to create patient.';
        }
      }
    });
  }

  onPatientPhoneInput(event: Event) {
    const input = event.target as HTMLInputElement;
    input.value = input.value.replace(/[^0-9]/g, '');
    this.patientForm.get('phoneNumber')?.setValue(input.value, { emitEvent: false });
  }

  get filteredAppointments() {
    const query = this.searchQuery.trim().toLowerCase();
    return this.appointments.filter((a) => {
      if (!query) return true;
      const patient = a.patient?.name || '';
      const doctor = a.doctor?.name || '';
      return `${patient} ${doctor}`.toLowerCase().includes(query);
    });
  }

  updateStatus(status: string) {
    if (!this.selected) return;

    // Set loading state
    this.updatingAppointmentId = this.selected._id;
    this.updatingStatus = status;

    this.api.updateAppointmentStatus(this.selected._id, status).subscribe({
      next: () => {
        this.updatingAppointmentId = null;
        this.updatingStatus = null;
        this.loadAppointments();
        this.cdr.detectChanges();
      },
      error: () => {
        this.updatingAppointmentId = null;
        this.updatingStatus = null;
        alert('Failed to update status.');
        this.cdr.detectChanges();
      }
    });
  }

  saveNotes() {
    if (!this.selected?._id) return;
    this.notesSaving = true;
    this.notesMessage = '';
    this.api.updateAppointmentNotes(this.selected._id, this.selected.doctorNotes || '').subscribe({
      next: (res: any) => {
        this.notesSaving = false;
        this.notesMessage = 'Notes saved.';
        if (res?.appointment) {
          this.selected = res.appointment;
        }
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.notesSaving = false;
        this.notesMessage = err?.error?.error || 'Failed to save notes.';
        this.cdr.detectChanges();
      }
    });
  }

  loadPrescription(appointmentId?: string) {
    if (!appointmentId) return;
    this.prescriptionLoading = true;
    this.prescriptionError = '';
    this.prescription = null;
    this.api.getPrescriptionByAppointment(appointmentId).subscribe({
      next: (res: any) => {
        this.prescription = res?.prescription || null;
        if (this.prescription) {
          this.diagnosis = this.prescription.diagnosis || '';
          this.prescriptionNotes = this.prescription.notes || '';
          this.followUpInDays = this.prescription.followUpInDays ?? null;
          this.medications = (this.prescription.medications || []).map((m: any) => ({ ...m }));
          this.prescriptionImageUrl = this.prescription.imageUrl || '';
        } else {
          this.diagnosis = '';
          this.prescriptionNotes = '';
          this.followUpInDays = null;
          this.medications = [];
          this.prescriptionImageUrl = '';
        }
        this.prescriptionLoading = false;
        this.cdr.detectChanges();
      },
      error: (err) => {
        if (err?.status === 404) {
          this.prescription = null;
        } else {
          this.prescriptionError = 'Failed to load prescription.';
        }
        this.prescriptionLoading = false;
        this.cdr.detectChanges();
      }
    });
  }

  addMedication() {
    this.medications = [...this.medications, { name: '' }];
  }

  removeMedication(index: number) {
    this.medications = this.medications.filter((_, i) => i !== index);
  }

  createPrescription() {
    this.prescriptionAttempted = true;
    if (!this.selected?._id || !this.selected?.patient?._id || !this.doctorId) {
      console.error('Missing identifiers for prescription', {
        appointmentId: this.selected?._id,
        patientId: this.selected?.patient?._id,
        doctorId: this.doctorId
      });
      this.prescriptionError = 'Missing appointment or patient info.';
      return;
    }
    if (!this.diagnosis?.trim()) {
      this.prescriptionError = 'Diagnosis is required.';
      return;
    }
    if (!this.followUpInDays && this.followUpInDays !== 0) {
      this.prescriptionError = 'Follow-up (days) is required.';
      return;
    }
    if (this.medications.some((m) => !m.name)) {
      this.prescriptionError = 'Medication name is required.';
      return;
    }
    if (this.medications.length === 0) {
      this.prescriptionError = 'Add at least one medication.';
      return;
    }
    this.prescriptionSubmitting = true;
    this.prescriptionError = '';

    const payload = {
      appointmentId: this.selected._id,
      patientId: this.selected.patient._id,
      doctorId: this.doctorId,
      diagnosis: this.diagnosis,
      notes: this.prescriptionNotes,
      medications: this.medications,
      followUpInDays: this.followUpInDays || undefined,
      imageUrl: this.prescriptionImageUrl || undefined
    };

    const request$ = this.prescription?._id
      ? this.api.updatePrescription(this.prescription._id, payload)
      : this.api.createPrescription(payload);

    request$.subscribe({
      next: (res: any) => {
        this.prescriptionAttempted = false;
        this.prescriptionSubmitting = false;
        this.prescription = res?.prescription || this.prescription;
        if (this.prescription) {
          this.diagnosis = this.prescription.diagnosis || '';
          this.prescriptionNotes = this.prescription.notes || '';
          this.followUpInDays = this.prescription.followUpInDays ?? null;
          this.medications = (this.prescription.medications || []).map((m: any) => ({ ...m }));
          this.prescriptionImageUrl = this.prescription.imageUrl || '';
        }
        this.editMode = false;
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.prescriptionSubmitting = false;
        this.prescriptionError = err?.error?.error || 'Failed to create prescription.';
        this.cdr.detectChanges();
      }
    });
  }

  openNotesModal(tab: 'notes' | 'prescription' = 'notes', appt?: any) {
    if (appt) {
      this.selected = appt;
    }
    if (!this.selected) return;
    this.modalTab = tab;
    this.showNotesModal = true;
    this.editMode = false;
    this.notesMessage = '';
    this.prescriptionError = '';
    this.prescriptionAttempted = false;
    this.loadPrescription(this.selected._id);
  }

  closeNotesModal() {
    this.showNotesModal = false;
    this.editMode = false;
    this.prescriptionAttempted = false;
  }

  enableEdit() {
    if (!this.isDoctor) return;
    this.editMode = true;
  }

  async onPrescriptionImageSelected(event: any) {
    let file: File | undefined;
    if (event instanceof File) {
      file = event;
    } else {
      const input = event.target as HTMLInputElement;
      if (!input.files || input.files.length === 0) return;
      file = input.files[0];
    }
    if (!file) return;
    this.prescriptionUploading = true;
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
      this.prescriptionImageUrl = data.secure_url || '';
    } catch (error) {
      this.prescriptionError = 'Failed to upload image.';
    } finally {
      this.prescriptionUploading = false;
      this.cdr.detectChanges();
    }
  }

  resetFilters() {
    this.searchQuery = '';
    this.filters = { status: 'all', from: '', to: '' };
    this.loadAppointments();
  }

  // Helper method to check if a status button is loading
  isStatusLoading(status: string): boolean {
    return this.updatingAppointmentId === this.selected?._id && this.updatingStatus === status;
  }

  // Helper method to get status badge color
  getStatusColor(status: string): string {
    const statusColors: { [key: string]: string } = {
      'booked': '#f3f4f6',
      'confirmed': '#dbeafe',
      'completed': '#dcfce7',
      'cancelled': '#fee2e2',
      'no_show': '#fef3c7'
    };
    return statusColors[status] || '#f3f4f6';
  }

  // Helper method to get status text color
  getStatusTextColor(status: string): string {
    const statusColors: { [key: string]: string } = {
      'booked': '#6b7280',
      'confirmed': '#0369a1',
      'completed': '#15803d',
      'cancelled': '#991b1b',
      'no_show': '#92400e'
    };
    return statusColors[status] || '#6b7280';
  }
}
