# API Testing Guide — Madrasa Management System

## Base URL
- Local Web: `http://localhost:5000/api`
- Physical Device (LAN): `http://YOUR_LOCAL_IP:5000/api`

## Main Endpoint Groups
- **Health:** `GET /api/health`
- **Auth:** `POST /api/auth/login`, `/refresh`, `/logout`, `/logout-all`, `/change-password`, `/forgot-password`, `/reset-password`, `GET /api/auth/me`
- **Super Admin:** `/api/super-admin/dashboard/*`, `/teachers/*`, `/students/*`, `/activities`, `/reports`, `/subscriptions/dashboard`, `/subscription-plans`
- **Teacher:** `/api/teacher/dashboard/*`, `/students/*`, `/classes/*`, `/sections`, `/academic-programs`, `/fee-categories`, `/fee-structures`, `/fees/generate-monthly`, `/fees/invoices`, `/payments/*`, `/attendance/*`, `/academic-progress`, `/timetable/*`, `/announcements`, `/expenses`, `/donations`, `/financial-reports/overview`, `/reports/overview`, `/reports/export/:type`, `/fee-reminders/*`, `/settings`, `/subscription`
- **Student:** `/api/student/dashboard/*`, `/profile`, `/teacher`, `/fees`, `/payments`, `/attendance`, `/academic-progress`, `/timetable`, `/announcements`, `/notifications`

## Postman Environment Variables
- `API_BASE_URL`
- `SUPER_ADMIN_TOKEN`
- `TEACHER_TOKEN`
- `STUDENT_TOKEN`
