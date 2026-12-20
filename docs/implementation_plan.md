# Engineering Implementation Plan: Bechedaw.com

**Project:** Bechedaw.com — Community Buy & Sell Marketplace for Pre-Owned Goods  
**Workspace Root:** `f:\assignment\bechedaw`  
**Version:** 1.0 (Pre-Scaffold Review Draft)  
**Source Inputs:** All 8 approved documents (`Discovery v2`, `SRS v1.1`, `Roadmap`, `User Flows`, `Architecture`, `Database Design`, `API Spec`, `Security Analysis`)  
**Prepared By:** Senior Engineering Lead  

> [!IMPORTANT]
> - **No features have been implemented and no setup commands have been executed.**
> - Approve this plan to authorize **Milestone M0** project scaffolding inside `f:\assignment\bechedaw`.
> - Git targets (from brief): **≥20 meaningful client commits** and **≥12 meaningful server commits**.

---

## 1. Proposed Project Setup Commands (Not Yet Executed)

When approved, run from `f:\assignment\bechedaw` (Windows PowerShell):

1. **Create workspace folders:** `bechedaw-server/` and `bechedaw-client/` (two independent Git repos to satisfy the separate client/server commit & GitHub submission requirements).
2. **Backend (`bechedaw-server/`):**
   - `npm init -y`
   - `npm install express mongodb better-auth @better-auth/mongo-adapter jose zod cors helmet express-rate-limit dotenv multer cloudinary sslcommerz-lts @google/genai resend`
   - `npm install -D typescript tsx @types/node @types/express @types/cors @types/multer vitest supertest @types/supertest`
   - `npx tsc --init`
3. **Frontend (`bechedaw-client/`):**
   - `npx create-next-app@latest bechedaw-client --typescript --tailwind --eslint --app --src-dir --import-alias "@/*"`
   - `npm install better-auth framer-motion lucide-react zod react-hook-form @hookform/resolvers recharts sonner clsx tailwind-merge`
   - *(Optional P2: `@react-pdf/renderer` or `jspdf` for PDF receipts later.)*

---

## 2. Modular Folder Structure

### Backend (`bechedaw-server/`)
```text
bechedaw-server/
├── src/
│   ├── config/               # env.ts (Zod-validated), db.ts (singleton MongoClient), storage.ts, sslcommerz.ts, gemini.ts, mail.ts
│   ├── auth/                 # betterAuth.ts (MongoDB adapter, additionalFields, JWT plugin, rateLimit, trustedOrigins)
│   ├── middleware/           # cors.ts, rateLimiter.ts, verifyJwt.ts (jose JWKS), rbac.ts, validate.ts, errorHandler.ts
│   ├── modules/
│   │   ├── users/            # routes, controller, service, repository, validation
│   │   ├── sellers/          # sellerApplications, NID signed-URL access, admin review, suspend
│   │   ├── categories/       # public list + admin CRUD with delete guard
│   │   ├── listings/         # search/filter/sort/pagination, dual status, soft delete, lock, views
│   │   ├── orders/           # post-payment creation, ship, dual confirm, escrow, refund req, override
│   │   ├── payments/         # checkout init, SSLCommerz callbacks/IPN, validation API, auto refund
│   │   ├── reviews/          # create once on completed, testimonials, trust score recalc, admin delete
│   │   ├── notifications/    # mandatory persistent in-app alerts, unread count, mark read
│   │   ├── analytics/        # MongoDB aggregation pipelines (buyer, seller, admin)
│   │   ├── ai/               # Bechedaw Assistant retrieval-grounded Gemini proxy
│   │   ├── contact/          # Contact Us email dispatch
│   │   └── uploads/          # magic-byte validated public image + private NID upload
│   ├── shared/               # types/, constants/ (BDT, enums, cities), schemas/ (Zod)
│   ├── utils/                # ApiError.ts, asyncHandler.ts, response.ts, logger.ts
│   ├── scripts/              # seed.ts (demo admin, seller, buyer, categories, listings)
│   ├── app.ts                # Express wiring (Better Auth mounted BEFORE express.json())
│   └── server.ts             # Startup, DB connect, index creation, graceful shutdown
├── tests/                    # Integration & security tests (RBAC, IDOR, payments, validation)
├── .env.example
├── package.json
└── tsconfig.json
```

### Frontend (`bechedaw-client/`)
```text
bechedaw-client/
├── src/
│   ├── app/
│   │   ├── (public)/         # /, /listings, /listings/[id], /categories, /categories/[slug], /about, /contact, /terms
│   │   ├── (auth)/           # /login, /register
│   │   ├── checkout/         # /checkout/[listingId], /checkout/success, /checkout/fail, /checkout/cancel
│   │   ├── dashboard/
│   │   │   ├── user/         # overview, /orders, /orders/[id], /wishlist, /reviews, /become-seller, /profile
│   │   │   ├── seller/       # /status, overview, /listings, /listings/create, /listings/[id]/edit, /sales, /purchases, /profile
│   │   │   └── admin/        # overview, /users, /sellers, /listings, /categories, /orders, /transactions, /reviews
│   │   ├── unauthorized/
│   │   ├── layout.tsx        # Root layout, font, providers, toaster, AI assistant drawer
│   │   ├── not-found.tsx
│   │   └── error.tsx
│   ├── components/
│   │   ├── ui/               # Button, Card, Badge, Input, Modal/ConfirmDialog, Skeleton, Pagination, EmptyState
│   │   ├── layout/           # Navbar, Footer (X logo), DashboardSidebar, DashboardHeader, NotificationBell
│   │   ├── listings/         # ListingCard (equal-height), FilterSidebar, ImageUploader, SearchBar
│   │   ├── orders/           # OrderTimeline, DeliveryConfirmActions, RefundRequestModal
│   │   ├── ai/               # BechedawAssistantDrawer, AssistantMessageCard
│   │   └── charts/           # Responsive Recharts wrappers (bar, line, pie/donut)
│   ├── lib/                  # authClient.ts (Better Auth), apiClient.ts (typed fetch + JWT), formatters.ts (BDT), constants.ts
│   ├── hooks/                # useAuth.ts, useNotifications.ts, useWishlist.ts, useDebounce.ts
│   ├── schemas/              # Zod form schemas aligned 1:1 with backend rules
│   └── types/                # Shared TypeScript interfaces matching API response envelopes
├── .env.example
├── next.config.ts
├── package.json
└── tsconfig.json
```

---

## 3. Shared Types & Validation Schemas

Both apps stay strictly aligned on identical contract definitions (copied/mirrored cleanly between `bechedaw-server/src/shared/` and `bechedaw-client/src/{types,schemas}/` since the two repos deploy independently):

- **Enums & Constants:**
  - `Role`: `admin | user | seller`
  - `SellerStatus`: `pending | approved | rejected`
  - `ListingApprovalStatus`: `pending | approved | rejected`
  - `ListingStatus`: `active | pending | sold`
  - `ListingCondition`: `new | like-new | used | refurbished`
  - `OrderStatus`: `confirmed | shipped | delivered | completed | cancelled | refunded`
  - `PaymentStatus`: `pending | paid | failed | cancelled | refunded`
  - `EscrowStatus`: `held | released | refunded`
  - `CURRENCY = "BDT"`, `DEFAULT_COMMISSION_RATE = 0`, `BD_CITIES` list, `MAX_LISTING_IMAGES = 5`, `MAX_FILE_BYTES = 5 * 1024 * 1024`
- **API Envelopes:** `ApiSuccess<T>`, `ApiPaginated<T>`, `ApiErrorResponse`, `PaginationMeta`
- **Zod Schemas (shared rules):** `registerSchema`, `loginSchema`, `profileUpdateSchema`, `sellerApplicationSchema`, `categorySchema`, `listingCreateSchema`, `listingEditSchema`, `listingQuerySchema`, `checkoutInitiateSchema`, `refundRequestSchema`, `reviewCreateSchema`, `contactSchema`, `aiPromptSchema`

---

## 4. Environment Variable Requirements (`.env.example` Keys Only)

### Backend (`bechedaw-server/.env.example`)
| Variable | Purpose |
| :--- | :--- |
| `NODE_ENV`, `PORT` | Runtime mode (`development`/`production`) & server port |
| `FRONTEND_URL` | Exact HTTPS Next.js origin for CORS, `trustedOrigins`, and payment redirects |
| `BACKEND_URL` | Exact Express base URL (Better Auth `baseURL` & JWT `issuer` + SSLCommerz callbacks) |
| `MONGODB_URI`, `MONGODB_DB_NAME` | MongoDB Atlas connection string & database name |
| `BETTER_AUTH_SECRET` | Cryptographic signing secret for Better Auth sessions |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | *(Optional P2)* Google OAuth credentials |
| `SSLCOMMERZ_STORE_ID`, `SSLCOMMERZ_STORE_PASSWORD`, `SSLCOMMERZ_IS_LIVE` | SSLCommerz sandbox/live credentials |
| `GEMINI_API_KEY`, `GEMINI_MODEL` | Google Gemini API key (backend-only) & model name |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | Public image & private NID storage credentials |
| `RESEND_API_KEY`, `SUPPORT_EMAIL`, `EMAIL_FROM` | Transactional email provider for Contact Us (& optional alerts) |
| `PLATFORM_COMMISSION_RATE` | Configurable MVP fee (`0` default) |

### Frontend (`bechedaw-client/.env.example`)
| Variable | Purpose |
| :--- | :--- |
| `NEXT_PUBLIC_API_URL` | Public Express API base URL (e.g., `https://api.bechedaw.com`) |
| `NEXT_PUBLIC_APP_URL` | Public Next.js URL for canonical links |

*(Zero secrets ever use `NEXT_PUBLIC_*`.)*

---

## 5. Module Dependency Diagram & Build Order

```mermaid
flowchart LR
  Core["Config, DB, Indexes, Errors"] --> Auth["Auth (Better Auth + JWT/JWKS)"]
  Auth --> Users["Users & Profile / Wishlist"]
  Auth --> Uploads["Uploads (Public + Private NID)"]
  Auth --> Notif["Notifications"]
  Users --> Sellers["Seller Applications & Review"]
  Uploads --> Sellers
  Auth --> Cat["Categories"]
  Cat --> Listings["Listings & Challenge 2 Search"]
  Sellers --> Listings
  Uploads --> Listings
  Listings --> Pay["Payments (SSLCommerz + Lock)"]
  Pay --> Orders["Orders (Dual Delivery + Escrow + Refunds)"]
  Notif --> Orders
  Orders --> Reviews["Reviews & Trust Score"]
  Listings --> AI["Challenge 1: AI Assistant"]
  Orders --> Analytics["Challenge 4: Analytics"]
  Listings --> Analytics
  Sellers --> Analytics
  Auth --> Contact["Contact Email"]
```

**Execution Order:** `M0` (Setup) → `M1` (Auth/RBAC/Shell) → `M2` (Categories/Uploads/Sellers) → `M3` (Listings/Moderation) → `M4` (Search/Home/Wishlist) → `M5` (SSLCommerz Payments/Lock) → `M6` (Orders/Escrow/Refunds/Reviews) → `M7` (Notifications/Admin Gov) → `M8` (AI/Analytics) → `M9` (Polish/QA/Deploy).

---

## 6. Independently Testable Task Breakdown

### A. Backend Tasks (`bechedaw-server`)

| Task ID | Module | Objective | Deps | Files Expected | Acceptance Criteria | Testing Requirements |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **BE-001** | Core / M0 | Scaffold Express TS project, Zod env validation, singleton MongoDB connection, error handler, `/health` route. | None | `package.json`, `tsconfig.json`, `src/config/{env,db}.ts`, `src/utils/*`, `src/app.ts`, `src/server.ts`, `.env.example` | Server boots cleanly, fails fast on missing env vars, connects to MongoDB, returns `200` on `/health`. | Smoke test `/health` & startup with missing env var. |
| **BE-002** | DB / M0 | Create startup index initializer for all 8 collections (unique + partial unique + compound + text indexes). | BE-001 | `src/config/indexes.ts`, `src/server.ts` | All unique & query indexes from `database_design.md` created idempotently on boot. | Verify index list in MongoDB & duplicate-key rejection. |
| **BE-003** | Auth / M1 | Configure Better Auth (MongoDB adapter, `additionalFields`, `input: false`, JWT plugin, `trustedOrigins`, CSRF, `rateLimit`), mount before `express.json()`. | BE-001 | `src/auth/betterAuth.ts`, `src/middleware/cors.ts`, `src/app.ts` | `/api/auth/sign-up/email`, `sign-in`, `get-session`, `token`, `jwks` work; `role="admin"` & privileged fields rejected on signup. | Integration test signup (`user`/`seller`), login, logout, JWKS, rate limit. |
| **BE-004** | Middleware / M1 | Build `verifyJwt` (`jose` remote JWKS + `issuer`), `requireRole`, `requireApprovedSeller`, live ban/suspension check, and `validate` (Zod). | BE-003 | `src/middleware/{verifyJwt,rbac,validate,rateLimiter}.ts` | Expired/tampered JWT → `401`; wrong role, pending/rejected/suspended/banned → `403`. | Unit + supertest matrix across missing/bad/expired JWT & roles. |
| **BE-005** | Users / M1–M7 | Build `/users/me` read/update (anti-mass-assignment), wishlist endpoints, and Admin user list/search/ban/promote APIs. | BE-004 | `src/modules/users/*` | Profile update blocks role/ban escalation; wishlist idempotent; Admin promote creates auto-approved audit entry (**TX**). | Test escalation payload stripped, wishlist add/remove, ban blocks immediately. |
| **BE-006** | Uploads / M2 | Implement public image upload & private NID upload (magic-byte check, JPEG/PNG/WebP vs PDF, **5 MB max**, random keys). | BE-004 | `src/config/storage.ts`, `src/modules/uploads/*` | Rejects `.svg`/`.html`/spoofed files & >5 MB; NID stored privately (never public URL). | Test valid file, oversized file (`413`), renamed HTML-as-JPG (`400`). |
| **BE-007** | Notifications / M2 | Build persistent notification service + list, unread count, mark-read, mark-all-read endpoints. | BE-004 | `src/modules/notifications/*` | Users only see/read own notifications; unread count accurate. | Test cross-user read (`403`/`404`) & mark-read idempotency. |
| **BE-008** | Categories / M2 | Build public category endpoints + Admin CRUD with deletion guard when any listing references `categoryId`. | BE-004 | `src/modules/categories/*` | Duplicate name/slug returns `409`; deleting in-use category returns `409`. | Supertest full CRUD + delete-in-use conflict test. |
| **BE-009** | Sellers / M2 | Build seller application submit (partial unique pending guard), `/me`, Admin queue, private NID signed URL, approve/reject (**TX** + notify), suspend, seller overview. | BE-006, BE-007 | `src/modules/sellers/*` | Duplicate pending app → `409`; NID accessible only to owner/Admin; reject keeps buyer access & allows reapply. | Test duplicate submit, private doc access by other Buyer (`403`), approve/reject TX. |
| **BE-010** | Listings / M3 | Build approved-seller CRUD, dual status (`approvalStatus` + `status`), soft delete, material-edit reset to `pending`, Admin moderate & `isFeatured` toggle. | BE-006, BE-008, BE-009 | `src/modules/listings/{controller,service,repository,routes,validation}.ts` | Pending/suspended seller blocked; only `approved`+`active`+non-deleted visible publicly; editing resets approval; delete preserves orders. | Test ownership IDOR, dual-status visibility matrix, soft delete. |
| **BE-011** | Search / M4 | Implement **Challenge 2** `GET /api/v1/listings` (keyword `$text`, category, min/max price, condition, city, sort, pagination) + session view counter + featured endpoint. | BE-010 | `src/modules/listings/*` | All filtering/sorting/pagination runs in MongoDB; invalid params/NoSQL `$` operators rejected; owner view excluded. | Test compound filters, `?city[$ne]=null`, `minPrice > maxPrice`, page 1/2. |
| **BE-012** | Payments / M5 | Implement `checkout/initiate` (atomic 15-min lock, DB BDT price, pending payment intent) + SSLCommerz `success`, `fail`, `cancel`, `ipn` with server-side Validation API & **TX** order creation. | BE-010, BE-007 | `src/config/sslcommerz.ts`, `src/modules/payments/*` | Tampered amount rejected; concurrent qty-1 lock → 1 `201` + 1 `409`; duplicate callback creates 1 order (`confirmed`/`paid`, escrow `held`). | Concurrency test, spoofed callback test, amount mismatch test, replay test. |
| **BE-013** | Orders / M6 | Build `my-purchases`, `my-sales`, `:id` (IDOR-safe), `ship`, `seller-deliver`, `buyer-deliver` (dual confirm → `completed` + escrow release), refund request, Admin list & manual override. | BE-012 | `src/modules/orders/*` | Either confirmation alone sets `delivered` (escrow held); both set `completed` + `released`; Admin override audited. | Test both confirmation sequences, cross-user IDOR (`403`), double confirm idempotency. |
| **BE-014** | Refunds / M6 | Wire Admin `refund-decision` calling **SSLCommerz Refund API automatically** before updating `payments`/`orders` to `refunded` (**TX** + **IDEM**). | BE-012, BE-013 | `src/modules/orders/*`, `src/modules/payments/*` | Gateway failure leaves order non-refunded (`502`); gateway success marks both `refunded` & notifies both parties. | Mock/sandbox success & failure responses + duplicate refund blocked. |
| **BE-015** | Reviews / M6 | Build create review (only `completed`, unique `orderId`, recalc seller rating), `my-reviews`, seller reviews, testimonials, Admin list/delete. | BE-013 | `src/modules/reviews/*` | Premature review blocked; duplicate review returns `409`; Admin delete recalculates mean rating accurately. | Test non-completed order, duplicate submit, Admin delete recalc. |
| **BE-016** | Contact / M7 | Build rate-limited `POST /api/v1/contact` dispatching inquiry **via email** (`FR-005`). | BE-004 | `src/config/mail.ts`, `src/modules/contact/*` | Sends email cleanly; invalid email returns `400`; excess bursts return `429`. | Test valid send, malformed email, rate-limit trigger. |
| **BE-017** | AI / M8 | Build **Challenge 1** `POST /api/v1/ai/assistant` retrieval-grounded Gemini proxy (public listing fields only, anti-injection delimiters, rate limit, safe fallback). | BE-011 | `src/config/gemini.ts`, `src/modules/ai/*` | Zero API keys/private data leaked; recommends only real DB listings; graceful `502` fallback when Gemini fails. | Prompt-injection test, non-existent item test, timeout fallback test. |
| **BE-018** | Analytics / M8 | Build **Challenge 4** MongoDB aggregation endpoints for Buyer, Seller (held vs released escrow), and Admin (GMV vs 0% commission, 6/12-mo trends, popular categories, seller approval trends). | BE-013, BE-015 | `src/modules/analytics/*` | All stats computed in MongoDB (`$match`, `$group`, `$lookup`, `$project`, `$sort`); excludes cancelled/refunded from GMV. | Verify pipeline output math against known seeded fixtures. |
| **BE-019** | Seed / M8 | Create idempotent `src/scripts/seed.ts` populating demo Admin, Approved/Pending Sellers, Buyer, Categories, ≥24 Listings (≥2 pages), Orders, Reviews. | BE-015 | `src/scripts/seed.ts` | Running seed populates realistic BDT/Dhaka dataset without crashing on reruns. | Run seed script and verify counts across dashboards & search. |

---

### B. Frontend Tasks (`bechedaw-client`)

| Task ID | Module | Objective | Deps | Files Expected | Acceptance Criteria | Testing Requirements |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **FE-001** | Core / M0 | Scaffold Next.js App Router TS + Tailwind, design tokens, reusable UI primitives (Button, Card, Badge, Input, Skeleton, Modal/ConfirmDialog, Pagination, EmptyState). | None | `src/app/layout.tsx`, `src/app/globals.css`, `src/components/ui/*`, `.env.example` | Clean build; unique consistent visual identity; equal-height card primitives ready. | `npm run build` passes; visual check of primitives. |
| **FE-002** | Lib / M1 | Set up `authClient.ts` (Better Auth), `apiClient.ts` (typed fetch + JWT + error toast normalization), `types/`, `schemas/`, `formatters.ts` (BDT). | FE-001, BE-003 | `src/lib/*`, `src/types/*`, `src/schemas/*` | Typed calls attach Bearer JWT cleanly and handle `401`/`403` globally. | Verify token attachment & BDT currency formatting. |
| **FE-003** | Layout / M1 | Build responsive Navbar (search, avatar dropdown, mobile menu), Footer (new X logo, UI-only newsletter), Dashboard shell, `not-found.tsx`, `error.tsx`, `/unauthorized`. | FE-002 | `src/components/layout/*`, `src/app/{not-found,error}.tsx`, `src/app/unauthorized/page.tsx` | Mobile/tablet/desktop nav works smoothly; links match role; X logo used. | Resize 375/768/1440px; test unauthenticated & all 3 roles. |
| **FE-004** | Auth / M1 | Build `/login`, `/register` (Buy/Sell selection), role redirect guards, and refresh-safe private layout wrappers. | FE-003, BE-003 | `src/app/(auth)/*`, `src/hooks/useAuth.ts` | Register Buy → active Buyer; Sell → pending Status page; refresh keeps session intact. | Hard-refresh nested dashboard routes for all 3 roles. |
| **FE-005** | Static / M1 | Build `/about`, `/terms`, and `/contact` (connected to email API). | FE-003, BE-016 | `src/app/(public)/{about,terms,contact}/*` | Contact form validates & submits with toast feedback. | Test valid & invalid contact submission. |
| **FE-006** | Onboarding / M2 | Build `/dashboard/seller/status` (pending/rejected + NID upload + reapply) and `/dashboard/user/become-seller`. | FE-004, BE-006, BE-009 | `src/app/dashboard/seller/status/*`, `src/app/dashboard/user/become-seller/*` | 5 MB JPEG/PNG/PDF upload validated; shows live status/rejection reason; approved redirects to Seller Dash. | Test upload validation & status transitions. |
| **FE-007** | Categories / M2 | Build `/categories`, `/categories/[slug]`, and Admin `/dashboard/admin/categories` CRUD with confirmation dialog. | FE-003, BE-008 | `src/app/(public)/categories/*`, `src/app/dashboard/admin/categories/*` | Admin CRUD works; delete-in-use shows friendly conflict toast. | Test CRUD + blocked delete flow. |
| **FE-008** | Listings (Seller) / M3 | Build Seller `/listings`, `/listings/create`, `/listings/[id]/edit`, ImageUploader (1–5, 5 MB), dual-status badges/toggle, soft-delete confirmation. | FE-006, FE-007, BE-010 | `src/app/dashboard/seller/listings/*`, `src/components/listings/ImageUploader.tsx` | Seller sees `approvalStatus` & `status` separately; edits warn about re-approval; delete prompts confirm dialog. | Test create, edit, status toggle, soft delete. |
| **FE-009** | Home & Discovery / M4 | Build Home Page (Hero, dynamic Featured Listings, How It Works, Popular Categories, Why Choose Us, dynamic Testimonials, CTA, Framer Motion) + Browse `/listings` (search/filter/sort/pagination) + `/listings/[id]` (trust score, view trigger, wishlist). | FE-007, BE-011 | `src/app/(public)/{page,listings}/*`, `src/components/listings/*` | All search/filter/sort/page actions hit backend; skeletons & empty states render cleanly. | Verify network calls on filter/sort/page 2; check responsive cards. |
| **FE-010** | Buyer Core / M4–M6 | Build Buyer Dashboard `/dashboard/user` (overview), `/wishlist` (Section D), `/reviews`, `/profile`. | FE-004, BE-005, BE-015, BE-018 | `src/app/dashboard/user/*` | Overview KPIs load from backend aggregation; wishlist syncs live; profile updates safely. | Check reload persistence across all buyer pages. |
| **FE-011** | Checkout / M5 | Build `/checkout/[listingId]` + `/checkout/{success,fail,cancel}` status pages integrated with SSLCommerz redirect. | FE-009, BE-012 | `src/app/checkout/*` | Shows authoritative DB BDT price; redirects to SSLCommerz; handles reserved/sold/failed states gracefully. | Full sandbox checkout success, fail, and cancel flows. |
| **FE-012** | Orders & Escrow / M6 | Build Buyer `/orders` + `/orders/[id]`, Seller `/sales` + `/purchases`, OrderTimeline, *"Received / Delivered"*, *"Shipped and Delivered"*, escrow badge, Refund Request modal, Review form. | FE-011, BE-013, BE-014, BE-015 | `src/components/orders/*`, `src/app/dashboard/{user/orders,seller/sales,seller/purchases}/*` | Dual confirmation updates UI accurately; review button unlocks only on `completed`. | Walk through full order → ship → dual deliver → complete → review. |
| **FE-013** | Notifications / M7 | Build Header `NotificationBell` dropdown + mark-read/mark-all-read synced with persistent backend notifications. | FE-003, BE-007 | `src/components/layout/NotificationBell.tsx`, `src/hooks/useNotifications.ts` | Unread badge updates & persists across refreshes; deep links open relevant orders/listings. | Trigger approval/order events & verify bell feed. |
| **FE-014** | Admin Panel / M7–M8 | Build `/dashboard/admin` overview charts (6/12-mo toggle), `/users`, `/sellers` (private NID preview + suspend/ban), `/listings` (moderate/feature), `/orders` (refund API approval + manual override), `/transactions`, `/reviews`. | FE-003, BE-005, BE-009, BE-010, BE-014, BE-015, BE-018 | `src/app/dashboard/admin/*`, `src/components/charts/*` | All KPIs/charts reflect backend aggregations; GMV clearly separated from commission; confirm dialogs on destructive actions. | Test every Admin action & verify responsive tables/charts. |
| **FE-015** | AI Drawer / M8 | Build floating **Bechedaw Assistant** chat drawer with loading state, safe error fallback, and clickable grounded listing cards. | FE-009, BE-017 | `src/components/ai/*` | Natural-language queries return real clickable cards; errors fail gracefully; zero API keys in browser bundle. | Test valid query, unavailable item, and error fallback. |

---

### C. QA, Security & Launch Tasks (`M9`)

| Task ID | Module | Objective | Deps | Acceptance Criteria | Testing Requirements |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **QA-001** | Security | Execute the 10-point Pre-Launch Security Checklist from `security_analysis.md`. | BE-018, FE-015 | Zero IDOR, RBAC bypass, mass assignment, payment tampering, prompt injection, or secret leaks. | Documented API & bundle scan pass. |
| **QA-002** | Optional (P2) | *(If time permits)* Add PDF Receipt download, automated Email Alerts, Google Login, or Wishlist price-drop alerts. | QA-001 | Cleanly working without regressing mandatory flows. | Manual smoke test of selected P2 feature(s). |
| **QA-003** | Deploy | Deploy Backend & Frontend with HTTPS, exact CORS/`trustedOrigins`, env vars, and live SSLCommerz sandbox callbacks. | QA-001 | Zero CORS/404/504 errors; deep route refresh & sandbox payment pass in production URL. | Full end-to-end production smoke test for all 3 roles. |
| **QA-004** | Docs / Git | Finalize README (project name, purpose, live URL, features, test creds for all 3 roles, npm packages) & verify ≥20 client / ≥12 server commits. | QA-003 | Submission checklist (`CON-008`, Page 16) 100% satisfied. | Verify commit counts & fresh-browser login with README creds. |

---

## Next Step

Please review this **Engineering Implementation Plan** (including the proposed setup commands in **Section 1** and modular structures in **Section 2**).

Once you approve, I will begin **Milestone M0** — creating `bechedaw-server/` and `bechedaw-client/`, installing dependencies, and setting up the initial folder scaffolding in `f:\assignment\bechedaw`.
