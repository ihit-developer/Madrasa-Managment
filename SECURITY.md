# Security Architecture — Madrasa Management System

## Authentication & Sessions
- **Password Hashing:** `bcryptjs` with 12 salt rounds; password hashes have `select: false` and are stripped by `toSafeObject()`.
- **Access Tokens:** Short-lived JWT (`15m` default) validated by `authenticateUser`.
- **Refresh Tokens:** Opaque tokens stored as SHA-256 hashes in `RefreshSession` with family-based reuse detection.
- **Session Revocation:** Account deactivation/suspension or password change immediately revokes active sessions.

## Role-Based Access Control (RBAC)
- **Super Admin:** Platform owner; manages Teacher accounts and SaaS subscriptions; **READ-ONLY** access to operational Madrasa data.
- **Teacher:** Operational manager scoped to their authorized `madrasaId`.
- **Student:** Strictly **READ-ONLY** self-access derived from `req.user`.

## Data & Financial Integrity
- Unique compound indexes prevent duplicate monthly invoices (`{ studentId, billingPeriod }`), duplicate daily attendance (`{ studentId, attendanceDate }`), duplicate receipts (`receiptNumber`), and duplicate reminders (`idempotencyKey`).
- Financial totals, balances, and receipt numbers are always computed on the backend.
- CSV exports neutralize formula-injection prefixes (`=`, `+`, `-`, `@`, `\t`, `\r`).

## Remaining External Hardening
- Configure a real email/SMS/WhatsApp provider for password reset, invitation delivery, and external fee reminders.
- Configure S3/Cloudinary/Supabase Storage before enabling production file/logo uploads.
