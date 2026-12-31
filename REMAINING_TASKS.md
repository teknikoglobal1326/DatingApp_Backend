# LoveVibe Platform — Remaining Tasks & Home Laptop Setup

> **Last Updated:** 31 Dec 2026  
> **Repos:** `DatingApp_Backend`, `DatingApp_Admin`, `DatingApp_Website`

---

## 1. Quick Setup on Home Laptop

### Prerequisites
- Node.js 22+ LTS & npm
- MySQL 8 (port `3306`, database `dating_app`)
- Redis 7 (or Memurai on Windows, port `6379`)

### Clone & Run
```powershell
git clone https://github.com/teknikoglobal1326/DatingApp_Backend.git
git clone https://github.com/teknikoglobal1326/DatingApp_Admin.git
git clone https://github.com/teknikoglobal1326/DatingApp_Website.git
```

**Backend:**
```powershell
cd DatingApp_Backend
npm install
copy .env.example .env   # Fill DB_USER, DB_PASSWORD, JWT secrets, Razorpay, Agora, FCM keys
npm run migration:run
npm run start:dev        # REST API + Swagger (:3000/docs)
npm run start:ws:dev     # Socket.IO Realtime (:3001)
npm run start:worker:dev # BullMQ Call/Chat Watchdogs
```

**Admin & Website:**
```powershell
cd DatingApp_Admin && npm install && copy .env.example .env && npm run dev    # :5173
cd DatingApp_Website && npm install && copy .env.example .env && npm run dev  # :5174
```

---

## 2. Remaining Tasks Checklist

### A. Backend (`DatingApp_Backend`)
- [ ] **Run / Verify MySQL Migrations:** Verify `src/database/migrations/` runs cleanly on fresh MySQL 8 database (`npm run migration:run`).
- [ ] **Production Agora Token Builder:** Replace dev HMAC token envelope in `src/modules/rtc/agora.service.ts` with official `agora-token` (`RtcTokenBuilder2`).
- [ ] **Production FCM / APNs VoIP Dispatch:** Wire `firebase-admin` (and APNs VoIP for iOS CallKit) inside `src/modules/notifications/notifications.service.ts`.
- [ ] **Real S3 / MinIO Signed URLs:** Replace placeholder URLs in `src/modules/uploads/uploads.controller.ts` with `@aws-sdk/client-s3` + `@aws-sdk/s3-request-presigner`.
- [ ] **SMS OTP Provider:** Wire MSG91 / Twilio in `src/modules/auth/auth.service.ts` (currently returns `devOtp` in development).
- [ ] **RazorpayX Payouts (Optional):** Wire automated bank/UPI payouts in `src/modules/withdrawals/withdrawals.service.ts` (manual UTR already works).
- [ ] **Nightly Cron Jobs:** Schedule `GET /admin/reports/trial-balance` and Agora usage reconciliation as BullMQ repeatable jobs.
- [ ] **Tests:** Add unit & integration tests for `BillingService`, `CallsService` concurrency/grace window, `PaymentsService`, and `AgencyScopeGuard`.

### B. Super Admin (`DatingApp_Admin`)
- [ ] **Connect Live Backend APIs:** Replace `localStorage` seeder (`src/shared/stores/seedData.store.ts`) with TanStack Query hooks calling `/api/v1/auth/admin/login` and `/api/v1/admin/*`.
- [ ] **Optional Extra Screens:** Add `Support Tickets`, `CMS & Banners`, `Broadcast Notifications`, and dedicated side-by-side `KYC Review Queue` (KYC review is currently inside `Withdrawals`).
- [ ] **TOTP 2FA:** Add optional 2FA verification step in `LoginPage.tsx`.

### C. Website & Agency Portal (`DatingApp_Website`)
- [ ] **Connect Agency Auth & APIs:** Wire `AgencyLayout` & `AgencyDashboardPage` to `/api/v1/agency/*` and add Agency Login / Registration + KYC.
- [ ] **Build Remaining Agency Pages:** `My Mapped Hosts`, `Host Applications Review`, `Host Invites (Link / QR)`, `Commission Statements`, `Agency Withdrawals`, `Notifications`, `Agency Profile`, and `Terms & Privacy` (fetching from `/api/v1/cms/:slug`).
