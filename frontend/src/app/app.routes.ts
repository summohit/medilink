import { Routes } from '@angular/router';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'register' },
  {
    path: 'register',
    loadComponent: () =>
      import('./features/clinic-signup/clinic-signup.component').then(
        (m) => m.ClinicSignupComponent
      )
  },
  {
    path: 'login',
    loadComponent: () =>
      import('./features/auth-login/auth-login.component').then(
        (m) => m.AuthLoginComponent
      )
  },
  {
    path: 'dashboard',
    loadComponent: () =>
      import('./features/dashboard/dashboard.component').then(
        (m) => m.DashboardComponent
      )
  },
  {
    path: 'doctor-dashboard',
    loadComponent: () =>
      import('./features/doctor-dashboard/doctor-dashboard.component').then(
        (m) => m.DoctorDashboardComponent
      )
  },
  {
    path: 'doctors',
    loadComponent: () =>
      import('./features/doctors/doctors.component').then(
        (m) => m.DoctorsComponent
      )
  },
  {
    path: 'appointments',
    loadComponent: () =>
      import('./features/appointments/appointments.component').then(
        (m) => m.AppointmentsComponent
      )
  },
  {
    path: 'patients',
    loadComponent: () =>
      import('./features/patients/patients.component').then(
        (m) => m.PatientsComponent
      )
  },
  {
    path: 'settings',
    loadComponent: () =>
      import('./features/settings/settings.component').then(
        (m) => m.SettingsComponent
      )
  },
  {
    path: 'doctor-profile',
    loadComponent: () =>
      import('./features/doctor-profile/doctor-profile.component').then(
        (m) => m.DoctorProfileComponent
      )
  }
];
