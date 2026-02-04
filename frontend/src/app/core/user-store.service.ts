import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';
import { ApiService } from './api.service';

export interface UserProfile {
  id?: string;
  role?: string;
  name?: string;
  firstName?: string;
  lastName?: string;
  email?: string;
  phoneNumber?: string;
  avatarUrl?: string;
}

@Injectable({
  providedIn: 'root'
})
export class UserStoreService {
  private userSubject = new BehaviorSubject<UserProfile | null>(null);
  user$ = this.userSubject.asObservable();
  private loaded = false;

  constructor(private api: ApiService) {
    const cached = this.getCachedUser();
    this.userSubject.next(cached);
  }

  private getCachedUser(): UserProfile {
    return {
      name: localStorage.getItem('userName') || 'User',
      role: localStorage.getItem('userRole') || 'clinic_admin',
      avatarUrl: localStorage.getItem('userAvatar') || ''
    };
  }

  load() {
    const cachedRole = localStorage.getItem('userRole') || '';
    const currentRole = this.userSubject.value?.role || '';
    if (this.loaded && this.userSubject.value && cachedRole && cachedRole === currentRole) return;
    this.loaded = true;

    this.api.getUserMe().subscribe({
      next: (res: any) => {
        const user = res?.user || {};
        this.setUser(user);
      },
      error: () => {
        this.userSubject.next(this.getCachedUser());
      }
    });
  }

  setUser(user: UserProfile) {
    this.userSubject.next(user);
    if (user?.name) localStorage.setItem('userName', user.name);
    if (user?.role) localStorage.setItem('userRole', user.role);
    if (user?.avatarUrl !== undefined) {
      localStorage.setItem('userAvatar', user.avatarUrl || '');
    }
  }

  getSnapshot() {
    return this.userSubject.value;
  }

  refresh() {
    this.loaded = false;
    this.load();
  }
}
