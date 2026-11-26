# TiffinBox Backend API

Express & MongoDB backend API for the TiffinBox Home Tiffin Service Manager.

[![Deploy to Render](https://render.com/images/deploy-to-render-button.svg)](https://render.com/deploy)

## Tech Stack
- **Runtime:** Node.js (>= 18)
- **Framework:** Express 4
- **Database:** MongoDB Atlas (Mongoose 8)
- **Authentication:** JWT (Access token + rotating Refresh token) with bcryptjs
- **Architecture:** MVC (Models, Controllers, Routes, Middleware, Utils)

---

## Deploy to Render

### Option 1: Automatic Blueprint (Recommended)
1. In your [Render Dashboard](https://dashboard.render.com), click **New +** > **Blueprint**.
2. Connect this repository (`bhavesh-y/tiffin-box-backend`).
3. Render reads `render.yaml` automatically and configures the service.
4. Fill in your `MONGO_URI` when prompted.
5. Click **Apply**.

### Option 2: Manual Web Service
1. In Render, click **New +** > **Web Service**.
2. Connect this repository.
3. Settings:
   - **Environment:** `Node`
   - **Build Command:** `npm install`
   - **Start Command:** `npm start`
   - **Health Check Path:** `/api/health`
4. Add Environment Variables:
   - `NODE_ENV`: `production`
   - `MONGO_URI`: `mongodb+srv://...`
   - `JWT_ACCESS_SECRET`: `<secure-random-key>`
   - `JWT_REFRESH_SECRET`: `<secure-random-key>`
5. Click **Create Web Service**.

---

## Local Development

```bash
# 1. Install dependencies
npm install

# 2. Configure environment
cp .env.example .env
# Edit .env with your MongoDB Atlas connection string

# 3. Seed initial admin account (admin@tiffinbox.com / admin123)
npm run seed

# 4. Start development server
npm run dev
# Server starts on http://localhost:5001
```

---

## API Endpoints

| Method | Route | Access | Description |
|---|---|---|---|
| POST | `/api/auth/register` | Public | Register customer or cook |
| POST | `/api/auth/login` | Public | Login with email & password |
| POST | `/api/auth/refresh` | Public | Rotate refresh token |
| POST | `/api/auth/logout` | Authenticated | Revoke refresh token |
| GET | `/api/auth/me` | Authenticated | Get current user profile |
| GET | `/api/plans` | Authenticated | List active plans (`?mine=1` for cook's own) |
| POST | `/api/plans` | Cook, Admin | Publish a new plan |
| PUT | `/api/plans/:id` | Cook, Admin | Update plan details / toggle active |
| PUT | `/api/plans/:id/menu` | Cook, Admin | Update weekly menu |
| POST | `/api/subscriptions` | Customer | Subscribe to a plan |
| GET | `/api/subscriptions/mine` | Customer | View customer subscriptions |
| POST | `/api/subscriptions/:id/pause` | Customer | Pause delivery for a specific date |
| POST | `/api/subscriptions/:id/resume` | Customer | Resume delivery for a paused date |
| POST | `/api/subscriptions/:id/cancel` | Customer | Cancel an active subscription |
| GET | `/api/deliveries?date=YYYY-MM-DD` | Cook | Daily delivery list (excludes paused/expired) |
| PATCH | `/api/deliveries/:id/done` | Cook | Mark delivery as completed |
| PATCH | `/api/deliveries/:id/undo` | Cook | Revert delivery status to pending |
| GET | `/api/bill?month=YYYY-MM` | Customer | Customer bill (delivered meals only) |
| GET | `/api/bill/cook?month=YYYY-MM` | Cook | Cook monthly earnings summary |
| GET | `/api/admin/users` | Admin | List all registered users |
| PATCH | `/api/admin/users/:id/role` | Admin | Update user role |
| GET | `/api/admin/reports?month=` | Admin | Platform statistics & monthly metrics |
| GET | `/api/health` | Public | Service health probe |
