# MediLink — Telemedicine MVP (MEAN Monorepo)

![Status](https://img.shields.io/badge/status-active%20development-blue)
![Stack](https://img.shields.io/badge/stack-MEAN-informational)
![UI](https://img.shields.io/badge/frontend-Angular%20%2B%20SCSS-ff6f00)
![Backend](https://img.shields.io/badge/backend-Node%20%2B%20Express-3c873a)
![DB](https://img.shields.io/badge/database-MongoDB-4db33d)

MediLink is a telemedicine MVP built as a **MEAN monorepo** with role-based experiences for **Clinic Admin** and **Doctor**.

## Highlights
- Clinic admin onboarding + management
- Doctors, patients, appointments
- Doctor notes + prescriptions
- Doctor profile + dashboard
- Change password modal
- Cloudinary image uploads

## Monorepo Structure
```
backend/   # Node/Express API + MongoDB
frontend/  # Angular (SCSS) web app
```

## Requirements
- Node.js 18+
- MongoDB (Atlas or local)

## Quick Start
```bash
npm install
```

### Backend
```bash
npm run dev:backend
```

### Frontend
```bash
npm run dev:frontend
```

## Environment
Copy `backend/.env.example` to `backend/.env` and update:
```
MONGO_URI=your_mongodb_connection
```

Cloudinary config lives in:
```
frontend/src/environments/environment.ts
```

## Core Features
### Clinic Admin
- Create clinic account
- Add/edit doctors (qualifications, specializations, languages)
- Manage patients
- Create/manage appointments

### Doctor
- Doctor dashboard
- View & manage own appointments
- Add/edit notes and prescriptions
- Update doctor profile and availability

## Deployment (Netlify + Render + Atlas)
- **Frontend:** deploy `frontend/` on Netlify
- **Backend:** deploy `backend/` on Render (Node service)
- **Database:** MongoDB Atlas

## Roadmap
- Patient portal
- Jitsi video integration
- Notifications & reminders
