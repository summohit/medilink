import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { UserStoreService } from '../../core/user-store.service';

@Component({
  selector: 'app-sidebar',
  standalone: true,
  imports: [CommonModule, RouterLink, RouterLinkActive, MatIconModule],
  templateUrl: './sidebar.component.html',
  styleUrl: './sidebar.component.scss'
})
export class SidebarComponent implements OnInit {
  menu: Array<{ label: string; route: string; icon: string; badge?: string }> = [
    { label: 'Overview', route: '/dashboard', icon: 'dashboard' },
    { label: 'Appointments', route: '/appointments', icon: 'event' },
    { label: 'Doctors', route: '/doctors', icon: 'medical_services' },
    { label: 'Patients', route: '/patients', icon: 'group' }
  ];

  account = [
    { label: 'Settings', route: '/settings', icon: 'settings' },
    { label: 'Logout', route: '/login', icon: 'logout', danger: true }
  ];

  constructor(private userStore: UserStoreService) {}

  ngOnInit(): void {
    this.userStore.load();
    this.userStore.user$.subscribe((user) => {
      const role = user?.role || localStorage.getItem('userRole') || 'clinic_admin';
      if (role === 'doctor') {
        this.menu = [
          { label: 'Overview', route: '/doctor-dashboard', icon: 'dashboard' },
          { label: 'Appointments', route: '/appointments', icon: 'event' },
          { label: 'Profile', route: '/doctor-profile', icon: 'person' }
        ];
        this.account = [{ label: 'Logout', route: '/login', icon: 'logout', danger: true }];
      } else {
        this.menu = [
          { label: 'Overview', route: '/dashboard', icon: 'dashboard' },
          { label: 'Appointments', route: '/appointments', icon: 'event' },
          { label: 'Doctors', route: '/doctors', icon: 'medical_services' },
          { label: 'Patients', route: '/patients', icon: 'group' }
        ];
        this.account = [
          { label: 'Settings', route: '/settings', icon: 'settings' },
          { label: 'Logout', route: '/login', icon: 'logout', danger: true }
        ];
      }
    });
  }
}
