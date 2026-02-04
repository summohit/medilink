import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { SidebarComponent } from '../../layout/sidebar/sidebar.component';
import { TopbarComponent } from '../../layout/topbar/topbar.component';
import { UserStoreService } from '../../core/user-store.service';
import { ApiService } from '../../core/api.service';

@Component({
  selector: 'app-doctor-dashboard',
  standalone: true,
  imports: [CommonModule, SidebarComponent, TopbarComponent],
  templateUrl: './doctor-dashboard.component.html',
  styleUrl: './doctor-dashboard.component.scss'
})
export class DoctorDashboardComponent implements OnInit {
  userName = 'Doctor';
  doctorId = '';
  loading = false;
  todayCount = 0;
  upcomingCount = 0;
  upcoming: any[] = [];

  constructor(private userStore: UserStoreService, private api: ApiService) {}

  ngOnInit(): void {
    this.userStore.load();
    this.userStore.user$.subscribe((user) => {
      if (user?.firstName || user?.lastName) {
        this.userName = `${user.firstName || ''} ${user.lastName || ''}`.trim();
      } else if (user?.name) {
        this.userName = user.name || 'Doctor';
      }
      this.doctorId = user?.id || '';
      if (this.doctorId) {
        this.loadAppointments();
      }
    });
  }

  loadAppointments() {
    if (!this.doctorId) return;
    this.loading = true;
    this.api.listAppointments({ doctorId: this.doctorId, limit: 200 }).subscribe({
      next: (res: any) => {
        const list = res?.appointments || [];
        const today = new Date();
        const startOfDay = new Date(today.getFullYear(), today.getMonth(), today.getDate());
        const endOfDay = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 1);
        this.todayCount = list.filter((a: any) => {
          const time = new Date(a.scheduledTime);
          return time >= startOfDay && time < endOfDay;
        }).length;
        this.upcoming = list.filter((a: any) => new Date(a.scheduledTime) >= startOfDay).slice(0, 5);
        this.upcomingCount = this.upcoming.length;
        this.loading = false;
      },
      error: () => {
        this.loading = false;
      }
    });
  }
}

