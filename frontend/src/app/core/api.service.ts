import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { environment } from '../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class ApiService {
  private baseUrl = environment.apiBaseUrl;

  constructor(private http: HttpClient) {}

  createClinic(payload: any) {
    return this.http.post(`${this.baseUrl}/clinics`, payload);
  }

  getClinicMe() {
    return this.http.get(`${this.baseUrl}/clinics/me`);
  }

  addDoctorToClinic(clinicId: string, doctorUserId: string) {
    return this.http.post(`${this.baseUrl}/clinics/${clinicId}/doctors`, { doctorUserId });
  }

  removeDoctorFromClinic(clinicId: string, doctorUserId: string) {
    return this.http.delete(`${this.baseUrl}/clinics/${clinicId}/doctors/${doctorUserId}`);
  }

  getDoctorsByClinic(clinicId: string) {
    return this.http.get(`${this.baseUrl}/clinics/${clinicId}/doctors`);
  }

  createDoctor(clinicId: string, payload: any) {
    return this.http.post(`${this.baseUrl}/clinics/${clinicId}/doctors/create`, payload);
  }

  updateDoctor(clinicId: string, doctorUserId: string, payload: any) {
    return this.http.patch(`${this.baseUrl}/clinics/${clinicId}/doctors/${doctorUserId}`, payload);
  }

  getSpecializations() {
    return this.http.get(`${this.baseUrl}/meta/specializations`);
  }

  getLanguages() {
    return this.http.get(`${this.baseUrl}/meta/languages`);
  }

  getQualifications() {
    return this.http.get(`${this.baseUrl}/meta/qualifications`);
  }

  getDoctorMe() {
    return this.http.get(`${this.baseUrl}/doctors/me`);
  }

  updateDoctorMe(payload: any) {
    return this.http.patch(`${this.baseUrl}/doctors/me`, payload);
  }

  getUserMe() {
    return this.http.get(`${this.baseUrl}/users/me`);
  }

  updateUserMe(payload: any) {
    return this.http.patch(`${this.baseUrl}/users/me`, payload);
  }

  updateMyPassword(payload: { currentPassword: string; newPassword: string }) {
    return this.http.patch(`${this.baseUrl}/users/me/password`, payload);
  }

  createAppointment(payload: any) {
    return this.http.post(`${this.baseUrl}/appointments`, payload);
  }

  listAppointments(params?: { [key: string]: any }) {
    let httpParams = new HttpParams();
    if (params) {
      Object.keys(params).forEach((key) => {
        if (params[key] !== undefined && params[key] !== null) {
          httpParams = httpParams.set(key, params[key]);
        }
      });
    }
    return this.http.get(`${this.baseUrl}/appointments`, { params: httpParams });
  }
 
  updateAppointmentStatus(id: string, status: string) {
    return this.http.patch(`${this.baseUrl}/appointments/${id}/status`, { status });
  }

  updateAppointmentNotes(id: string, notes: string) {
    return this.http.patch(`${this.baseUrl}/appointments/${id}/notes`, { notes });
  }

  createPrescription(payload: any) {
    return this.http.post(`${this.baseUrl}/prescriptions`, payload);
  }

  updatePrescription(id: string, payload: any) {
    return this.http.patch(`${this.baseUrl}/prescriptions/${id}`, payload);
  }

  getPatients() {
    return this.http.get(`${this.baseUrl}/patients`);
  }

  createPatient(payload: any) {
    return this.http.post(`${this.baseUrl}/patients`, payload);
  }

  updatePatient(id: string, payload: any) {
    return this.http.patch(`${this.baseUrl}/patients/${id}`, payload);
  }

  getPrescriptionByAppointment(appointmentId: string) {
    return this.http.get(`${this.baseUrl}/prescriptions/by-appointment/${appointmentId}`);
  }

  getPrescriptionsByPatient(patientId: string) {
    return this.http.get(`${this.baseUrl}/prescriptions/by-patient/${patientId}`);
  }
}
