import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { SidebarComponent } from '../../layout/sidebar/sidebar.component';
import { TopbarComponent } from '../../layout/topbar/topbar.component';
import { UserStoreService } from '../../core/user-store.service';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, SidebarComponent, TopbarComponent],
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.scss'
})
export class DashboardComponent implements OnInit {
  userName = 'User';

  constructor(private userStore: UserStoreService) {}

  ngOnInit(): void {
    this.userStore.load();
    this.userStore.user$.subscribe((user) => {
      if (user?.firstName || user?.lastName) {
        this.userName = `${user.firstName || ''} ${user.lastName || ''}`.trim();
      } else if (user?.name) {
        this.userName = user.name;
      }
    });
  }
}
