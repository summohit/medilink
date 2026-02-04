import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private baseUrl = environment.apiBaseUrl;

  constructor(private http: HttpClient) {}

  registerClinic(payload: {
    clinicName: string;
    email?: string;
    phone: string;
    password: string;
    adminName?: string;
  }) {
    return this.http.post(`${this.baseUrl}/auth/register-clinic`, payload);
  }

  login(payload: { identifier: string; password: string }) {
    return this.http.post(`${this.baseUrl}/auth/login`, payload);
  }

  setSession(user: { id: string; role: string; name?: string }) {
    localStorage.setItem('userId', user.id);
    localStorage.setItem('userRole', user.role);
    if (user.name) {
      localStorage.setItem('userName', user.name);
    }
  }

  clearSession() {
    localStorage.removeItem('userId');
    localStorage.removeItem('userRole');
    localStorage.removeItem('userName');
  }
}
