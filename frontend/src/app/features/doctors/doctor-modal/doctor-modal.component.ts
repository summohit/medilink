import { Component, EventEmitter, Input, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatIconModule } from '@angular/material/icon';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';

@Component({
  selector: 'app-doctor-modal',
  standalone: true,
  imports: [CommonModule, MatIconModule, FormsModule, ReactiveFormsModule],
  templateUrl: './doctor-modal.component.html',
  styleUrl: './doctor-modal.component.scss'
})
export class DoctorModalComponent {
  @Input() form: any;
  @Input() avatarUrl = '';
  @Input() availability: any[] = [];
  @Input() specOptions: string[] = [];
  @Input() langOptions: string[] = [];
  @Input() qualOptions: string[] = [];
  @Input() title = 'Add Doctor';
  @Input() selectedSpecs: string[] = [];
  @Input() selectedLangs: string[] = [];
  @Input() selectedQuals: string[] = [];
  @Input() specError = false;
  @Input() qualError = false;
  @Input() availabilityError = false;
  @Input() uploading = false;
  @Input() submitting = false;
  @Input() step = 0;
  @Input() submitAttempted = false;
  @Input() showPassword = false;
  @Input() requirePassword = true;

  @Output() close = new EventEmitter<void>();
  @Output() save = new EventEmitter<void>();
  @Output() imageSelected = new EventEmitter<any>();
  @Output() phoneInput = new EventEmitter<Event>();
  @Output() toggleSpec = new EventEmitter<string>();
  @Output() toggleLang = new EventEmitter<string>();
  @Output() toggleQual = new EventEmitter<string>();
  @Output() togglePassword = new EventEmitter<void>();

  specQuery = '';
  langQuery = '';
  qualQuery = '';
  steps = ['Basic', 'Credentials', 'Expertise', 'Availability'];
  dragOver = false;
  stepAttemptedIndex: number | null = null;

  filteredSpecs() {
    return this.specOptions.filter((s) => s.toLowerCase().includes(this.specQuery.toLowerCase()));
  }

  filteredLangs() {
    return this.langOptions.filter((s) => s.toLowerCase().includes(this.langQuery.toLowerCase()));
  }

  filteredQuals() {
    return this.qualOptions.filter((s) => s.toLowerCase().includes(this.qualQuery.toLowerCase()));
  }

  goToStep(index: number) {
    if (index < 0 || index > this.steps.length - 1) return;
    this.step = index;
  }

  next() {
    this.stepAttemptedIndex = this.step;

    if (this.step === 0) {
      this.markStepTouched(['name', 'phoneNumber', 'email']);
      if (
        this.isInvalid('name') ||
        this.isInvalid('phoneNumber') ||
        this.isInvalid('email')
      ) {
        return;
      }
    }

    if (this.step === 1) {
      this.markStepTouched(['registrationNumber', 'consultationFee', 'password']);
      if (
        this.isInvalid('registrationNumber') ||
        this.isInvalid('consultationFee') ||
        (this.requirePassword && this.isInvalid('password'))
      ) {
        return;
      }
    }

    if (this.step === 2) {
      const missingQuals = (this.selectedQuals || []).length === 0;
      const missingSpecs = (this.selectedSpecs || []).length === 0;
      if (missingQuals || missingSpecs) {
        return;
      }
    }

    if (this.step === 3) {
      const hasAvailability = (this.availability || []).some((a) => a.start && a.end);
      if (!hasAvailability) {
        return;
      }
    }

    this.goToStep(this.step + 1);
  }

  private markStepTouched(controls: string[]) {
    if (!this.form) return;
    controls.forEach((name) => this.form.get(name)?.markAsTouched());
  }

  back() {
    this.goToStep(this.step - 1);
  }

  hasError(controlName: string, error: string) {
    const control = this.form?.get(controlName);
    if (!control) return false;
    return (this.submitAttempted || control.touched) && control.hasError(error);
  }

  isInvalid(controlName: string) {
    const control = this.form?.get(controlName);
    if (!control) return false;
    return (this.submitAttempted || control.touched) && control.invalid;
  }

  onDragOver(event: DragEvent) {
    event.preventDefault();
    this.dragOver = true;
  }

  onDragLeave(event: DragEvent) {
    event.preventDefault();
    this.dragOver = false;
  }

  onDrop(event: DragEvent) {
    event.preventDefault();
    this.dragOver = false;
    const file = event.dataTransfer?.files?.[0];
    if (file) {
      this.imageSelected.emit(file);
    }
  }
}
