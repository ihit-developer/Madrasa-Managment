# Deployment Guide — Madrasa Management System

## 1. Backend Deployment (Node.js + Express + TypeScript)

```bash
cd backend
npm install
npm run build
npm run start
```

### Required Backend Environment Variables

| Variable | Description |
|---|---|
| `NODE_ENV` | `production` |
| `PORT` | HTTP port (default `5000`) |
| `MONGODB_URI` | MongoDB Atlas connection string |
| `JWT_SECRET` | Long random secret (min 32 chars) |
| `JWT_ACCESS_EXPIRES_IN` | e.g., `15m` |
| `JWT_REFRESH_EXPIRES_DAYS` | e.g., `30` |
| `CLIENT_URL` | Comma-separated allowed CORS origins |

### Health Check

```text
GET /api/health
```

Returns HTTP `200` with `"database": "connected"` when healthy, or `503` when MongoDB is disconnected.

---

## 2. Mobile Build (Expo EAS)

```bash
cd mobile
npm install --legacy-peer-deps
npx eas build --platform android --profile production
npx eas build --platform ios --profile production
```

Set `EXPO_PUBLIC_API_URL` in EAS environment settings to your production HTTPS API URL (e.g., `https://api.yourdomain.com/api`). Never store backend secrets in `EXPO_PUBLIC_*` variables.
