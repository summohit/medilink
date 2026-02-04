# Telemedicine MVP (MEAN Monorepo)

This repo is a monorepo with:
- `frontend/` Angular app (SCSS)
- `backend/` Node/Express API

## Local Dev (once registry access is available)

```bash
npm install
npm run dev:backend
```

If the Angular app is generated, run:

```bash
npm run dev:frontend
```

## Backend env
Copy `backend/.env.example` to `backend/.env` and update `MONGO_URI`.

## Deployment (Netlify + Render + Atlas)
- Frontend: deploy `frontend/` to Netlify
- Backend: deploy `backend/` to Render (Node service)
- Database: MongoDB Atlas

## Next Steps
- Create Angular app scaffold
- Build patient + doctor flows
- Integrate Jitsi room links
