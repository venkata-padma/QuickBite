# QuickBite — Full-Stack Food Delivery Platform (MERN)

QuickBite is a production-oriented food delivery platform built with **MongoDB, Express.js, React.js (Vite), Node.js, Tailwind CSS, and Socket.IO**. It supports four distinct roles: **Customer**, **Restaurant Owner**, **Delivery Partner**, and **Admin**.

---

## Architecture & Directory Structure

```text
QuickBite/
├── backend/
│   ├── postman/QuickBite.postman_collection.json
│   ├── src/
│   │   ├── config/         # MongoDB connection & Cloudinary helper
│   │   ├── controllers/    # HTTP request/response handlers (12 modules)
│   │   ├── middleware/     # JWT auth, RBAC, Zod validation, Multer, error handler
│   │   ├── models/         # 11 Mongoose schemas with indexes
│   │   ├── routes/         # REST API v1 route definitions
│   │   ├── services/       # Auth, Order, Payment, Delivery, Notification business logic
│   │   ├── sockets/        # Authenticated Socket.IO rooms & real-time events
│   │   ├── utils/          # ApiError, ApiResponse, asyncHandler, JWT helpers, seed script
│   │   ├── validators/     # Zod schemas
│   │   ├── app.js          # Express app configuration
│   │   └── server.js       # HTTP + Socket.IO entrypoint
│   ├── tests/api.test.js   # Vitest + Supertest integration suite
│   └── .env.example
├── frontend/
│   ├── src/
│   │   ├── components/     # Reusable UI, layout, restaurant, food, cart & order components
│   │   ├── context/        # AuthContext, CartContext, NotificationContext (Socket.IO)
│   │   ├── hooks/          # useAuth, useCart
│   │   ├── layouts/        # CustomerLayout, RestaurantLayout, DeliveryLayout, AdminLayout
│   │   ├── pages/          # Auth, Customer, Restaurant, Delivery, and Admin views
│   │   ├── routes/         # ProtectedRoute, RoleBasedRoute, AppRoutes
│   │   ├── services/       # Axios API client with refresh-token retry interceptor
│   │   └── utils/          # Constants, currency formatter, Zod client schemas
│   └── .env.example
├── .gitignore
└── README.md
```

---

## Local Setup

### 1. Backend Setup
```bash
cd backend
npm install
cp .env.example .env
```
Configure `backend/.env`:
- `MONGODB_URI` — Your MongoDB Atlas connection string
- `JWT_ACCESS_SECRET` & `JWT_REFRESH_SECRET` — Strong random secrets
- `CLIENT_URL=http://localhost:5173`
- Optional: `CLOUDINARY_*` (for image uploads) and `RAZORPAY_*` (for Razorpay test payments)

Start backend:
```bash
npm run dev
```

### 2. Optional Demo Seed Data
After configuring `MONGODB_URI` in `backend/.env`:
```bash
cd backend
npm run seed
```
This creates demo accounts (`admin@quickbite.local`, `owner1@quickbite.local`, `owner2@quickbite.local`, `rider@quickbite.local`, `customer@quickbite.local`) with password `QuickBite@123` (or `SEED_DEMO_PASSWORD` from `.env`).

### 3. Frontend Setup
```bash
cd frontend
npm install
cp .env.example .env
npm run dev
```

---

## API Reference (`/api/v1`)

| Group | Endpoints | Description |
| :--- | :--- | :--- |
| **Auth** | `POST /auth/register`, `POST /auth/login`, `POST /auth/refresh`, `POST /auth/logout`, `GET /auth/me`, `POST /auth/forgot-password`, `POST /auth/reset-password` | Registration (blocks public `admin` role), JWT access + HttpOnly refresh cookie rotation |
| **Users** | `GET/PUT /users/profile`, `POST /users/avatar`, `GET/POST/PUT/DELETE /users/addresses`, `GET/POST /users/wishlist` | Profile, Cloudinary avatar, multi-address CRUD, restaurant wishlist |
| **Restaurants** | `GET /restaurants`, `GET /restaurants/:id`, `GET/PUT /restaurants/owner/me`, `POST /restaurants`, `POST /restaurants/owner/logo`, `POST /restaurants/owner/banner`, `GET /restaurants/owner/analytics` | Search/filter/paginate approved kitchens, owner storefront & sales analytics |
| **Categories** | `GET /categories`, `GET /categories/owner/me`, `POST /categories`, `PATCH/DELETE /categories/:id` | Restaurant menu categories |
| **Foods** | `GET /foods`, `GET /foods/owner/me`, `GET /foods/:id`, `POST /foods`, `PUT/DELETE /foods/:id`, `PATCH /foods/:id/availability`, `POST /foods/:id/image` | Menu items, search/filter by price/rating/veg, availability toggle |
| **Cart** | `GET /cart`, `POST /cart/items`, `PATCH/DELETE /cart/items/:foodId`, `DELETE /cart` | Single-restaurant cart enforcement, server-calculated totals |
| **Orders** | `POST /orders`, `GET /orders/my`, `GET /orders/restaurant`, `GET /orders/:id`, `PATCH /orders/:id/status`, `PATCH /orders/:id/cancel` | Idempotent checkout, item price snapshots, strict lifecycle state machine |
| **Payments** | `POST /payments/create/:orderId`, `POST /payments/verify-simulated`, `POST /payments/verify-razorpay`, `GET /payments/order/:orderId` | COD, Simulated test payment, and Razorpay HMAC-SHA256 verification |
| **Deliveries** | `GET /deliveries/available`, `GET /deliveries/my`, `POST /deliveries/:id/accept`, `POST /deliveries/:id/reject`, `PATCH /deliveries/:id/status` | Atomic delivery claims, pickup/out-for-delivery/delivered updates & earnings |
| **Reviews** | `GET /reviews/restaurant/:restaurantId`, `POST /reviews`, `DELETE /reviews/:id` | Restaurant ratings & automatic average recalculation |
| **Notifications** | `GET /notifications`, `PATCH /notifications/read-all`, `PATCH /notifications/:id/read` | Persistent notifications synced with Socket.IO |
| **Admin** | `GET /admin/stats`, `GET/PATCH /admin/users`, `GET/PATCH /admin/restaurants`, `GET /admin/orders`, `GET /admin/payments`, `GET /admin/deliveries` | Approvals, user suspension, commission management, platform analytics |

### Sample Request: Place Order
```json
POST /api/v1/orders
Authorization: Bearer <ACCESS_TOKEN>
{
  "addressId": "675f...",
  "deliveryInstructions": "Ring doorbell once",
  "paymentMethod": "SIMULATED",
  "idempotencyKey": "order-17340001-abc"
}
```

---

## Testing

### Automated Integration Tests (Vitest + Supertest)
```bash
cd backend
npm test
```

### Postman Collection
Import `backend/postman/QuickBite.postman_collection.json` into Postman and set `baseUrl` (`http://localhost:5000/api/v1`) and `accessToken`.

---

## Deployment Guide

### 1. MongoDB Atlas
1. Create a free M0 cluster in MongoDB Atlas and configure a database user.
2. Allow network access (or Render outbound IPs) and copy your SRV connection string.

### 2. Backend on Render
1. Create a **Web Service** pointing to the `backend/` root directory.
2. Build command: `npm install`
3. Start command: `npm start`
4. Set environment variables: `NODE_ENV=production`, `PORT=5000`, `MONGODB_URI`, `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, `CLIENT_URL=https://your-vercel-app.vercel.app`, plus Cloudinary and Razorpay keys.

### 3. Frontend on Vercel
1. Import the repository in Vercel with Root Directory set to `frontend`.
2. Framework preset: **Vite** (`npm run build`, output `dist`).
3. Add environment variable: `VITE_API_URL=https://your-render-backend.onrender.com/api/v1`.
