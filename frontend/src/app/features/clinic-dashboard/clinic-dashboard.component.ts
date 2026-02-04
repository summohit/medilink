import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-clinic-dashboard',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './clinic-dashboard.component.html',
  styleUrl: './clinic-dashboard.component.scss'
})
export class ClinicDashboardComponent {
  clinic = {
    name: 'Rural Health Clinic',
    location: 'Jaipur, Rajasthan',
    phone: '+91 90000 00000'
  };

  doctors = [
    { name: 'Dr. R Kumar', specialization: 'General Medicine', status: 'Active' },
    { name: 'Dr. Anita Rao', specialization: 'Pediatrics', status: 'Active' },
    { name: 'Dr. Samir Ali', specialization: 'Dermatology', status: 'On Leave' }
  ];

  appointments = [
    { patient: 'Asha Patel', time: '10:30 AM', doctor: 'Dr. R Kumar', status: 'Booked' },
    { patient: 'Rahul Das', time: '11:15 AM', doctor: 'Dr. Anita Rao', status: 'Confirmed' },
    { patient: 'Maya Singh', time: '12:05 PM', doctor: 'Dr. Samir Ali', status: 'Pending' }
  ];
}
