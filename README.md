# Madrasa Management System

A production-oriented, role-based **Madrasa Management System** built with **React Native (Expo + TypeScript)** and **Node.js (Express + TypeScript + MongoDB Atlas)**.

---

## Project Structure

```text
madrasa-management-system/
├── mobile/          # React Native + Expo Router mobile app
├── backend/         # Node.js + Express + Mongoose REST API
├── README.md
├── .gitignore
└── package.json
```

---

## Prerequisites

- **Node.js** 18+ (LTS recommended)
- **npm** 9+
- **MongoDB Atlas** cluster (or local MongoDB instance)
- **Expo Go** app on Android/iOS (for physical device testing)

---

## 1. Backend Setup

```bash
cd backend
npm install
cp .env.example .env
```

Edit `backend/.env` with your MongoDB Atlas connection string:

```env
PORT=5000
NODE_ENV=development
MONGODB_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/madrasa_management?retryWrites=true&w=majority
JWT_SECRET=your_long_random_secret
CLIENT_URL=http://localhost:8081
```

Start the backend in development mode:

```bash
npm run dev
```

Verify the Health Check API:

```text
GET http://localhost:5000/api/health
```

Expected response when MongoDB is connected:

```json
{
  "success": true,
  "message": "Madrasa Management API is running",
  "database": "connected"
}
```

---

## 2. Mobile Setup

```bash
cd mobile
npm install
cp .env.example .env
```

Edit `mobile/.env`:

```env
EXPO_PUBLIC_API_URL=http://YOUR_LOCAL_IP:5000/api
```

> **Note:** On physical Android/iOS devices, replace `YOUR_LOCAL_IP` with your computer's LAN IP (e.g., `192.168.1.100`). Do not use `localhost`.

Start Expo:

```bash
npm start
```

---

## 3. Root Scripts

From `madrasa-management-system/`:

| Command | Description |
|---|---|
| `npm run backend` | Start Express API in dev mode |
| `npm run backend:build` | Compile backend TypeScript |
| `npm run backend:typecheck` | Typecheck backend |
| `npm run mobile` | Start Expo dev server |
| `npm run mobile:typecheck` | Typecheck mobile app |

---

## Security Notes

- Never commit `.env` files to Git.
- Never expose `MONGODB_URI` or `JWT_SECRET` in the mobile application.
- All privileged operations remain exclusively on the backend API.
