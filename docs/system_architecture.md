# System Architecture Specification: Bechedaw.com

**Project:** Bechedaw.com — Community Buy & Sell Marketplace for Pre-Owned Goods  
**Version:** 1.0 (Pre-Implementation Review Draft)  
**Source Inputs:** Approved `Project Discovery Document v2`, `SRS v1.1`, `Development Scope & Roadmap`, `User Flows`  
**Prepared By:** Senior Software Architect  

> [!IMPORTANT]
> - **No implementation code** is included in this document.
> - **Better Auth details** have been verified directly against official Better Auth documentation (`better-auth.com`).
> - Every major architectural decision documents **why it is recommended** and **alternatives considered**.

---

## 1. Proposed Architecture: Decoupled Modular Monolith

Bechedaw.com uses a **two-deployable decoupled architecture**:
1. **Frontend Client:** **Next.js (App Router, TypeScript, Tailwind CSS)** — handles public SSR/SEO pages, dynamic dashboards, route protection UX, and client state.
2. **Backend API:** **Express.js (TypeScript)** structured as a **Modular Monolith** — a single deployable Node.js service organized into strictly separated domain modules (`auth`, `users`, `sellers`, `categories`, `listings`, `orders`, `payments`, `reviews`, `notifications`, `analytics`, `ai`, `contact`).

### High-Level Architecture Diagram

```mermaid
flowchart TB
  subgraph ClientLayer["Client Layer (Browser / Devices)"]
    Browser["Users: Visitors, Buyers, Sellers, Admins"]
  end

  subgraph FrontendApp["Frontend (Next.js App Router + TypeScript)"]
    PublicUI["Public Pages (Home, Browse, Details, Categories, Terms, Contact)"]
    DashUI["Role Dashboards (User, Seller, Admin)"]
    AIWidget["Bechedaw Assistant Chat Drawer"]
    AuthClient["Better Auth Client (session + JWT fetch)"]
  end

  subgraph BackendAPI["Backend API (Express.js Modular Monolith + TypeScript)"]
    BetterAuthMount["Better Auth Handler (/api/auth/* & /api/auth/jwks)"]
    Middleware["Security, CORS, Rate Limit, JWT Verify & RBAC Middleware"]
    Modules["Domain Modules (Users, Sellers, Categories, Listings, Orders, Payments, Reviews, Notifications, Analytics, AI, Contact)"]
    ErrorLayer["Global Error Handler & Validation Layer"]
  end

  subgraph DataLayer["Data Layer"]
    MongoDB[("MongoDB Atlas (8 Core Collections + Better Auth Collections)")]
  end

  subgraph ExternalServices["External Services"]
    SSLCommerz["SSLCommerz Gateway & Refund API (BDT)"]
    Gemini["Google Gemini API"]
    Media["External Object Storage (Public Images + Private NID Bucket)"]
    Email["Transactional Email Provider"]
  end

  Browser --> FrontendApp
  PublicUI -->|"REST/JSON over HTTPS"| Middleware
  DashUI -->|"REST/JSON + Bearer JWT"| Middleware
  AIWidget -->|"REST/JSON (proxied)"| Middleware
  AuthClient -->|"Auth Cookies / Token Request"| BetterAuthMount
  BetterAuthMount --> MongoDB
  Middleware --> Modules
  Modules --> ErrorLayer
  Modules --> MongoDB
  Modules -->|"Init / Verify / Refund"| SSLCommerz
  SSLCommerz -->|"Server Callback / IPN"| Modules
  Modules -->|"Grounded Prompt"| Gemini
  Modules -->|"Signed Upload / Access"| Media
  Modules -->|"Contact & Alerts"| Email
```

### Architecture Decision Record (ADR-1): Modular Monolith vs. Microservices
- **Recommended:** **Decoupled Modular Monolith** (1 Next.js frontend + 1 Express.js backend with strict module boundaries).
- **Why:** Matches the assignment scope (`Modular Pattern`), minimizes deployment/CORS/networking overhead, enables MongoDB transactions across checkout/orders/payments inside one process, and keeps debugging straightforward.
- **Alternatives Considered:**
  - *Microservices:* Rejected — unnecessary operational complexity, distributed transaction headaches, and multi-service hosting risk for a community marketplace MVP.
  - *Next.js Full-Stack Only (no Express):* Rejected — the brief explicitly mandates a separate Express.js backend with JWT verification.

---

## 2. Frontend–Backend Communication

- **Protocol:** Stateless **RESTful JSON API** over **HTTPS**, versioned under `/api/v1/*` (with Better Auth mounted separately at `/api/auth/*`).
- **Cross-Origin Policy (CORS):** Express explicitly allowlists the deployed Next.js origin(s) with credentials enabled (so Better Auth cookies and `Authorization: Bearer <jwt>` headers operate reliably across origins in production without wildcard `*` credentials errors).
- **Public vs. Protected Traffic:**
  - *Public endpoints* (Home featured listings, Browse/Search/Filter/Sort/Pagination, Listing Details, Categories, AI chat): No token required (rate-limited for AI).
  - *Protected endpoints* (Checkout, Orders, Wishlist, Reviews, Profile, Seller CRUD, Admin Governance, Notifications, Analytics): Client sends **`Authorization: Bearer <JWT>`** obtained from Better Auth alongside credentials where needed.
- **Rendering Strategy (Next.js App Router):**
  - *Server Components* for public SEO-friendly pages (Home, Browse, Categories, Listing Details, About, Terms) with loading skeletons/streaming.
  - *Client Components* for interactive forms, dashboards, charts, filters, wishlist toggles, payment checkout redirects, and the *Bechedaw Assistant* drawer.
- **API Client Discipline:** A single centralized typed HTTP client wraps base URL config (from env), attaches tokens cleanly, normalizes backend error payloads into user-friendly toast messages, and handles `401` (refresh/re-login) and `403` (Unauthorized view).

### ADR-2: REST API vs. GraphQL / tRPC
- **Recommended:** **RESTful JSON API**.
- **Why:** Ideal for third-party webhooks/callbacks (SSLCommerz POST redirects/IPN), simple HTTP caching, predictable status codes (`401`, `403`, `404`, `409`, `422`), and easy testing.
- **Alternatives Considered:**
  - *GraphQL:* Rejected — over-engineering for fixed marketplace screens and complicates SSLCommerz callback endpoints.
  - *tRPC:* Rejected — couples frontend and backend build types tightly and offers no advantage for gateway callbacks or external API consumers.

---

## 3. Authentication & JWT Verification (Verified Against Official Better Auth Docs)

Per official **Better Auth documentation** (`better-auth.com`):
1. **Express Mounting:** Better Auth exposes a Node.js handler (`toNodeHandler`) mounted on Express at `/api/auth/*`. It must be mounted **before** global JSON body parsing middleware so Better Auth can read raw request streams properly.
2. **MongoDB Adapter:** Better Auth integrates with MongoDB via its official MongoDB adapter (`mongodbAdapter` passing both `db` and `MongoClient`). Because MongoDB is schema-less, no CLI schema migration is required.
3. **Custom User Fields (`additionalFields`):** Platform-specific fields (`role`, `sellerStatus`, `phone`, `address`, `businessName`, `businessDescription`, `isBanned`, `isSuspended`, `wishlist`) are declared via Better Auth's `user.additionalFields` configuration.
   - **Security Guard:** Privileged fields (`isBanned`, `isSuspended`, `sellerStatus`) must disallow direct client input (`input: false`). For `role`, server-side signup logic must permit only `user` or `seller` (never `admin`) and automatically force `sellerStatus = pending` when `seller` is chosen.
4. **JWT Plugin & Stateless Verification:**
   - Enabling Better Auth's **JWT plugin** exposes a public **JWKS (JSON Web Key Set)** endpoint at `/api/auth/jwks` and issues asymmetrically signed JWTs containing user claims.
   - On protected Express API routes, authentication middleware verifies the `Authorization: Bearer <token>` signature against the JWKS endpoint (using `jose` with remote JWKS caching and `issuer` verification — recommended for modern ESM/Node over legacy middleware).
   - **Fresh Authorization Check:** Because JWTs are stateless, the Express **RBAC middleware** additionally confirms live account state (`role`, `sellerStatus`, `isBanned`, `isSuspended`) from MongoDB on high-privilege/mutation endpoints so a newly banned user or suspended seller is blocked **immediately**, not only after token expiry.
5. **Session Persistence on Refresh:** Better Auth manages secure HTTP-only session cookies so logged-in users refreshing deep private routes in Next.js remain authenticated without flashing or redirecting to Login.

### ADR-3: `jose` JWKS Verification vs. `express-jwt` + `jwks-rsa`
- **Recommended:** **`jose`** (`createRemoteJWKSet` + `jwtVerify`).
- **Why:** Officially highlighted in Better Auth docs, zero-dependency, modern ESM/TypeScript-native, fast built-in JWKS key caching, and supports asymmetric algorithms cleanly.
- **Alternatives Considered:**
  - *`express-jwt` + `jwks-rsa`:* Viable alternative, slightly heavier legacy footprint.
  - *Database session lookup on every API call:* Simpler revocation, but misses the mandatory Challenge 3 JWT verification requirement. Combining stateless JWT verification with a targeted live-status check for sensitive mutations gives the best of both worlds.

---

## 4. Backend Modules & Responsibilities

```mermaid
flowchart LR
  Router["API Router (/api/v1)"] --> MW["JWT Auth + RBAC + Validation Middleware"]
  MW --> AuthMod["Auth / Identity"]
  MW --> UsersMod["Users & Profile"]
  MW --> SellersMod["Sellers & Applications"]
  MW --> CatMod["Categories"]
  MW --> ListMod["Listings & Search"]
  MW --> OrdMod["Orders & Escrow"]
  MW --> PayMod["Payments & Refunds"]
  MW --> RevMod["Reviews & Trust Score"]
  MW --> NotifMod["Notifications"]
  MW --> AnMod["Analytics (Aggregations)"]
  MW --> AIMod["AI Assistant Proxy"]
  MW --> ContactMod["Contact & Mail"]
  MW --> UploadMod["Media / NID Storage"]
```

Each domain module follows a clean 4-layer internal split: **Routes → Controller → Service → Data Access/Repository** (plus shared **Validation Schema**):

| Module | Core Responsibilities |
| :--- | :--- |
| **Auth / Identity** | Mounts Better Auth (`/api/auth/*`, `/api/auth/jwks`), signup guardrails, JWT verification & RBAC middleware, live ban/suspension check. |
| **Users & Profile** | Profile read/update (with escalation guards), Wishlist add/remove/list, Admin user search/ban/unban & direct promotion to Seller (with audit entry). |
| **Sellers & Applications** | Seller onboarding submission (`nidOrDocument` private upload), status page API, Admin review queue (approve/reject with reason), suspend/ban seller, reapplication logic. |
| **Categories** | Public active category list; Admin CRUD with guard blocking deletion when any listing references the category. |
| **Listings & Search** | Approved seller CRUD, dual status management (`approvalStatus` + `status`), soft delete, material-edit re-moderation, Admin curation (`isFeatured`), session-aware view counter, **Challenge 2** MongoDB search/filter/sort/pagination, 15-min checkout reservation lock. |
| **Orders & Escrow** | Order creation strictly post-verified-payment (with title/price snapshot), dual delivery confirmation (`buyer`/`seller`), `delivered` → `completed` transition, **escrow hold & release**, Admin manual override, cancellation/refund requests. |
| **Payments & Refunds** | **SSLCommerz** session init (BDT, DB-sourced amount), pending payment intent, server-side callback/IPN validation, idempotency protection, automatic **SSLCommerz Refund API** execution, transaction ledger. |
| **Reviews & Trust Score** | One review per `completed` order, buyer ownership check, seller mean rating & review count calculation, Admin review moderation/deletion, homepage testimonial feed. |
| **Notifications** | Mandatory persistent in-app notification creation, list/unread-count/mark-read APIs, optional email dispatch hook. |
| **Analytics** | **Challenge 4** backend **MongoDB aggregation pipelines** for Buyer, Seller, and Admin KPIs, GMV vs. 0% configurable commission, held vs. released escrow, 6/12-month trends, popular categories, and seller approval trends. |
| **AI Assistant** | **Challenge 1** *Bechedaw Assistant* backend proxy: parses intent, retrieves matching real approved/active listings from MongoDB, builds grounded prompt, calls Gemini API, enforces rate limits & safe error fallbacks. |
| **Contact & Mail** | Validates Contact Us form and dispatches email via transactional mail provider; reusable email adapter for optional notifications. |
| **Media / NID Storage** | Generates safe uploads/deletes for public listing/profile images (max 5 listing images, 5 MB each) and **private signed access** for sensitive 5 MB NID documents. |

---

## 5. Database Communication

- **Driver Strategy:** Share a **singleton native `MongoClient` & `Db` instance** across both **Better Auth's MongoDB adapter** and the Express domain repositories (so transactions and connection pooling are unified).
- **No Frontend DB Access:** Only backend services query MongoDB.
- **Query & Aggregation Separation:**
  - Listing search/filter/sort/pagination executes via parameterized MongoDB queries backed by targeted indexes.
  - All dashboard statistics execute via MongoDB **aggregation pipelines** (`$match`, `$group`, `$project`, `$lookup`, `$sort`).
- **Transaction Safety:** Critical multi-document mutations (payment verified → create order → decrement stock/mark `sold` → create notification) use **MongoDB transactions** (supported on MongoDB Atlas replica sets) where possible, paired with unique indexes and idempotency checks.
- **Schema Integrity:** Enforce runtime validation in TypeScript/validation schemas at the API boundary plus unique database indexes (email, transaction ID, review `orderId`, category name). *(Exact field schemas & ERD will be produced in the dedicated Database Design document.)*

### ADR-4: Native MongoDB Driver vs. Mongoose
- **Recommended:** **Native `mongodb` driver** (paired with runtime schema validation like Zod).
- **Why:** Better Auth's official MongoDB adapter uses the native `MongoClient`/`Db` directly—sharing one driver eliminates duplicate connection pools, avoids Mongoose/Better Auth type conflicts, and gives clean, direct access to aggregation pipelines.
- **Alternatives Considered:**
  - *Mongoose:* Familiar ODM with built-in model hooks, but requires maintaining a separate connection alongside Better Auth's native client and adds overhead on complex aggregations.

---

## 6. Payment Gateway Integration (SSLCommerz Primary, BDT)

### Sequence / Data Flow Diagram (Checkout → Verify → Order → Escrow → Refund)

```mermaid
sequenceDiagram
  actor Buyer
  participant FE as Next.js Client
  participant BE as Express Backend
  participant DB as MongoDB
  participant SSL as SSLCommerz API

  Buyer->>FE: Click "Buy Now" & submit shipping address
  FE->>BE: POST /checkout/initiate (listingId, shipping, JWT)
  BE->>DB: Verify approved+active+not own+not locked; lock 15 min
  BE->>DB: Read authoritative BDT price & create pending payment intent
  BE->>SSL: Initialize hosted payment session (amount, unique tran_id, callback URLs)
  SSL-->>BE: GatewayPageURL
  BE-->>FE: Redirect URL
  FE-->>Buyer: Redirect to SSLCommerz Checkout

  Buyer->>SSL: Complete / Cancel / Fail Payment
  SSL->>BE: Callback / IPN (tran_id, val_id, status)
  BE->>DB: Check idempotency (already processed?)
  BE->>SSL: Server-side Validation API (val_id)
  SSL-->>BE: Verified status + paid BDT amount
  alt Valid & Amount Matches DB
    BE->>DB: Mark payment paid; CREATE order (confirmed, paid, escrow: held); mark listing sold; notify Buyer & Seller
    BE-->>FE: Redirect to Success / Order Details
  else Failed / Cancelled / Tampered
    BE->>DB: Mark payment failed; release 15-min lock; NO order created
    BE-->>FE: Redirect to Failure / Retry page
  end

  Note over BE,SSL: Refund Flow (Admin approves request)
  BE->>SSL: Automatic Refund API (bank_tran_id, refund_amount, reason)
  SSL-->>BE: Refund confirmation & refund_ref_id
  BE->>DB: Update payment & order to refunded; notify Buyer & Seller
```

### ADR-5: SSLCommerz (Primary) vs. Stripe
- **Recommended:** **SSLCommerz** as primary gateway (**BDT**).
- **Why:** Explicitly confirmed by client; natively supports local Bangladeshi payment rails (cards, MFS such as bKash/Nagad, net banking) and BDT currency, plus server-side validation and Refund API.
- **Alternative Considered:** *Stripe* — better for international USD/EUR cards, kept cleanly behind a payment-adapter interface so it can be added later without refactoring Order/Escrow logic.

---

## 7. AI Integration (*Bechedaw Assistant* — Google Gemini API)

### Retrieval-Grounded Pipeline (Zero Hallucinations)
1. User sends natural-language query to `POST /api/v1/ai/assistant` (rate-limited, max prompt length enforced).
2. Backend extracts structured search intent (keywords, category hint, budget in BDT, condition, location) — lightweight extraction before generation.
3. Backend queries MongoDB for **only real, publicly safe** listings (`approvalStatus = approved`, `status = active`, `isDeleted = false`, seller not suspended/banned).
4. Backend constructs a strict system prompt containing:
   - Platform FAQ context (how buying, selling, verification, SSLCommerz, escrow, dual delivery, and reviews work).
   - The matched real listing subset (ID, title, price BDT, condition, location, category — **never** private emails, NIDs, or orders).
   - Explicit anti-hallucination rules: *recommend only provided listings; if empty, state clearly that none match.*
5. Backend invokes **Google Gemini API** using server-only API key; sanitizes and returns assistant text + structured listing cards for clickable navigation.
6. Any timeout/quota/API error returns a graceful fallback advising manual Search & Filters.

### ADR-6: Backend Retrieval-Grounded Gemini Proxy vs. Direct Client AI / Vector DB
- **Recommended:** **Backend Retrieval-Grounded Gemini API Proxy** (MongoDB-filtered context).
- **Why:** Satisfies strict key-security rules, eliminates hallucinations without extra paid vector-database infrastructure, and fits the assignment scope cleanly.
- **Alternatives Considered:**
  - *Direct browser call to Gemini:* Rejected — leaks API key and cannot securely query live DB.
  - *Full Vector Database / Embeddings (Pinecone/Atlas Vector):* Great future upgrade for huge catalogs, unnecessary overhead for MVP catalog sizes.

---

## 8. External Dependencies

| Dependency | Purpose | Security Boundary | Fallback / Risk Control |
| :--- | :--- | :--- | :--- |
| **MongoDB Atlas** | Primary database & replica-set transactions | URI in server env; IP/network controls | Connection pooling, retry handling, unique indexes |
| **SSLCommerz** | BDT payment checkout, server validation, auto refunds | Store ID & Password in server env only | Server-side verification, idempotency, lock expiry |
| **Google Gemini API** | *Bechedaw Assistant* natural-language responses | API key in server env only | Rate limiting, timeout, graceful manual-search fallback |
| **Object Storage (e.g., Cloudinary / S3)** | Listing/profile images (public) & NID docs (private) | API secret in server env; **private folder/signed URLs for NID** | File-type/size validation (5 MB max), clean rollback on failure |
| **Transactional Email (e.g., Resend / SMTP / Nodemailer)** | Mandatory Contact Us emails + optional order/approval alerts | Credentials in server env only | Non-blocking dispatch; user sees clear failure if Contact send fails |
| **Hosting (Frontend + Backend)** | Live production deployment (e.g., Vercel for Next.js + Render/Railway/Fly for Express) | Platform env vars; HTTPS enforced | Early staging deploys after M1 & M5 to catch CORS/cookie issues |

---

## 9. Error Handling & Data Flow Summary

- **Uniform Error Envelope:** Every API error returns a predictable JSON structure (status code, safe error code/message, optional field-level validation array) with **zero internal stack traces or secrets** leaked in production.
- **Error Classes Mapped to HTTP Codes:**
  - `400` Validation / illegal state transition / own-item purchase
  - `401` Missing, expired, or invalid JWT
  - `403` Role mismatch, pending/rejected seller, IDOR attempt, banned account
  - `404` Resource or route not found
  - `409` Conflict (duplicate email, duplicate review, category has listings, listing reserved by another buyer)
  - `429` Rate limit exceeded (AI / Auth)
  - `500 / 502` Unexpected server error or upstream gateway (SSLCommerz / Gemini / Email) outage
- **Frontend Resilience:** Next.js route-level `error.tsx` & `not-found.tsx`, skeleton loaders during fetch, confirmation dialogs before destructive actions, and toast feedback on mutations.

---

## 10. Recommended Project Structure

*(Folder layout only — no code.)*

### Frontend (`bechedaw-client/`)
- `src/app/` — Next.js App Router pages:
  - `(public)/` — Home, Browse Listings, Listing Details, Categories, About, Contact, Terms
  - `(auth)/` — Login, Register
  - `checkout/[listingId]/` — Protected checkout flow & payment status pages (success / fail / cancel)
  - `dashboard/user/` — Overview, Orders, Order Details, Wishlist, Reviews, Become a Seller, Profile
  - `dashboard/seller/` — Status (pending/rejected), Overview, Listings, Create/Edit Listing, Sales, Purchases, Profile
  - `dashboard/admin/` — Overview, Users, Sellers, Listings, Categories, Orders, Transactions, Reviews
  - `unauthorized/` & `not-found` / `error` boundaries
- `src/components/` — Reusable UI primitives, layout (Navbar/Footer/Dashboard shell), listing cards, charts, AI assistant drawer, modals/confirmations
- `src/lib/` — Better Auth client, centralized typed API client, shared constants/formatters (BDT currency, location lists)
- `src/types/` — Shared frontend TypeScript interfaces
- `src/hooks/` — Auth/role guards, notifications, debounce/filter hooks

### Backend (`bechedaw-server/`)
- `src/config/` — Environment validation, singleton MongoDB connection, Cloudinary/storage, SSLCommerz, Gemini, email client
- `src/auth/` — Better Auth instance (MongoDB adapter, `additionalFields`, JWT plugin)
- `src/middleware/` — CORS, rate limiter, Better Auth JWT verification (`jose`), RBAC/account-status guards, validation wrapper, global error handler
- `src/modules/` — Domain modules (`users`, `sellers`, `categories`, `listings`, `orders`, `payments`, `reviews`, `notifications`, `analytics`, `ai`, `contact`, `uploads`), each split into routes, controller, service, repository, and validation schema
- `src/utils/` — Error classes, response helpers, logger, idempotency/lock helpers
- `src/app.ts` & `src/server.ts` — App wiring (Better Auth mounted before JSON parser) and graceful server startup

---

## 11. Architectural Risks & Mitigations

| Risk | Severity | Mitigation |
| :--- | :---: | :--- |
| **Cross-Origin Cookie / JWT Issues in Production** | High | Deploy frontend & backend staging early (M1); configure exact HTTPS origins, cookie `SameSite`/secure attributes, and verify hard refreshes on all 3 roles. |
| **Better Auth Middleware Ordering Bug** | High | Mount `/api/auth/*` strictly **before** Express JSON body parsers per official Better Auth Node documentation. |
| **Stateless JWT Staleness on Ban/Suspension** | High | Pair JWKS signature verification with a live DB check of `isBanned`, `isSuspended`, `role`, and `sellerStatus` on mutation and privileged endpoints. |
| **Payment Race Conditions & Partial Failures** | High | 15-min checkout reservation lock + unique `transactionId` index + MongoDB transaction on finalization + Admin reconciliation view for gateway errors. |
| **Sensitive NID Document Exposure** | High | Store strictly in private non-public storage; serve only through authenticated Admin/owner signed-URL proxy endpoint. |
| **AI Hallucination or Quota Exhaustion** | Medium | Query live MongoDB first for grounding context; enforce prompt limits, backend rate limiting, and graceful fallback UI. |
| **Free-Tier Hosting Cold Starts / 504 Timeouts** | Medium | Keep aggregation/search queries indexed and lean; set reasonable timeouts on SSLCommerz/Gemini calls; verify deployed health before submission. |

---

## Next Step

Please review and approve this **System Architecture Specification**. Once approved, I will proceed to the **Database Schema Design & ERD** (all 8 MongoDB collections + BetterAuth collections, exact fields, validation constraints, indexes, and Mermaid ER diagram).
