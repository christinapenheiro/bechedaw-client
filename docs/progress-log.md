# Bechedaw.com — Progress Log

> Working log of completed work, verification results, decisions, environment notes, and known limitations.
> Most recent entries at the top. Documentation files are the source of truth for locked requirements; if code and docs disagree, the discrepancy is recorded below rather than silently resolved.

---

## 2026-12-31 — M9 Documentation: Client & Server READMEs with Verified Test Credentials

**Status:** Added complete `README.md` files to both `bechedaw-client` and `bechedaw-server` with project name, purpose, live URLs, key features, test credentials for all three roles, and the npm packages used (runtime and development). Verified live health endpoints (`200`) for the deployed client and server, and created/verified three dedicated demo accounts against the deployed API (`buyer.test@bechedaw.com`, `seller.test@bechedaw.com`, `admin.test@bechedaw.com`); sign-in returned `200` with the expected roles and protected API access returned `200` for each role (`GET /api/v1/users/me`, `GET /api/v1/seller/listings`, `GET /api/v1/admin/users`). The seller account was set to approved and the admin account to `role: "admin"` in the live database; all three accounts are for assignment/demo evaluation only.

**Changes:**
- `bechedaw-client/README.md`: replaced the default Next.js boilerplate with the Bechedaw client README.
- `bechedaw-server/README.md`: added the Bechedaw server README.

**Documentation note:** No application code or optional P2 features were added; the deliverable was documentation/credentials only as requested.

**Status:** Fixed and verified in `bechedaw-server` with `npx tsc --ignoreConfig --noEmit --strict --target ES2022 --module NodeNext --moduleResolution NodeNext --esModuleInterop --skipLibCheck src/server.ts`, `npm run typecheck`, `npm run build`, and `npm test -- --run` (12 files / 118 tests). Live end-to-end check through the built default Express app against the live database and real Gemini API returned `200` with a grounded reply and 1 recommended listing for "Show me laptops under 50000". Also verified the retired-model fallback by forcing `GEMINI_MODEL=gemini-2.5-flash`.

**Root cause:** `gemini-2.5-flash` is retired for new users; the Gemini API returned `404 NOT_FOUND`: `"This model models/gemini-2.5-flash is no longer available to new users. Please update your code to use models/gemini-3.5-flash-lite..."`. The assistant provider caught the failure and returned `502 AI_UNAVAILABLE` with the standard fallback message (confirmed against the deployed production endpoint).

**Changes (`bechedaw-server`):**
- `src/config/env.ts`: added `DEFAULT_GEMINI_MODEL = "gemini-3.5-flash-lite"` and changed the `GEMINI_MODEL` default from `gemini-2.5-flash` to it (trimmed, non-empty).
- `src/modules/ai/provider.ts`: added `isUnavailableModelError()` and automatic retry with the supported default model when a configured model returns a model-not-found/retired error; no secrets are logged.
- `tests/m8.test.ts`: added unit coverage for retired-model detection.
- `.env.example`: updated the documented default `GEMINI_MODEL` to `gemini-3.5-flash-lite`.
- Updated the local (untracked) `bechedaw-server/.env` model to `gemini-3.5-flash-lite`.

**Decision:** Use Google's recommended replacement model `gemini-3.5-flash-lite` as the default and tolerate a stale `GEMINI_MODEL` deployment variable by falling back only on model-unavailable errors.

**Deployment note:** Set `GEMINI_API_KEY` in Vercel for `bechedaw-server` (backend-only) and redeploy. If `GEMINI_MODEL` is explicitly set on Vercel to `gemini-2.5-flash`, update it to `gemini-3.5-flash-lite` (the fallback also handles it).

---

## 2026-12-31 — Server Deployment Fix: Normalize CORS/Auth Origins & Cross-Site Cookies

**Status:** Fixed and verified in `bechedaw-server` with `npx tsc --ignoreConfig --noEmit --strict --target ES2022 --module NodeNext --moduleResolution NodeNext --esModuleInterop --skipLibCheck src/server.ts`, `npm run typecheck`, `npm run build`, and `npm test -- --run` (12 files / 117 tests). Built app smoke-tested with `FRONTEND_URL=https://bechedaw-client-lime.vercel.app/` and `BACKEND_URL=https://bechedaw-server-omega-ten.vercel.app/`: listings and preflight requests return `Access-Control-Allow-Origin` without the trailing slash, `Access-Control-Allow-Credentials: true`, and Better Auth sign-in no longer returns `INVALID_ORIGIN`.

**Root cause:** The deployed Vercel `FRONTEND_URL` had a trailing slash. The Express `cors` allowlist compared the browser `Origin` header (`https://bechedaw-client-lime.vercel.app`) against the configured value (`https://bechedaw-client-lime.vercel.app/`) verbatim, so no `Access-Control-Allow-Origin` header was emitted. Better Auth's `trustedOrigins` had the same exact-match mismatch (`403 INVALID_ORIGIN`). Additionally, production client and API are on different `vercel.app` origins, so the default `SameSite=Lax` session cookie would not be sent on cross-site fetch requests.

**Changes (`bechedaw-server`):**
- `src/config/env.ts`: added `normalizeBaseUrl()` (trim + strip trailing slashes) and applied it to `FRONTEND_URL` and `BACKEND_URL`, fixing CORS, Better Auth `trustedOrigins`/`baseURL`, JWT issuer/audience, and payment redirect URLs together.
- `src/auth/betterAuth.ts`: session cookie attributes now use `SameSite=None; Secure` when `BACKEND_URL` is HTTPS (production cross-origin deployment) and remain `SameSite=Lax` for local HTTP development.
- `tests/health.test.ts`: added unit coverage for URL normalization and CORS header behavior.
- `.env.example`: documented trailing-slash normalization and exact production origins.

**Deployment note:** Ensure Vercel has `FRONTEND_URL=https://bechedaw-client-lime.vercel.app` and `BACKEND_URL=https://bechedaw-server-omega-ten.vercel.app`; trailing slashes are now tolerated.

---

## 2026-12-31 — Server Deployment Fix: Vercel Express Default Export

**Status:** Fixed and verified in `bechedaw-server` with `npx tsc --ignoreConfig --noEmit --strict --target ES2022 --module NodeNext --moduleResolution NodeNext --esModuleInterop --skipLibCheck src/server.ts`, `npm run typecheck`, `npm run build`, and `npm test -- --run` (12 files / 116 tests). Also smoke-tested the built default export through a real HTTP server against the configured database (`/health` and `/api/v1/listings/featured` both returned `200`).

**Root cause:** Vercel detects `src/app.ts` as the Express entry file and requires a default export that is a callable function or server. The module only had the named `createApp(auth)` factory, so the runtime failed with `Invalid export found in module "/var/task/src/app.js"`.

**Changes (`bechedaw-server`):**
- `src/app.ts`: added `getRuntimeApp()` which lazily connects to MongoDB, ensures indexes, creates Better Auth, and builds the Express app once per server instance (retrying after a failed initialization).
- Added a default-exported Express app that delegates every request to the lazily initialized runtime app, so importing the module has no eager database/listener side effects and works on Vercel serverless.
- `tests/health.test.ts`: added assertion that the default export is a callable Express app with `listen`.

**Decision:** Keep `createApp(auth)` and `src/server.ts` unchanged for local/self-hosted use; only add the default-export serverless adapter required by Vercel's Express detection.

---

## 2026-12-31 — Server Deployment Fix (Follow-up): Remove Reliance on Ambient Declarations

**Status:** Implemented and verified in `bechedaw-server` with `npx tsc --ignoreConfig --noEmit --strict --target ES2022 --module NodeNext --moduleResolution NodeNext --esModuleInterop --skipLibCheck src/server.ts`, `npm run typecheck`, `npm run build`, and `npm test -- --run` (12 files / 115 tests).

**Context:** The previous triple-slash reference fix still produced the same Vercel `NODE_TYPESCRIPT_ERROR` output (`src/types` declaration files not picked up by the deployment compiler). The code now no longer depends on `.d.ts` files at all.

**Changes (`bechedaw-server`):**
- Replaced `src/types/express.d.ts` with the runtime module `src/types/express.ts` (global `Express.Request` augmentation) and imported it explicitly from `src/app.ts` (`import "./types/express.js";`) so it is always part of the entry module graph regardless of tsconfig `include` handling.
- Removed `src/types/sslcommerz-lts.d.ts` and the static `sslcommerz-lts` import. `src/config/sslcommerz.ts` now loads the CommonJS package via `createRequire(import.meta.url)` with explicit local interfaces for the client methods (`init`, `validate`, `initiateRefund`), eliminating `TS7016` independent of declaration discovery.
- Reverted the earlier `tsconfig.json` d.ts include tweak; normal `src/**/*.ts` include remains.

**Verification:** Deployment-style single-entry compile passed with the `.d.ts` files removed; build emits `dist/types/express.js` and `dist/app.js` imports it; `createRequire` resolves the installed `sslcommerz-lts` package to the `SSLCommerzPayment` constructor.

---

## 2026-12-31 — Server Deployment Fix: Vercel TypeScript Declarations

**Status:** Fixed and verified in `bechedaw-server` with the deployment-equivalent single-entry compile (`npx tsc --ignoreConfig --noEmit --strict --target ES2022 --module NodeNext --moduleResolution NodeNext --esModuleInterop --skipLibCheck src/server.ts`), `npm run typecheck`, `npm run build`, and `npm test -- --run` (12 files / 115 tests).

**Root cause:** Vercel's Node TypeScript build compiles from the entry module graph rather than relying on the tsconfig `include` list, so ambient declaration files under `src/types/` were not loaded during deployment. This caused `TS7016` for `sslcommerz-lts` and `TS2339` for Express `Request.auth`/`Request.user` augmentation, even though local `tsc` picked the files up via `include`.

**Changes (`bechedaw-server`):**
- `src/app.ts`: added `/// <reference path="./types/express.d.ts" />` so the Express request augmentation is part of the entry module graph.
- `src/config/sslcommerz.ts`: added `/// <reference path="../types/sslcommerz-lts.d.ts" />` so the local SSLCommerz declaration is always included when the payment config compiles.
- `tsconfig.json`: listed `src/**/*.d.ts` explicitly in `include`.

**Decision:** Keep the existing local declaration files (no new dependency) and make them reachable through explicit triple-slash references so local and deployment compilers agree.

---

## 2026-12-31 — Home Page Hero Redesign: Imagery, Motion & Theme

**Status:** Implemented and verified with `npm run lint` (0 errors/warnings), `npx tsc --noEmit`, `npm run build` (44 routes), and headless-Chrome checks against the running client dev server at 1440×900, 768×1024, and 390×844, including manual slide controls and emulated `prefers-reduced-motion: reduce` (auto-advance disabled).

**Changes:**
- Added `src/components/home/Hero.tsx` client component with three local background scenes, staggered Framer Motion intro, crossfading Ken Burns background motion, autoplay every 7s (skips while tab is hidden), accessible dot controls with captions, and a static first-slide fallback when reduced motion is preferred.
- Added theme-matched local SVG backgrounds: `public/images/hero/hero-marketplace.svg`, `hero-seller.svg`, `hero-home.svg` (deep teal/amber/stone palette, no external stock assets).
- Updated `src/app/(public)/page.tsx` to render `<Hero />` and removed the old inline hero markup and snapshot constant.
- Preserved FR-003 hero content: "Start Selling" (`/register?role=seller`) and "Explore Listings" (`/browse`) CTAs, launch commission note, "See how it works" anchor, and marketplace snapshot card.

**Decisions:**
- Hero backgrounds are self-contained local SVG illustrations rather than third-party stock or remote images, keeping the build network-independent and license-safe.
- Reuse existing `framer-motion` dependency for hero motion; CSS reduced-motion rules and `useReducedMotion` disable autoplay and transforms.
- Dark teal scrim and 75% teal glass snapshot card keep text readable across all three image slides; amber accent highlights primary CTA and active slide indicators within the existing design tokens.

**Verification:** Hero rendered at 1440×900 (681px tall, no horizontal overflow), 768×1024, and 390×844 (no horizontal overflow); slide dots updated caption and background across all 3 slides; reduced-motion emulation kept slide 1 after 8s; production build completed with 44 routes.

---

## 2026-12-31 — Auth Fix: Role-safe redirects after logout and re-login

**Status:** Fixed and verified with `npm run lint` (0 errors/warnings), `npx tsc --noEmit`, and headless-Chrome flows against the running client dev server. Temporary verification accounts/sessions were removed from MongoDB afterwards.

**Root cause:** Logging out from the admin dashboard used client-side `router.replace("/")` while `RequireAuth` was still mounted. The guard could observe the cleared session first and navigate to `/login?redirect=%2Fdashboard%2Fadmin`. After signing in as a buyer, `sanitizeRedirect` honored that stale `/dashboard/admin` target, so the admin-only guard redirected the buyer to `/unauthorized`.

**Changes:**
- Added `src/lib/auth-redirect.ts` with `dashboardHomeForRole` and role-aware `resolvePostAuthRedirect`: ignores stale login/register/unauthorized redirects and rejects dashboard/checkout targets belonging to another role, falling back to the signed-in user's own dashboard.
- Updated `src/components/auth/LoginForm.tsx` and `src/components/auth/RegisterForm.tsx` to use the role-aware resolver and full-page navigation after auth.
- Updated `src/components/layout/Navbar.tsx` logout to hard-navigate to `/` so client route guards cannot race sign-out.

**Verification:** Admin login → UI logout landed on `/`; buyer login with stale `?redirect=/dashboard/admin` landed on `/dashboard/user`; buyer login with stale `?redirect=/dashboard/seller` landed on `/dashboard/user`; buyer registration with stale `?redirect=/dashboard/admin` landed on `/dashboard/user`.

---

## 2026-12-31 — Auth Fix: Post-login redirect to dashboard

**Status:** Fixed and verified with `npm run lint` (0 errors/warnings), `npx tsc --noEmit`, and a headless-Chrome login smoke against the running client dev server (`/login?redirect=%2Fdashboard` landed on `/dashboard/user` and rendered the buyer dashboard). Temporary verification accounts/sessions were removed from MongoDB afterwards.

**Root cause:** After `authClient.signIn.email` succeeded, `LoginForm` used client-side `router.replace(...)` + `router.refresh()` immediately. The dashboard route guard (`RequireAuth` + `useSession`) could observe the previously cached anonymous session before Better Auth's session atom refetched, bounce back to `/login`, and leave the user on the login page even though the server had created a valid session.

**Change:** `src/components/auth/LoginForm.tsx`
- Replaced post-login client navigation with a hard `window.location.replace(sanitizeRedirect(redirectTo, dashboardHomeForRole(role)))` so the destination guard starts with the new session cookie.
- Added a `useSession` effect that redirects already-authenticated visitors away from `/login` to their sanitized role dashboard.
- Removed the now-unused `useRouter`/`toast` usage from the login form.

**Decision:** Auth transitions use full-page navigation rather than client router navigation to avoid racing Better Auth's session store against route guards; redirect targets still pass through `sanitizeRedirect` (same-origin relative paths only).

---

## 2026-12-28 — Milestone M8: AI Shopping Assistant & Aggregation Analytics Dashboards

**Status:** Implemented and verified with server typecheck/build/unit tests (`npm run typecheck`, `npm run build`, `npm test -- --run`: 12 test files / 115 tests passed) and client static checks (`npm run lint`, `npx tsc --noEmit`), a production build (44 routes), and temporary production route reachability checks. The M8 server counterpart was implemented, committed, and verified in `bechedaw-server` (`445db90`, `529cc8c`); the client M8 code is committed in `4fbffeb`, `4f8cc85`, `fef5a52`, plus this docs entry.
**Not yet verified:** real-DB integration for the assistant grounding queries and analytics aggregation pipelines (no local MongoDB was listening on `127.0.0.1:27017`), a live hosted Gemini provider call (no real `GEMINI_API_KEY` used in tests; outages/malformed output were exercised with injected fake providers), interactive browser/UI verification at 375px/768px/1440px widths (no browser automation dependency installed), and end-to-end manual assistant/dashboard flows against a running server + database.

### Scope delivered

| Area | Server (`bechedaw-server`) | Client (`bechedaw-client`) |
| :--- | :--- | :--- |
| AI Shopping Assistant (`FR-057`-`FR-061`, `VAL-012`, `BR-015`, `ERR-009`) | `POST /api/v1/ai/assistant` (public / optional JWT, all roles). Strict Zod body: `message` trimmed 1-1000 chars; optional `history` array capped at 12 `{ role: "user" \| "assistant", content: 1-2000 chars }` entries. `express-rate-limit` 20 requests/min keyed by authenticated user id or anonymous IP (`ipKeyGenerator`), returning `429 RATE_LIMITED`. Read-only MongoDB grounding query loads active categories and publicly visible listings only (`approvalStatus: "approved"`, `status: "active"`, non-deleted, active approved seller, active category), with keyword token matching plus padding up to 40 candidate listings. Backend-only Gemini call (`@google/genai`) with JSON response schema, 20s abort timeout, and `502 AI_UNAVAILABLE` fallback message ("Assistant is temporarily busy. Try using Search & Filters while I recover.") for provider failures or invalid model output; context load failure returns `500 ASSISTANT_CONTEXT_FAILED`. Model-selected IDs are reconciled against loaded candidates only (unknown/duplicate IDs dropped, capped at 8) and mapped to `SafeListingCard` DTOs with no seller, description, contact, order, or document fields (zero private data sent to Gemini). | `src/services/ai.ts` wraps the endpoint with optional auth and client-side history/message caps; `src/components/ai/BechedawAssistant.tsx` adds a floating accessible drawer mounted in the public, dashboard, and checkout layouts with suggestion chips, loading bubble, `sessionStorage` per-browser-session history (last 30 stored, last 12 sent), "New chat", `Enter` to send / `Shift+Enter` newline, `Escape` close, 429 messaging, and retry + "Search & Filters" link on `502`/errors. `src/components/ai/AssistantListingCardItem.tsx` renders grounded public listing cards linking to `/listings/[id]` with image, BDT price, condition, category, and location. |
| Buyer analytics (`GET /api/v1/analytics/buyer`) | JWT `user`/`seller` only (own data). Aggregation on `orders` (`$match` by `buyerId`, `$group` with `$sum`/`$cond`) returns `totalOrders` (all buyer orders) and `totalSpent` (paid orders excluding cancelled/refunded); `users.wishlist` aggregated with `$project`/`$size`/`$ifNull`; `recentOrders` and `recentReviews` reuse existing `listMyPurchases`/`listMyReviews` services limited to 5. | `src/app/dashboard/user/page.tsx` now uses `fetchBuyerAnalytics`: KPI cards for total orders, total spent (BDT), wishlist count, and account type; recent orders list with status badges and links; recent reviews list with star ratings; loading skeletons, error + retry panel, compact stale-data error banner, empty states with CTAs, and responsive grids; quick action cards retained. |
| Seller analytics (`GET /api/v1/analytics/seller?months=6\|12`) | JWT `seller` + approved seller only (own `sellerId`). Query enum `6\|12` default `6`. Aggregations: listing counts by status (`active`/`pending`/`sold`, non-deleted), order totals (`totalOrders`, `revenueHeldEscrow` for paid + escrow held + non-cancelled/refunded, `revenueReleased` for paid + escrow released, `pendingShipments` for `confirmed`), monthly seller payout revenue bucketed by UTC `YYYY-MM` (`$dateToString` + `$sum` of `sellerPayoutAmount` for paid non-cancelled/refunded), zero-filled points, and `recentOrders` via `listMySales` limited to 5. | `src/app/dashboard/seller/page.tsx` uses `fetchSellerAnalytics` with KPI cards (status, total orders, pending shipments, revenue in escrow, revenue released, listing breakdown), 6/12-month `AnalyticsRangeToggle`, Recharts monthly revenue area chart in a `ChartCard`, recent sales list, loading skeleton, error + retry, empty/zero-revenue states, and retained shop management cards. |
| Admin analytics (`GET /api/v1/admin/analytics/overview?months=6\|12`) | JWT `admin` only. Query enum `6\|12` default `6`. Aggregation pipelines across `users`, `listings`, `orders`, `categories`, and `sellerApplications` return `totalUsers`, `totalSellers` (approved sellers + pending applications), `listingStatusDist`, `totalOrders`, `gmv` and `commissionRevenue` computed separately from paid non-cancelled/refunded orders (BR-014), zero-filled `monthlyOrders`/`monthlyListings`/`monthlyRevenue` (GMV), `popularCategories` (`$group`/`$sort`/`$limit`/`$lookup` into categories), `pendingSellerApps`, and `approvalTrends` per UTC review/submission month. Supporting indexes added for `orders.createdAt` and `reviews.reviewerId + createdAt`. | `src/app/dashboard/admin/page.tsx` now shows KPI cards (total users, total sellers with pending hint, total orders, GMV, commission revenue shown separately, pending seller applications), 6/12-month toggle, and six Recharts visualizations (monthly GMV, monthly orders, monthly new listings, seller application approvals/rejections, listing status donut, popular categories) with loading skeletons, empty states, compact error + retry, and all existing management action cards retained. |
| Shared chart & dashboard components | Pure month/window helpers in `src/modules/analytics/helpers.ts` and validation in `validation.ts` are unit-tested without a database. | `src/components/charts/*` (`ChartCard`, `ChartTooltip`, `chart-utils`, `MonthlyRevenueChart`, `MonthlyCountChart`, `ApprovalTrendsChart`, `ListingStatusChart`, `PopularCategoriesChart`) and `src/components/dashboard/*` (`KpiCard`, `AnalyticsRangeToggle`, `DashboardErrorPanel`, `DashboardRecentOrders`) provide reusable, responsive, accessible states across dashboards using the existing `recharts` dependency. |
| Tests | `tests/m8.test.ts` adds 21 unit/route tests (12 files / 115 tests total): assistant validation limits/VAL-012, analytics months enum and month-bucket helpers, token extraction, model output parsing, grounded resolution/no-fabrication/private-field exclusion, injected-provider outage + invalid-output `502` fallback, context-load failure `500`, analytics `401` protection, and 20/min assistant rate-limit `429` behavior per IP. | No client test runner configured; verified with lint, TypeScript, production build, and temporary production route smoke checks. |

### Key implementation details

**Server (`F:\assignment\bechedaw\bechedaw-server`)**
- New modules: `src/modules/ai/{types,validation,repository,provider,service,controller,routes}.ts` and `src/modules/analytics/{types,validation,helpers,repository,service,controller,routes}.ts`; mounted in `src/app.ts` at `/api/v1/ai`, `/api/v1/analytics`, `/api/v1/admin/analytics`.
- Grounding context (`ai/repository.ts`) uses `findActiveSellerIds` from the listings module and selects only public listing fields (title, truncated description, price, currency, condition, location, first image, category id/name, featured) plus active category metadata. No user/account/seller/contact/order/NID fields are queried or sent to the model.
- `ai/service.ts` builds platform-rule system instructions (no invented listings/IDs, untrusted context handling, no private data), validates model JSON (`reply` non-empty max 4000, `recommendedListingIds` array), maps IDs only to loaded candidates (max 8), and maps provider/parse failures to `502 AI_UNAVAILABLE` without leaking provider error details.
- `ai/routes.ts` ordering: `optionalVerifyJwt` -> `loadOptionalActiveUser` -> `assistantRateLimiter` (20/min) -> Zod validation -> controller. Rate-limit key is `user:<id>` when authenticated, else `ip:<ipKeyGenerator>`; handler forwards `ApiError(429, ..., "RATE_LIMITED")`.
- `analytics/repository.ts` order money conditions: eligible paid orders are `paymentStatus: "paid"` and `status` not in `["cancelled", "refunded"]`; seller revenue uses `sellerPayoutAmount`; admin `gmv` uses order `amount`; `commissionRevenue` sums stored `commissionAmount` separately. Lifetime `totalOrders` counts all orders, while money KPIs exclude cancelled/refunded (BR-014).
- `analytics/service.ts` computes UTC month keys (oldest to newest) and window start, zero-fills monthly/year-over-year boundaries, and reuses `listMyPurchases`, `listMySales`, `listMyReviews` (limit 5) for recent activity.

**Client (`F:\assignment\bechedaw\bechedaw-client`)**
- Shared types added in `src/types/index.ts` (`AssistantHistoryMessage`, `AssistantListingCard`, `AssistantChatResponse`, analytics point/DTO types); services `src/services/ai.ts` and `src/services/analytics.ts`.
- Assistant UI: `src/components/ai/BechedawAssistant.tsx`, `src/components/ai/AssistantListingCardItem.tsx`; mounted in `src/app/(public)/layout.tsx`, `src/app/dashboard/layout.tsx`, `src/app/checkout/layout.tsx`. History is stored per browser session in `sessionStorage` under `bechedaw:assistant:session:v1` with shape validation, cleared on "New chat", and never includes private account data. The launcher renders a "Ask Bechedaw" pill on desktop and icon on mobile; drawer is a responsive bottom sheet on small screens and 400px right-side panel on larger screens.
- Charts: `src/components/charts/*` uses Recharts `ResponsiveContainer` at 240px height, compact axis ticks, custom tooltips with full BDT/count formatting, screen-reader labels, and `ChartCard` skeleton/empty states. Chart data is fetched server-side via analytics APIs; no client-side data fabrication.
- Dashboards rewritten with clean UTF-8 strings: `src/app/dashboard/user/page.tsx`, `src/app/dashboard/seller/page.tsx`, `src/app/dashboard/admin/page.tsx`; shared dashboard UI in `src/components/dashboard/*`. Async loads use request-id/`cancelled` guards and retry tokens; 6/12-month switches show loading states and refetch the relevant endpoint (buyer analytics has no range).

### Technical decisions recorded

1. **Existing dependencies only:** the server already had `@google/genai` (`^3.12.0`) and `express-rate-limit` (`^8.7.6`); the client already had `recharts` (`^3.11.3`). No packages were added to either repo. `GEMINI_API_KEY` remains a backend-only environment variable; no key is included in client bundles, API responses, logs, or errors. `GEMINI_MODEL` selects the model (documented default in env config).
2. **Server-authoritative grounding (BR-015):** the model can only choose from listing IDs loaded by the server's read-only public query; unknown or duplicate IDs are dropped and the server maps winners to `SafeListingCard` DTOs itself. This makes fabricated listings impossible even if the model ignores instructions, and prevents private fields from ever reaching Gemini or clients. Empty matches return no cards and instruct the user to use Search & Filters.
3. **AI outage fallback (ERR-009):** provider errors, timeouts, and malformed model output all return HTTP `502` with `code: "AI_UNAVAILABLE"` and the fixed fallback message; raw provider errors are logged server-side without details and never returned. The drawer displays this message with "Try again" and "Search & Filters" actions; `429 RATE_LIMITED` responses are surfaced separately.
4. **Assistant rate limiting:** 20 requests per minute per authenticated user, or per IP for anonymous callers; running after optional auth avoids anonymous shared-IP collisions for signed-in users. Validation errors on the assistant endpoint consume the same rate-limit budget (covered by tests).
5. **Analytics time windows & money definitions:** `months` accepts only `6` or `12` (default `6`); buckets are UTC calendar months and aggregations use `$match` on `createdAt >= windowStart`, `$dateToString` with `timezone: "UTC"`, then zero-filled client-facing arrays. GMV and commission revenue exclude cancelled/refunded orders per BR-014 and are reported separately; commission uses stored `commissionAmount` (currently 0% configurable via `PLATFORM_COMMISSION_RATE`) so historical orders retain their recorded commission. Seller revenue reports payout (`sellerPayoutAmount`) split by escrow held vs released; admin GMV reports order amount.
6. **RBAC and ownership:** buyer analytics allows `user` and `seller` and scopes entirely to the token user; seller analytics requires `seller` + `requireApprovedSeller` and scopes to `user.id`; admin overview is behind admin router-level `requireRole("admin")`. Unauthenticated analytics requests return `401 UNAUTHORIZED` in tests.
7. **Analytics DTO reuse:** `recentOrders` and `recentReviews` reuse existing order/review services (`listMyPurchases`, `listMySales`, `listMyReviews`) with `limit: 5`, so dashboard items stay identical to the dedicated orders/reviews pages (including safe buyer/seller/reviewer/listing projections and review enrichment).
8. **Dashboard UX & accessibility:** shared `KpiCard`, `AnalyticsRangeToggle` (`aria-pressed`, group label), `DashboardErrorPanel` (`role="alert"` + Retry), `ChartCard` (loading skeleton + dashed empty state), and `DashboardRecentOrders` keep states consistent. Charts use `role="img"` with descriptive labels. Grids are `sm:grid-cols-2` / `lg:grid-cols-2` / `xl:grid-cols-3-4` for 375/768/1440 layouts; no modal library was added.
9. **Buyer dashboard chart boundary:** the locked buyer analytics contract returns KPIs plus recent orders/reviews only, with no monthly time series, so the buyer dashboard intentionally shows KPI cards and recent activity lists rather than inventing a chart endpoint.
10. **Milestone boundary:** M9 optional polish (PDF receipts, wishlist price-drop alerts, in-app messaging, promotions) and deployment/real credentials remain out of scope for M8.

### Documentation discrepancies & observations

- `AGENTS.md` continues to reference `docs/10-progress-log.md` and `docs/09-technical-decisions.md`, which do not exist; this `docs/progress-log.md` remains the actual progress/decision record (M7 note confirmed unchanged).
- **Buyer analytics chart contract:** SRS FR-064 lists charts for Buyer/Seller/Admin dashboards, but the API specification §10 `GET /api/v1/analytics/buyer` response has no monthly series; the implementation follows the API contract (KPIs + recent orders/reviews) rather than inventing a buyer trend endpoint.
- **`totalSellers` definition:** API spec §10 names `totalSellers` but not its formula. Implementation reports approved sellers (`role: "seller", sellerStatus: "approved"`) plus pending seller applications so pending applicants are surfaced; the KPI hint explains this composition, and `pendingSellerApps` is also returned separately.
- **Admin monthly revenue naming:** `monthlyRevenue` in the admin overview is GMV (order amounts excluding cancelled/refunded), not commission; the UI labels the chart "Monthly GMV" and shows `commissionRevenue` separately to avoid conflating the two per BR-014.
- **Pre-existing encoding artifacts:** older client files outside the rewritten M8 dashboard pages (e.g., `Navbar.tsx`, `OrderBadges.tsx`, `OrderCard.tsx`, `loading-panel.tsx`, `app/layout.tsx` metadata) still contain pre-existing mojibake; M8 rewrote the buyer/seller/admin dashboard pages with clean strings and did not touch unrelated artifacts.
- `docs/api_specification.md` sections 9-10 already document both endpoints and require no contract changes; no new API paths or response fields were invented beyond the documented shapes.

### Files changed / added

**Server (`F:\assignment\bechedaw\bechedaw-server`)** — committed in M8:
- `445db90` `feat(m8): add grounded AI assistant and analytics aggregation APIs`
  - Added: `src/modules/ai/{types,validation,repository,provider,service,controller,routes}.ts`; `src/modules/analytics/{types,validation,helpers,repository,service,controller,routes}.ts`
  - Modified: `src/app.ts` (mount `/api/v1/ai`, `/api/v1/analytics`, `/api/v1/admin/analytics`), `src/config/indexes.ts` (orders `createdAt`, reviews `reviewerId + createdAt` indexes)
- `529cc8c` `test(m8): cover assistant validation, grounding, fallback, rate limit, and analytics helpers`
  - Added: `tests/m8.test.ts`

**Client (`F:\assignment\bechedaw\bechedaw-client`)**
- `4fbffeb` `feat(m8): add AI assistant drawer, session history, and analytics services`
  - Added: `src/services/ai.ts`, `src/services/analytics.ts`, `src/components/ai/BechedawAssistant.tsx`, `src/components/ai/AssistantListingCardItem.tsx`
  - Modified: `src/types/index.ts` (assistant and analytics types), `src/app/(public)/layout.tsx`, `src/app/dashboard/layout.tsx`, `src/app/checkout/layout.tsx` (mount assistant)
- `4f8cc85` `feat(m8): add responsive recharts components with loading and empty states`
  - Added: `src/components/charts/{ChartCard,ChartTooltip,chart-utils,MonthlyRevenueChart,MonthlyCountChart,ApprovalTrendsChart,ListingStatusChart,PopularCategoriesChart}.tsx/.ts`
- `fef5a52` `feat(m8): upgrade buyer, seller, and admin dashboards with analytics`
  - Added: `src/components/dashboard/{KpiCard,AnalyticsRangeToggle,DashboardErrorPanel,DashboardRecentOrders}.tsx`
  - Modified: `src/app/dashboard/user/page.tsx`, `src/app/dashboard/seller/page.tsx`, `src/app/dashboard/admin/page.tsx`
- Plus this docs entry.

### Verification

| Check | Command | Result |
| :--- | :--- | :--- |
| Server typecheck | `npm run typecheck` (in `bechedaw-server`) | pass |
| Server build | `npm run build` (in `bechedaw-server`) | pass |
| Server tests | `npm test -- --run` (in `bechedaw-server`) | pass; 12 test files / 115 tests passed (21 added in M8) |
| Server real-DB integration / live Gemini | Not run | blocked: no local MongoDB at `127.0.0.1:27017` and no real `GEMINI_API_KEY` configured for live calls |
| Client lint | `npm run lint` (in `bechedaw-client`) | pass; 0 errors, 0 warnings |
| Client typecheck | `npx tsc --noEmit` | pass |
| Client production build | `npm run build` | pass; 44 routes compiled |
| Client route reachability | temporary `next start -p 3111` + HTTP GET `/`, `/browse`, `/about`, `/categories`, `/login`, `/dashboard`, `/dashboard/user`, `/dashboard/seller`, `/dashboard/admin` | all `200` with no error markers; assistant launcher ("Ask Bechedaw") present in HTML on public/dashboard/checkout-page layouts and absent on `/login` as expected; temporary server stopped and port 3111 cleared |

**Not yet verified:** real-DB aggregation pipeline results and AI grounding queries against seeded data; live Gemini reply quality/latency; interactive drawer behavior (send/retry/session history/new chat/close/Escape) in a browser; dashboard rendering with real data and visual responsiveness at 375px/768px/1440px; admin 6/12-month network verification with real responses (the client calls the documented endpoint and renders returned fields, but no browser-level network capture was performed).

### Commits (granular M8)

- **Server (2 commits already on `main`, total 24):** `445db90` `feat(m8): add grounded AI assistant and analytics aggregation APIs`; `529cc8c` `test(m8): cover assistant validation, grounding, fallback, rate limit, and analytics helpers`.
- **Client (3 code commits + this docs commit, total 34):** `4fbffeb` `feat(m8): add AI assistant drawer, session history, and analytics services`; `4f8cc85` `feat(m8): add responsive recharts components with loading and empty states`; `fef5a52` `feat(m8): upgrade buyer, seller, and admin dashboards with analytics`; plus this docs entry. Running totals: client **34 commits** (>=20 requirement met); server **24 commits** (>=12 requirement met).

### Known limitations / follow-ups

- **Real-DB verification pending:** analytics aggregation pipelines (buyer/seller/admin) and AI public-listing grounding query have unit/validation/route coverage but need real MongoDB integration checks once a local instance is available.
- **Live AI provider verification pending:** provider path is implemented with timeout and `502` fallback; a real `GEMINI_API_KEY` should be configured in `bechedaw-server/.env` to exercise live replies, and fallback behavior should be spot-checked by temporarily removing/invalidating the key.
- **Manual browser review pending:** interactive assistant flows, session storage persistence across reloads, dashboard loading/error/empty states with mocked slowness, and responsive layout at 375px/768px/1440px require manual or browser-automation verification.
- **UTC month buckets:** all analytics windows and labels use UTC calendar months; local-timezone month boundaries are not applied.
- **Client automated tests:** `bechedaw-client` has no test script/runner configured; coverage relies on lint, TypeScript, production build, and route smoke checks.
- **Pre-existing mojibake:** older client files outside M8's rewritten dashboards still contain legacy encoding artifacts; consider a dedicated cleanup task if desired.

---

## 2026-12-28 — Milestone M7: Persistent Notifications & Admin Governance

**Status:** Implemented and verified with server typecheck/build/unit tests (`npm run typecheck`, `npm run build`, `npm test -- --run`: 11 test files / 94 tests passed) and client static checks (`npm run lint`, `npx tsc --noEmit`), a production build, and temporary production route reachability checks. The M7 server counterpart was implemented, committed, and verified in `bechedaw-server` (`0ad8a71`, `9909718`, `a300314`, `65ab11e`, `cedebb0`, `dc8fb33`); the client work is committed in `e72f893`, `6dd935c`, `57fc196`, `3041676`, `21fe775`, plus this docs entry.
**Not yet verified:** real-DB server integration for M7 (no local MongoDB was listening on `127.0.0.1:27017`, so only mocked/unit coverage and static verification were run), interactive browser/UI flows (no browser automation dependency installed; manual responsive UI review pending), a real hosted SSLCommerz sandbox refund approval/rejection through the new Admin UI (client `502` gateway-failure messaging is implemented, but no live refund was issued in M7), and real Resend email delivery (still requires a working `RESEND_API_KEY`).

### Scope delivered

| Area | Server (`bechedaw-server`, already committed) | Client (`bechedaw-client`) |
| :--- | :--- | :--- |
| Persistent notifications (`FR-064`-`FR-066`) | `GET /api/v1/notifications` (recipient-scoped, `isRead` filter, pagination, `unreadCount` using `isRead: { $ne: true }`), `PATCH /api/v1/notifications/:id/read` (`{ _id, isRead: true }`), `PATCH /api/v1/notifications/read-all` (`{ updatedCount }`). Cross-user access returns `404`; recipient index added. Existing M6 order/refund/admin notification writers continue to persist notifications. | `src/types/index.ts` adds `NotificationType`, `NotificationEntityType`, `NotificationItem`, `NotificationsResponse`; `src/services/notifications.ts` wraps list/mark-read/mark-all; `src/hooks/useNotifications.ts` handles initial load, race-guarded refresh, 60s polling plus window-focus refresh, pagination ("Load more"), per-item and mark-all reads; `src/components/layout/NotificationBell.tsx` renders an accessible desktop dropdown and mobile inline panel with unread badge, loading/error/empty states, toast feedback, and role/entity deep links; wired into `Navbar` desktop and mobile menus. Notifications persist across reloads; admins deep-link to `/dashboard/admin/*`, sellers to seller sales, buyers to user orders. |
| Admin user governance & direct seller promotion (`FR-067`-`FR-069`) | `GET /api/v1/admin/users` (`role: "user"`, `isBanned?`, `search?` on name/email, pagination, safe projection), `GET /api/v1/admin/users/:id` (`{ user, orders }` with latest 20 buyer orders), `PATCH /api/v1/admin/users/:id/ban` (blocks self with `403 CANNOT_BAN_SELF` and admins with `403 CANNOT_BAN_ADMIN`; supports `user`/`seller` targets; unban notifies), `POST /api/v1/admin/users/:id/promote-seller` (validates `user` target, rejects banned accounts `409 ACCOUNT_BANNED` and existing pending self-application `409 PENDING_APPLICATION_EXISTS`; transactional role/status update, approved `admin_promoted` application audit, buyer notification; defaults `businessName` to user name and `businessDescription` to empty; nullable NID document). | `src/services/users.ts` adds list/detail/ban/promote wrappers; `src/app/dashboard/admin/users/page.tsx` provides search, banned/active filters, pagination, inline detail panel with recent buyer orders, inline ban/unban confirmation with optional audit reason, and inline direct-promotion form with optional business fields and server-error display. Admin dashboard card links to the page. |
| Admin seller directory & suspension (`FR-067`, `FR-070`, `FR-071`) | `GET /api/v1/admin/sellers` (`role: "seller"`, `sellerStatus?`, `isSuspended?`, `search?` on name/email/business name, returns `AdminSellerAccount` incl. `listingsCount`/`salesCount`), `PATCH /api/v1/admin/sellers/:id/suspend` (seller targets only, `404 SELLER_NOT_FOUND`; transactional update plus seller notification), `GET /api/v1/admin/sellers/:id/overview` (`{ seller, listings, sales }`; latest 50 non-deleted listings, aggregate sales metrics and recent orders). Supporting admin lookups added in orders module. | `/dashboard/admin/sellers` now has Applications and Seller directory tabs. The existing application queue handles nullable `nidOrDocument` and guards secure document-link generation; `src/components/admin/SellerDirectory.tsx` adds search, seller-status and suspension filters, pagination, inline overview panel (seller profile, trust, listing/sales metrics, listings, recent orders with order links), inline suspend/reinstate confirmation with optional reason, and inline ban/unban confirmation reusing the shared user ban route with a notice. `ApplicationSummary` renders "No identity document on file" for admin-promoted applications. |
| Admin orders, refund decisions & overrides (`FR-043`, `FR-047`-`FR-049`) | Existing M6 Admin APIs used: `GET /api/v1/admin/orders` with search, order/payment/escrow status and date-range filters; `PATCH /api/v1/admin/orders/:id/refund-decision` (gateway-first SSLCommerz Refund API, `502` with no mutation on gateway failure); `PATCH /api/v1/admin/orders/:id/override` (single-party delivered + paid orders; completion blocked while a refund request is pending). | `/dashboard/admin/orders` lists orders with search, status/payment/escrow/date-range filters, validation, pagination, full party/shipping/delivery/refund/override audit cards, and inline confirmation panels for refund approve/reject (optional note) and eligible override complete/refund (required reason). Gateway `502` failures surface a safe "nothing was changed, retry later" message. Completion is disabled while a refund request is pending. `/dashboard/admin/orders/[id]` reuses `OrderDetailRoute` under admin-only `RequireAuth` for read-only order inspection, with back link to Admin orders. |
| Payment history & Admin transactions ledger (`FR-040`, API spec section 7) | `GET /api/v1/payments/my-history?role=buyer\|seller` and `GET /api/v1/admin/transactions` returning safe `AdminTransactionDto` (`orderNumber`, `listingTitle`, `buyer`, `seller` added to `PaymentDto`, never gateway secrets/payloads). Status/search (transaction ID, ObjectId, order number, user name/email) and from/to filters plus pagination; supporting indexes added. | `src/services/payments.ts` adds `fetchMyPaymentHistory` and `fetchAdminTransactions`; `src/app/dashboard/admin/transactions/page.tsx` provides search, payment-status and date-range filters, validation, pagination, empty/error states, and a responsive ledger table showing transaction ID, method, created time, linked order, buyer/seller, listing, BDT amount, status, and refund reference/date. |
| Admin review moderation (`FR-051`, `FR-072`) | Existing M6 `GET /api/v1/admin/reviews` (sellerId/rating filters, pagination, reviewer/listing/orderNumber enrichment) and `DELETE /api/v1/admin/reviews/:id` (permanent deletion with seller rating average/count recalculation in a transaction). | `src/services/reviews.ts` adds list/delete wrappers; `src/app/dashboard/admin/reviews/page.tsx` validates seller account IDs as 24-char ObjectIds, filters by rating, paginates, shows reviewer/listing/order/rating/comment/date, and deletes with an inline high-impact confirmation panel, loading/error/empty states, and recalculation notice. |

### Key implementation details

**Client**
- Shared types/services/validation: `src/types/index.ts` (nullable `SellerApplication.nidOrDocument`, notification types, `AdminUser`, `AdminUserDetail`, `AdminSellerAccount`, `SellerSalesSummary`, `AdminSellerOverview`, `PaymentSummary`, `AdminTransaction`); `src/services/notifications.ts`, `src/services/admin-sellers.ts`, extended `src/services/users.ts`, `src/services/orders.ts`, `src/services/reviews.ts`, `src/services/payments.ts`; `src/schemas/admin.ts` (ban, suspend, promote, override, refund-decision schemas aligned with server limits); `src/lib/date-range.ts` local-day ISO range helpers.
- `src/hooks/useNotifications.ts` + `src/components/layout/NotificationBell.tsx`; Navbar desktop and mobile integration.
- Admin pages: `src/app/dashboard/admin/page.tsx` (action cards for Users, Sellers, Orders, Transactions, Reviews, Listings, Categories), `users/page.tsx`, `sellers/page.tsx`, `orders/page.tsx`, `orders/[id]/page.tsx`, `transactions/page.tsx`, `reviews/page.tsx`; `src/components/admin/SellerDirectory.tsx`; nullable NID support in `src/components/seller/ApplicationSummary.tsx`.

### Technical decisions recorded

1. **Seller ban reuses the shared account ban route (SRS FR-067 gap):** the SRS calls for banning sellers, but the API specification defines only `PATCH /api/v1/admin/users/:id/ban`. M7 reuses that route for non-admin `user` and `seller` targets (self-ban and admin-target protections remain server-side) instead of inventing a `/api/v1/admin/sellers/:id/ban` contract. The Admin seller directory exposes ban/unban with an explicit notice; the discrepancy is recorded below.
2. **Direct seller promotion audit trail:** promotion updates the user role/status and inserts an approved `admin_promoted` seller application plus notification in one transaction. `businessName` defaults to the user name, `businessDescription` defaults to `""`, and `nidOrDocument` is nullable; admin-promoted applications have no document and cannot generate a signed NID URL (`404 DOCUMENT_NOT_FOUND` server-side, guarded client-side).
3. **Notification contract:** `entityType` remains limited to `order | listing | sellerApplication | payment`; admin ban/suspend notifications omit entity linkage. Notifications track `readAt`; mark-read returns `{ _id, isRead: true }`, mark-all returns `{ updatedCount }`, ownership is scoped to the recipient with cross-user `404`, and unread counting uses `isRead: { $ne: true }`. Client mark-read does not depend on the server response body beyond success and updates local state optimistically after the API resolves.
4. **Safe Admin transaction projection:** `AdminTransactionDto` extends `PaymentDto` with `orderNumber`, `listingTitle`, and safe buyer/seller identity fields only. No gateway secrets or raw payloads are returned or rendered. Search covers transaction ID, ObjectIds, order number, and user name/email; status and created-date filters are server-side.
5. **Admin seller listing/overview limits:** the directory queries `role: "seller"` only, while suspension targets `role: "seller"` only (`404 SELLER_NOT_FOUND`). Seller overview returns the latest 50 non-deleted listings and recent sales summary/orders; full pagination of seller listings remains on the listings moderation page.
6. **Server remains authoritative; confirmation panels are inline:** refund/override/promote/suspend/ban/delete actions are schema-validated client-side but rely on backend authorization and eligibility; high-impact actions use inline confirmation panels (no modal library or new dependencies). Refund approvals call the gateway first, and client messaging reflects that gateway failure (`502`) leaves records unchanged.
7. **Milestone boundary:** AI assistant features and aggregation analytics charts remain Milestone 8. M7 completes the M6-deferred Admin pages, notification UI, and payment history/admin transaction APIs noted in prior entries. No new dependencies were added.

### Documentation discrepancies & observations

- `AGENTS.md` continues to reference `docs/10-progress-log.md` and `docs/09-technical-decisions.md`, which do not exist; this `docs/progress-log.md` remains the actual progress/decision record (unchanged from M1/M6 notes).
- **SRS FR-067 seller ban vs API specification:** no seller-specific ban endpoint exists in the API specification. Resolved by reusing `PATCH /api/v1/admin/users/:id/ban` for seller targets (see decision 1).
- **M6 deferrals resolved in M7:** Admin `/orders`, `/transactions`, `/reviews` pages, notification bell/list UI, and API spec section 7 payment history/admin transaction endpoints are now implemented; the M6 refund eligibility decision (API spec section 6 supersedes SRS FR-047/FR-048 wording) remains unchanged.
- **SRS/API Admin analytics and AI:** analytics dashboards/charts and AI assistant functionality are not part of the M7 scope and remain Milestone 8.
- **Pre-existing encoding artifacts:** some older client files (for example `Navbar.tsx` and `OrderBadges.tsx`) contain pre-existing mojibake characters; new M7 files use clean strings and the existing artifacts were not rewritten as part of M7.
- `docs/api_specification.md` sign-up status codes (`201`/`409`) vs Better Auth behavior (`200`/`422`) remains an unchanged M1 observation.

### Files changed / added

**Server (`F:\assignment\bechedaw\bechedaw-server`)** - already committed in M7 server commits:
- `0ad8a71`: added notifications module (`src/modules/notifications/*`), mounted notification routes and added supporting indexes
- `9909718`: modified `src/modules/orders/*` for admin buyer-order and seller-sales lookups
- `a300314`: added/modified admin seller directory, suspension, and overview APIs
- `65ab11e`: added admin user governance, ban/unban, and direct seller promotion APIs
- `cedebb0`: added `GET /api/v1/payments/my-history` and `GET /api/v1/admin/transactions`
- `dc8fb33`: mounted routes in `src/app.ts`, added indexes, and added M7 validation/401 tests

**Client (`F:\assignment\bechedaw\bechedaw-client`)**
- Modified: `src/types/index.ts`, `src/services/{users,orders,reviews,payments}.ts`, `src/components/layout/Navbar.tsx`, `src/components/seller/ApplicationSummary.tsx`, `src/app/dashboard/admin/page.tsx`, `src/app/dashboard/admin/sellers/page.tsx`
- Added: `src/services/{notifications,admin-sellers}.ts`, `src/schemas/admin.ts`, `src/lib/date-range.ts`, `src/hooks/useNotifications.ts`, `src/components/layout/NotificationBell.tsx`, `src/components/admin/SellerDirectory.tsx`, `src/app/dashboard/admin/users/page.tsx`, `src/app/dashboard/admin/orders/page.tsx`, `src/app/dashboard/admin/orders/[id]/page.tsx`, `src/app/dashboard/admin/transactions/page.tsx`, `src/app/dashboard/admin/reviews/page.tsx`

### Verification

| Check | Command | Result |
| :--- | :--- | :--- |
| Server M7 (already committed) | `npm run typecheck`, `npm run build`, `npm test -- --run` (in `bechedaw-server`) | pass; 11 test files / 94 tests passed |
| Server M7 real-DB integration | Not run | blocked: no local MongoDB listening on `127.0.0.1:27017` |
| Client lint | `npm run lint` | pass; 0 errors, 0 warnings |
| Client typecheck | `npx tsc --noEmit` | pass |
| Client production build | `npm run build` | pass; 44 static/partial routes compiled, including new `/dashboard/admin/users`, `/dashboard/admin/orders`, `/dashboard/admin/orders/[id]`, `/dashboard/admin/transactions`, `/dashboard/admin/reviews` |
| Client route reachability | temporary `next start -p 3100` + HTTP GET `/dashboard/admin`, `/dashboard/admin/users`, `/dashboard/admin/sellers`, `/dashboard/admin/orders`, `/dashboard/admin/orders/64b000000000000000000001`, `/dashboard/admin/transactions`, `/dashboard/admin/reviews` | all `200` with no error markers; temporary server stopped and port 3100 verified clear |

**Not yet verified:** interactive browser/UI flows (forms, inline confirmations, notification dropdown/mobile panel, toasts, responsive layout), real MongoDB integration for M7 server services, real hosted SSLCommerz refund approval/rejection through the Admin UI, real Resend email delivery, and client automated tests (no test runner configured).

### Commits (granular M7)

- **Server (6 commits already on `main`, total 22):** `0ad8a71` `feat(notifications): add persistent notification list and read APIs`; `9909718` `feat(orders): add admin lookups for buyer orders and seller sales`; `a300314` `feat(sellers): add admin seller directory, suspension, and overview APIs`; `65ab11e` `feat(users): add admin user governance, ban, and seller promotion APIs`; `cedebb0` `feat(payments): add user payment history and admin transaction ledger APIs`; `dc8fb33` `chore(m7): mount governance and ledger routes, add indexes and tests`.
- **Client (5 code commits + this docs commit, total 30):** `e72f893` `feat(admin): add M7 types, services, validation schemas and date helpers`; `6dd935c` `feat(notifications): add notification hook and navbar notification bell`; `57fc196` `feat(admin): add user governance page and admin dashboard links`; `3041676` `feat(sellers): add seller directory, suspension controls and nullable NID display`; `21fe775` `feat(admin): add orders, transactions and review moderation pages`; plus this docs entry. Running client total: **30 commits** (>=20 requirement met); server **22 commits** (>=12 requirement met).

### Known limitations / follow-ups

- **Manual browser verification pending:** M7 Admin pages, notification bell dropdown/mobile panel, inline confirmations, filters, and responsive behavior need manual/interactive verification.
- **M7 real-DB integration pending:** server unit/validation/401 coverage passes, but real MongoDB service integration for notifications, governance, promotion, seller overview, transactions, and review deletion should be run once a local MongoDB instance is available.
- **Real refund sandbox confirmation pending:** approve/reject refund UI is implemented with gateway-first messaging and safe `502` handling, but a real SSLCommerz sandbox refund through the Admin UI has not been executed.
- **Email:** real Resend contact delivery remains blocked on a working `RESEND_API_KEY`.
- **Client tests:** no client test runner is installed; coverage is via static checks, production build, and route reachability.
- **Deferred to M8:** AI assistant features and aggregation analytics charts.
- **Pre-existing mojibake:** older client files still contain encoding artifacts noted above; no unrelated cleanup was done.

---

## 2026-12-27 — Milestone M6: Fulfillment, Escrow, Refunds & Reviews (Client FE-012)

**Status:** Implemented and verified with client static checks (`npm run lint`, `npx tsc --noEmit`), a production build, and temporary production route reachability checks. The M6 server counterpart was already implemented, committed, and verified in `bechedaw-server` (`npm run typecheck`, `npm run build`, `npm test -- --run`: 10 files / 83 tests passed; temporary real-DB service integration script: 235 assertions passed against a throwaway database that was dropped afterwards).
**Not yet verified:** interactive browser/UI flows (no browser automation dependency installed; manual responsive UI review pending), a real hosted SSLCommerz sandbox Refund API approval end-to-end (no Admin refund UI exists yet; the M6 server integration verification used mocked gateway success/failure/throw responses plus real refund-response parsing, and no live refund was issued), and real Resend contact email delivery (still requires a working `RESEND_API_KEY`).

### Scope delivered

| Area | Server (`bechedaw-server`, already committed) | Client (`bechedaw-client`) |
| :--- | :--- | :--- |
| Shared types, API services & validation (`FR-041`–`FR-051`) | Order/review DTOs, validation schemas, gateway refund adapter, safe payment summary. | `src/types/index.ts` adds `OrderStatus`, `PaymentStatus`, `EscrowStatus`, `RefundRequestStatus`, `OrderRefundRequest`, `OrderAdminOverride`, `OrderBuyerSummary`, `OrderSellerSummary`, `PaymentSummary`, `OrderItemSnapshot`, full `Order`, and optional safe review enrichment (`reviewer`, `listing`, `orderNumber`). `src/services/orders.ts` wraps `GET /api/v1/orders/my-purchases`, `my-sales`, `:id`, `PATCH :id/ship`, `:id/seller-deliver`, `:id/buyer-deliver`, `POST :id/refund-request`. `src/services/reviews.ts` adds `POST /api/v1/reviews` and `GET /api/v1/reviews/my-reviews` alongside existing testimonials. Zod schemas mirror server limits (`shipOrderSchema` optional trimmed courier/tracking max 100; `refundRequestSchema` trimmed reason 1–1000; `reviewSchema` integer rating 1–5 and trimmed comment 1–1000). |
| Buyer orders (`FR-041`) | `GET /api/v1/orders/my-purchases` scoped to `buyerId` with status filter/pagination; IDOR-safe `GET /api/v1/orders/:id` for buyer/seller/admin. | `/dashboard/user/orders` (User/Seller) lists purchases with status filters, pagination, loading skeleton, error retry, empty states, and item snapshot cards showing BDT total, order/payment/escrow/refund badges, counterparty name, shipping city/address, next-step hint, and detail link. `/dashboard/user/orders/[id]` (Suspense-wrapped route, `RequireAuth` user/seller) loads the order and shows item snapshot, totals, seller panel commission/payout, timeline, shipping address, dispatch/courier/tracking, both delivery confirmation states, refund/dispute details (request reason, admin note, gateway refund reference, override audit), and safe payment/escrow summary. |
| Seller sales & delivery (`FR-042`–`FR-046`) | `GET /api/v1/orders/my-sales` (approved seller), `PATCH :id/ship`, `:id/seller-deliver`, `:id/buyer-deliver` with server-side dual-delivery transition and escrow release. | `/dashboard/seller/sales` and `/dashboard/seller/sales/[id]` (`RequireAuth` seller + approved seller). Sales detail renders the seller view: buyer name, shipping address, seller payout/commission, and seller actions. "Mark as shipped" inline panel collects optional courier name/tracking number; "Shipped and Delivered" uses an inline confirmation panel (no modal dependency). Seller delivery confirmation is paused with an explanation while a refund request is pending or after completion/refund; already-confirmed state shows timestamp. `/dashboard/seller/purchases` (approved seller) lists the seller's own purchases via the shared buyer orders list and links to `/dashboard/user/orders/[id]`. |
| Buyer receipt confirmation & refund requests (`FR-047`–`FR-049`) | `PATCH :id/buyer-deliver` with idempotent dual confirmation, refund-request creation (`POST :id/refund-request`, 200 per API spec §6), and Admin refund decision (`PATCH /api/v1/admin/orders/:id/refund-decision`) calling the SSLCommerz Refund API before DB mutation. | Buyer detail shows "Received / Delivered" inline confirmation; when both confirmations exist the order completes and escrow releases. The confirmation shows its recorded timestamp and is blocked while a refund request is pending. "Request a refund" inline form (validated reason) is offered only when the buyer owns the order, status is `confirmed`/`shipped`/`delivered`, payment/escrow are paid/held, and no pending/approved request exists. Pending state shows an admin-review notice and pauses both parties' delivery confirmations; resolved requests display status, admin note, gateway refund reference, refund date, and any admin override audit. Actions update local state only from the returned `Order` DTO; server field errors map back to the form or show inline alert + toast. |
| Reviews & trust (`FR-050`, `FR-051`) | `POST /api/v1/reviews` (buyer-only, `completed` order, unique per order, recalcs seller `ratingAverage`/`ratingCount` in one transaction), `GET /api/v1/reviews/my-reviews` (safe listing/orderNumber enrichment), public seller reviews, testimonials, Admin list/delete moderation endpoints. | On completed buyer orders, `/dashboard/user/orders/[id]` renders "Leave a review": 1–5 star selector (keyboard/radiogroup), comment textarea, client validation, server field/error mapping, duplicate `409 REVIEW_ALREADY_EXISTS` message, and toast on success. If the buyer already reviewed the order, the published review card is shown instead of the form. `/dashboard/user/reviews` (User/Seller) lists the buyer's reviews with pagination, loading skeleton, error retry, empty state, listing image/title link, order number, order detail link, and review stars. |
| Dashboards, navigation & result-page wiring | Admin order/refund/review APIs are in place; Admin pages remain M7 scope. | Buyer dashboard orders card now links to `/dashboard/user/orders` and shows the live purchase count (with error/loading states), with My orders/My reviews quick actions. Seller dashboard fetches live sales total and links the Sales stat and "Sales and delivery"/"My purchases" cards to real routes. Admin dashboard's "Orders & transactions" card now states the pages (including reviews moderation) are deferred to Milestone 7. Navbar desktop + mobile menus show My Sales/My Purchases for sellers and My Reviews for user/seller; My Orders/Wishlist remain. `/checkout/success` primary action now deep-links to `/dashboard/user/orders/[id]` (validated ObjectId) with All my orders as secondary. |

### Key implementation details

**Client**
- `src/components/orders/OrderBadges.tsx`: shared status/payment/escrow/refund pill badges with accessible icons; `src/components/orders/OrderTimeline.tsx`: presentation-only derivation from order timestamps/flags/status/adminOverride/refund state; `src/components/orders/OrderCard.tsx`: buyer/seller perspective next-step summary; `src/components/orders/OrdersListView.tsx`: shared paginated/filterable list for purchases and sales with race-guarded fetches; `src/components/orders/OrderActionsPanel.tsx`: inline ship/confirm/refund action panels with `ApiClientError` field mapping; `src/components/orders/OrderDetailView.tsx`: route wrapper + detail layout with ownership-derived buyer/seller views and unauthorized/not-found/error states.
- `src/components/reviews/ReviewStars.tsx`, `ReviewForm.tsx` (React Hook Form + Zod resolver, `useWatch`), `OrderReviewSection.tsx`, `MyReviewsView.tsx`.
- Pages: `src/app/dashboard/user/orders/page.tsx` (replaced placeholder), `src/app/dashboard/user/orders/[id]/page.tsx`, `src/app/dashboard/user/reviews/page.tsx`, `src/app/dashboard/seller/sales/page.tsx`, `src/app/dashboard/seller/sales/[id]/page.tsx`, `src/app/dashboard/seller/purchases/page.tsx`.
- Wiring: `src/app/dashboard/user/page.tsx`, `src/app/dashboard/seller/page.tsx`, `src/app/dashboard/admin/page.tsx`, `src/components/layout/Navbar.tsx`, `src/components/checkout/CheckoutResultViews.tsx`.

### Technical decisions recorded

1. **Refund eligibility follows API spec §6 and the verified Refund API flow (breakpoint resolution):** buyer refund requests are allowed on `confirmed`, `shipped`, or `delivered` orders; Admin approval calls the SSLCommerz Refund API first and only marks order/payment `refunded` after verified gateway success; gateway failure returns `502` with no DB mutation (Admin retry later). This supersedes the inconsistent SRS wording in FR-047 (which limits refund requests to `confirmed`/`shipped`) and FR-048's mention of a `cancelled` order outcome; no `cancelled` order state is produced by this flow. The client mirrors these eligible statuses and pauses delivery confirmations while a refund request is pending.
2. **Admin M6 UI deferred to M7 (breakpoint 2):** the M6 server admin order/refund/review APIs exist, but Admin `/orders`, `/transactions`, and `/reviews` pages and Admin actions are deferred to M7 per the approved roadmap boundary. No unused admin client services were added; the Admin dashboard card now clearly states the M7 deferral instead of claiming completion in M6.
3. **Server remains authoritative for transitions, eligibility, and duplicate rules:** the client does not compute escrow release, completion, refund eligibility, or trust scores; it sends only schema-validated action payloads and replaces local order state with the returned DTO. Timeline/status presentation is derived from server DTO fields. Review form duplicate handling relies on server `completed`/ownership/uniqueness enforcement (one review per order, seller trust score recalculated server-side).
4. **Privacy-preserving rendering:** order views render only safe DTO fields (buyer name for sellers; seller business/name/trust stats for buyers; shipping address only for the owning order parties; safe payment summary with gateway refund reference but no gateway secrets/payloads). Review views show public-safe reviewer/listing enrichment only where provided.
5. **No new client dependencies / no modal library:** inline confirmation panels follow the existing seller listings confirmation pattern; validation uses existing Zod + React Hook Form; icons use existing lucide-react; toasts use existing sonner.
6. **Order detail route hardening:** dynamic routes use Suspense wrappers + `useParams` validation; order fetch shows safe 404/403/429/5xx states; `/checkout/success` only deep-links after validating the `orderId` format and the detail page still enforces server-side auth/ownership.

### Documentation discrepancies & observations

- `AGENTS.md` references `docs/10-progress-log.md` and `docs/09-technical-decisions.md`, which do not exist; this `docs/progress-log.md` remains the actual progress/decision record (unchanged from M1 note).
- **SRS vs API spec refund rules:** SRS FR-047 states refund requests for `confirmed`/`shipped` orders and FR-048 describes a `cancelled` outcome; API spec §6 and FR-049 describe `confirmed`/`shipped`/`delivered` request eligibility with SSLCommerz Refund API approval and `refunded` outcome. Resolved in favor of API spec §6 (see decision 1).
- **SRS/API spec Admin pages in M6 vs roadmap boundary:** user flows §11 describes Admin `/orders` and `/reviews` pages; per breakpoint 2 these pages are deferred to M7 along with Admin governance. M6 provides the server APIs and buyer/seller UIs only.
- **API spec §7 payment history/admin transactions:** still deferred to M7 (unchanged from M5).
- `docs/api_specification.md` sign-up status codes (`201`/`409`) vs Better Auth behavior (`200`/`422`) remains an unchanged M1 observation.
- **Existing review detection limitation:** `OrderReviewSection` checks the buyer's first 50 `my-reviews` to decide whether to show an existing review. A buyer with more than 50 reviews may not see an older review card and could see the form again; the server still rejects the duplicate with `409 REVIEW_ALREADY_EXISTS`, which the client displays as an inline error. A server-side `orderId` filter (or paginated search) is a possible follow-up; no data integrity issue exists.

### Files changed / added

**Server (`F:\assignment\bechedaw\bechedaw-server`)** — already committed in M6 server commits:
- `046dda1`: modified `src/config/sslcommerz.ts`, added `src/modules/payments/dto.ts`, modified `src/modules/payments/{repository,types}.ts`, modified `src/types/sslcommerz-lts.d.ts`
- `7dbfe3f`: added `src/modules/orders/{controller,repository,routes,service,transitions,types,validation}.ts`
- `299acbb`: modified `src/app.ts`, `src/modules/reviews/{controller,repository,routes,service,types,validation}.ts`, modified `src/modules/users/repository.ts`
- `2f5def6`: added `tests/m6.test.ts`

**Client (`F:\assignment\bechedaw\bechedaw-client`)**
- Modified: `src/types/index.ts`, `src/services/reviews.ts`, `src/components/checkout/CheckoutResultViews.tsx`, `src/components/layout/Navbar.tsx`, `src/app/dashboard/user/page.tsx`, `src/app/dashboard/seller/page.tsx`, `src/app/dashboard/admin/page.tsx`, `src/app/dashboard/user/orders/page.tsx`
- Added: `src/services/orders.ts`, `src/schemas/orders.ts`, `src/schemas/reviews.ts`, `src/components/orders/{OrderBadges,OrderTimeline,OrderCard,OrdersListView,OrderActionsPanel,OrderDetailView}.tsx`, `src/components/reviews/{ReviewStars,ReviewForm,OrderReviewSection,MyReviewsView}.tsx`, `src/app/dashboard/user/orders/[id]/page.tsx`, `src/app/dashboard/user/reviews/page.tsx`, `src/app/dashboard/seller/sales/page.tsx`, `src/app/dashboard/seller/sales/[id]/page.tsx`, `src/app/dashboard/seller/purchases/page.tsx`

### Verification

| Check | Command | Result |
| :--- | :--- | :--- |
| Server M6 (already committed) | `npm run typecheck`, `npm run build`, `npm test -- --run` (in `bechedaw-server`) | pass; 10 test files / 83 tests passed |
| Server M6 service integration | Temporary `_m6-smoke.ts` against throwaway DB (dropped afterwards; gateway monkeypatched for success/failure/throw) | pass; 235 assertions |
| Client lint | `npm run lint` | pass; 0 errors, 0 warnings |
| Client typecheck | `npx tsc --noEmit` | pass |
| Client production build | `npm run build` | pass; 39 static/partial routes compiled, including new `/dashboard/user/orders/[id]`, `/dashboard/user/reviews`, `/dashboard/seller/sales`, `/dashboard/seller/sales/[id]`, `/dashboard/seller/purchases` |
| Client route reachability | temporary `next start -p 3100` + HTTP GET `/dashboard/user/orders`, `/dashboard/user/orders/000000000000000000000000`, `/dashboard/user/reviews`, `/dashboard/seller/sales`, `/dashboard/seller/sales/000000000000000000000000`, `/dashboard/seller/purchases`, `/dashboard/user`, `/dashboard/seller`, `/dashboard/admin` | all `200`; temporary server stopped afterwards |

**Not yet verified:** interactive browser/UI flows (forms, inline confirmations, responsive mobile layout, toasts), real hosted SSLCommerz Refund API approval/refund end-to-end, Admin order/refund/review pages (deferred to M7), real email delivery, and client automated tests (no test runner configured).

### Commits (granular M6)

- **Server (4 commits already on `main`, total 16):** `046dda1` `feat(payments): add SSLCommerz refund adapter and safe payment summary`; `7dbfe3f` `feat(orders): add lifecycle, dual delivery, refunds and admin override`; `299acbb` `feat(reviews): add verified order reviews, seller trust scores and admin moderation`; `2f5def6` `test(m6): cover order validation, dual delivery, refunds and reviews`.
- **Client (4 code commits + this docs commit, total 24):** `8912e2f` `feat(orders): add order and review types, services and validation schemas`; `2805215` `feat(orders): add order cards, timeline, actions and review components`; `ff540c2` `feat(orders): add buyer orders, seller sales, reviews pages and success order link`; `a07db5f` `feat(dashboard): wire order and review links, live counts and M7 admin deferral`; plus this docs entry. Running client total: **24 commits** (≥20 requirement met).

### Known limitations / follow-ups

- **Manual browser verification pending:** order flows, forms, inline confirmation panels, review submission, and mobile responsiveness need manual/interactive verification.
- **Real refund sandbox confirmation pending:** client has no Admin refund UI in M6; server integration coverage uses mocked gateway success/failure/throw responses plus real response parsing. A real SSLCommerz sandbox refund approval should be confirmed manually with Admin tooling in M7.
- **Admin UI deferred to M7:** `/dashboard/admin/orders`, `/dashboard/admin/transactions`, `/dashboard/admin/reviews`, governance, and analytics dashboards remain M7–M8 scope.
- **Notifications UI deferred to M7:** M6 server creates persistent notifications for order/refund events, but the notification bell/list UI remains outside M6.
- **Email:** real Resend contact delivery remains blocked on a working `RESEND_API_KEY`.
- **Client tests:** no client test runner is installed; coverage is via schema parity with server validation, static checks, and production build.
- **Review existing-state lookup:** first 50 `my-reviews` check with server `409` fallback as noted above.

---

## 2026-12-25 — Milestone M5: SSLCommerz Checkout, 15-Minute Lock & Verified Order Creation

**Status:** Implemented and verified with server unit tests, a real-database integration test against a mocked SSLCommerz Validation API, a live API smoke test against a dedicated throwaway database (`bechedaw-m5-smoke`, dropped afterwards), client static checks/production build, and a production server route reachability check.
**Not yet verified:** interactive browser/UI flows (no browser automation dependency installed; manual responsive UI review pending), a real hosted SSLCommerz sandbox payment completed by hand (the live smoke test confirms real sandbox session creation and rejects spoofed/invalid callbacks; completing the hosted checkout form requires an interactive browser), and real Resend contact email delivery (still requires a working `RESEND_API_KEY`).

### Scope delivered

| Area | Server (`bechedaw-server`) | Client (`bechedaw-client`) |
| :--- | :--- | :--- |
| Checkout Initiate (`FR-034`–`FR-036`, `BR-008`, `VAL-006`) | `POST /api/v1/payments/checkout/initiate` (`verifyJwt` + active user + role `user`/`seller`). Validates `listingId` and `shippingAddress` (`recipientName`, BD mobile `phone`, `address`, `city`); non-strict top-level Zod schema strips client-supplied `amount`/`price`/`total_amount` fields. Rejects own listing (`400 CANNOT_BUY_OWN_LISTING`), non-public/missing listings (`404 LISTING_NOT_FOUND`), sold/out-of-stock/inactive listings (`409 LISTING_UNAVAILABLE`), active reservations by another buyer (`409 LISTING_RESERVED`). Atomically acquires a 15-minute lock (`reservedBy`/`reservedUntil`) and inserts a `pending` payment intent (`TXN-<ObjectId hex>`, DB price, `currency: "BDT"`, `method: "sslcommerz"`, shipping snapshot) inside a transaction; then initializes the SSLCommerz session. Gateway init failure marks payment `failed` and releases its own lock, returning a safe `502`/`503`. Returns `201 { paymentUrl, transactionId, amount, currency: "BDT", expiresAt }`. Expired locks are taken over. | `/checkout/[listingId]` under `RequireAuth` (`user`/`seller` only); loads live listing detail (authoritative BDT price, seller, category, location, condition) with loading skeleton/retry/not-found states; shows own-listing, sold, and unavailable states without a payment form. Shipping form uses RHF + Zod (`checkoutSchema`, mirrored BD phone rule), prefilled from the live profile where available, maps server field errors, shows friendly inline/toast messages for reserved/unavailable/own-listing/gateway errors, and redirects the browser to the returned SSLCommerz `paymentUrl` with lock/escrow explanations. Never sends or displays a client-calculated price. |
| SSLCommerz Callbacks (`FR-037`–`FR-039`, `AC-005`) | `POST /api/v1/payments/sslcommerz/{success,fail,cancel,ipn}` gateway-facing routes (no JWT). `success`: malformed payload redirects `302` to `/checkout/fail`; callback amount must strictly match the pending payment's DB amount; calls the SSLCommerz Validation API server-side; accepts only `VALID`/`VALIDATED` with matching `tran_id`, `BDT` currency, matching amount and (when returned) matching `val_id`. Rejections log a warning, mutate nothing and redirect `302` to `/checkout/fail` with safe reasons. `ipn`: same verification/finalization, `200 { received: true }` on success, `400 PAYMENT_VERIFICATION_FAILED` for invalid/unknown/non-pending. `fail`/`cancel`: validate `tran_id`; unknown `tran_id` → `404 PAYMENT_NOT_FOUND`; pending payments are conditionally marked `failed`/`cancelled` and their own lock is released in a transaction; already-paid payments redirect to success and are never downgraded; redirects `302` to frontend `/checkout/fail` or `/checkout/cancel`. Unknown success `tran_id` redirects to fail with `unknown_transaction`. | Shared `/checkout` layout (Navbar/Footer). `/checkout/success` displays confirmation, order/transaction reference, `Paid`/`Confirmed`/`Held` badges, next steps, and links to My Orders/Browse; missing order reference shows a safe "couldn't find an order reference" state. `/checkout/fail` maps redirect reasons (`payment_failed`, `verification_failed`, `invalid_callback`, `unknown_transaction`, `amount_mismatch`, `payment_not_completed`, `verification_unavailable`, `processing_error`, `order_missing`) to friendly guidance and support references, with retry/listings links. `/checkout/cancel` explains cancellation, lock release, and retry. Status views render safely without authentication and treat query params as display-only references. |
| Verified Order Creation (`FR-038`, `FR-039`) | On verified payment, a MongoDB transaction re-fetches the payment, conditionally marks it `paid` (storing `gatewayValId`, `gatewayBankTranId`, and a whitelisted/sanitized gateway response without secrets or card numbers), consumes listing stock (`$inc quantity: -1`, clears lock, marks `sold` when quantity reaches 0), and inserts the order (`orderNumber` `BCH-<UTC year>-<8 hex>`, item/shipping snapshots, `amount`, `currency: "BDT"`, 0% commission from env, `status: "confirmed"`, `paymentStatus: "paid"`, `escrowStatus: "held"`, both delivery confirmations `false`, `refundRequest: { status: "none" }`). Creates persistent notifications for buyer (`payment_success`) and seller (`order_placed`) in the same transaction. Duplicate/concurrent callbacks return the existing order (`alreadyProcessed`) and never create extra orders/notifications. Listing unavailable at finalization aborts the transaction; no half-written paid-without-order state remains. | `/checkout/success`, `/checkout/fail`, `/checkout/cancel` pages with route metadata and Suspense fallbacks. |
| Buy Now Wiring & Placeholder Cleanup | — | `ListingDetailView` Buy Now now routes guests to `/login?redirect=/checkout/[listingId]` (preserving the checkout target through login/register) and authenticated buyers to `/checkout/[listingId]`; keeps disabled states/copy for owner, sold, unavailable, and admin; removes the M5 placeholder toast. `/dashboard/user/orders` placeholder copy/test spinner replaced with accurate empty-state copy and Browse/Home links. |
| Tests | New `tests/m5.test.ts` (validation/stripping, BD phone formats, callback schemas, amount parsing, Validation API checks, sanitizer whitelist, frontend redirect URL encoding). | No client test runner installed; lint, `tsc`, and production build cover static/type integrity. |

### Key implementation details

**Server**
- `src/config/sslcommerz.ts` + `src/types/sslcommerz-lts.d.ts`: isolated `sslcommerz-lts` adapter (`initiateSslcommerzSession`, `validateSslcommerzTransaction`) with 15s timeout, `https` `*.sslcommerz.com` gateway URL validation, safe `503 PAYMENT_GATEWAY_NOT_CONFIGURED` / `502 PAYMENT_GATEWAY_ERROR` mapping, no secret logging.
- `src/modules/payments/validation.ts`, `types.ts`, `verification.ts`, `repository.ts`, `service.ts`, `controller.ts`, `routes.ts`: checkout, callback, verification, persistence, and DTO/Document types. Addresses come from `env.BACKEND_URL` and redirects to `env.FRONTEND_URL` with encoded query params (no open redirects).
- `src/modules/listings/repository.ts`: added `acquireListingCheckoutLock`, `releaseListingCheckoutLock`, `consumeListingForVerifiedOrder`; `findCategoriesByIds` accepts an optional session so order category snapshots are created inside the finalization transaction.
- `src/app.ts`: mounted `paymentsRouter` at `/api/v1/payments`.
- Callback controller catches unexpected success-processing errors and still redirects `302` to the fail page rather than leaking JSON/stack traces; IPN errors propagate through the central error handler.

**Client**
- `src/schemas/checkout.ts`: Zod shipping schema (name/address/city lengths + BD phone regex matching the server).
- `src/services/payments.ts`, `src/types/index.ts`: typed `initiateCheckout` client and `ShippingAddress`/`CheckoutSession` types.
- `src/components/checkout/CheckoutView.tsx`: invoice-style checkout with order summary, RHF shipping form, lock/escrow/pricing notes, server error mapping, and SSLCommerz redirect.
- `src/components/checkout/CheckoutResultCard.tsx`, `CheckoutResultViews.tsx`: shared result shell plus success/fail/cancel views with reason mapping and validated listing links.
- `src/app/checkout/{layout.tsx,[listingId]/page.tsx,success/page.tsx,fail/page.tsx,cancel/page.tsx}`: public-shell layout, metadata, Suspense boundaries.
- `src/components/listings/ListingDetailView.tsx`, `src/app/dashboard/user/orders/page.tsx`: Buy Now integration and placeholder cleanup.

### Technical decisions recorded

1. **Server-authoritative pricing and locking:** checkout accepts only `listingId` + `shippingAddress`; any client price/amount/currency fields are stripped and ignored. The payment intent, lock check, and price snapshot use the live MongoDB listing record; the lock is atomically acquired and released only for the owning buyer.
2. **Gateway verification is mandatory and strict:** a successful callback or IPN is trusted only after the SSLCommerz Validation API returns `VALID`/`VALIDATED` with matching `tran_id`, `currency === "BDT"`, amount matching both the callback amount and the stored payment amount, and matching `val_id` when present. Stored gateway responses are whitelisted (`sanitizeGatewayResponse`) to avoid persisting secrets/card data.
3. **Idempotent, atomic finalization:** paid payments with an existing order are returned without mutation; order creation, stock consumption, lock clearing, payment status update, and buyer/seller notifications happen in one transaction with unique indexes on `payments.transactionId`, `orders.paymentId`, and `orders.orderNumber`. Concurrent/replayed callbacks create exactly one order and notification pair.
4. **Failure semantics:** fail/cancel callbacks never downgrade a paid payment; pending payments become `failed`/`cancelled` and release the lock. Invalid/tampered success/IPN requests create no order and leave payment/listing state unchanged. If the gateway validation service is unavailable, no order is created and the buyer is told to avoid paying again before contacting support.
5. **Deferred to M7 — payment history/admin transaction endpoints:** `GET /api/v1/payments/my-history` and `GET /api/v1/admin/transactions` (FR-040 dashboards) are listed in `api_specification.md` §7 but belong to the M7 dashboards/transactions UI scope; BE-012 and FE-011 cover checkout/callbacks only. Their validation schemas and DTOs were intentionally not shipped in M5 and are deferred to M7. This is recorded here rather than silently ignored.
6. **Status pages are display-only references:** until the M6 Orders module provides order lookup, `/checkout/success` and the fail/cancel pages display verified redirect query parameters (order/transaction references and reason) without claiming to query an order; no state changes happen client-side, and no order API contract was invented. Manual URL tampering only changes what a user sees locally, never server data.
7. **Scope boundaries:** seller shipping/dual delivery confirmation, escrow release, admin override, SSLCommerz Refund API, reviews, full order-management UIs, notification UI, and analytics remain M6–M8. Admin accounts cannot initiate checkout (`403 FORBIDDEN`); sellers may buy other sellers' listings but not their own.

### Files changed / added

**Server (`F:\assignment\bechedaw\bechedaw-server`)**
- Modified: `src/app.ts`, `src/modules/listings/repository.ts`
- Added: `src/config/sslcommerz.ts`, `src/types/sslcommerz-lts.d.ts`, `src/modules/payments/{validation,types,verification,repository,service,controller,routes}.ts`, `tests/m5.test.ts`

**Client (`F:\assignment\bechedaw\bechedaw-client`)**
- Modified: `src/types/index.ts`, `src/components/listings/ListingDetailView.tsx`, `src/app/dashboard/user/orders/page.tsx`
- Added: `src/schemas/checkout.ts`, `src/services/payments.ts`, `src/components/checkout/{CheckoutView,CheckoutResultCard,CheckoutResultViews}.tsx`, `src/app/checkout/{layout.tsx,[listingId]/page.tsx,success/page.tsx,fail/page.tsx,cancel/page.tsx}`

### Verification

| Check | Command | Result |
| :--- | :--- | :--- |
| Server typecheck | `npm run typecheck` (in `bechedaw-server`) | ✅ pass |
| Server tests | `npm test` | ✅ 9 files, 69 tests passed (existing 8 files/59 tests + new `m5.test.ts`/10 tests) |
| Server build | `npm run build` | ✅ pass |
| Live M5 API smoke | Temporary `tmp-m5-smoke.mjs` ran server on port 5055 with `MONGODB_DB_NAME=bechedaw-m5-smoke`, `BACKEND_URL=http://localhost:5055` (real SSLCommerz sandbox init, real MongoDB transactions, 74 assertions): auth/RBAC/own/admin/unapproved/sold guards; authoritative DB price despite tampered fields; 15-min lock metadata; second buyer `409 LISTING_RESERVED`; fail/cancel release locks and idempotent replays; concurrent qty-1 race produced exactly one `201` and one `409`; tampered amount/fake `val_id` callbacks redirected to fail/IPN `400` with zero orders/state change; unknown transactions `404` (fail/cancel/success redirect); expired lock takeover; zero orders created without verified payment. Temp DB dropped and script removed. | ✅ 74/74 assertions passed |
| Mocked gateway real-DB integration test | Temporary `tests/__m5_integration.test.ts` (removed after run; `validateSslcommerzTransaction` mocked, real MongoDB transactions/indexes): verified success created exactly one paid payment + confirmed order (snapshots, 0% commission, escrow held, listing sold, both notifications) and replayed success/IPN idempotently; two concurrent verified callbacks deduped to one order/notification pair; tampered/invalid success & IPN created no orders/notifications and left state unchanged; fail/cancel handling, unknown `tran_id` `404`, paid payment never downgraded; unavailable listing finalization aborted the transaction (payment stayed `pending`, no order/notification). | ✅ 5/5 tests passed |
| Client lint | `npm run lint` (in `bechedaw-client`) | ✅ 0 errors, 0 warnings |
| Client typecheck | `npx tsc --noEmit` | ✅ pass |
| Client production build | `npm run build` | ✅ pass, 34 routes (added `/checkout/[listingId]`, `/checkout/success`, `/checkout/fail`, `/checkout/cancel`) |
| Client route reachability | `next start -p 3099` + HTTP GET for all four checkout routes (with query params), `/dashboard/user/orders`, `/listings/[id]`, `/` | ✅ all `200` (temporary production server stopped afterwards) |

### Commits (granular M5)

- **Server (3):** `107a234` `feat(config): add SSLCommerz gateway adapter with validation and timeouts`; `6946071` `feat(payments): add checkout lock, verified callbacks and idempotent order creation`; `f8443b9` `test(m5): cover checkout validation, gateway verification and redirect rules`. Running server total: **12 commits** (≥12 requirement met).
- **Client (3 code + this docs commit):** `5028a8b` `feat(payments): add checkout API client, schema and shared types`; `5c24e23` `feat(checkout): add checkout page and SSLCommerz result pages`; `5e566ea` `feat(listings): wire Buy Now to checkout and refresh orders placeholder`; plus this docs entry. Running client total: **19 commits** after this entry (M5 roadmap target ≥15 met; final ≥20 will be reached in M6+).

### Known limitations / follow-ups

- **Manual sandbox checkout still required:** the hosted SSLCommerz checkout page (card/mobile banking flow) needs an interactive browser, which was not added as a dependency. Real init returns a valid sandbox `GatewayPageURL`; success finalization was covered via mocked Validation API on real DB, and tampered/fake validation IDs against the live sandbox API were rejected without creating orders.
- **M6:** Orders module (buyer/seller order pages, shipping/delivery dual confirmation, escrow release, reviews, admin override/refund) will also provide the order-details target for success notifications.
- **M7:** `GET /api/v1/payments/my-history`, `GET /api/v1/admin/transactions`, payment/transaction dashboards, notification UI, and admin governance remain deferred as above.
- **Email:** real Resend contact delivery remains blocked on a working `RESEND_API_KEY`.
- **Client tests:** no client test runner is installed; coverage for client forms is via Zod/schema parity with server tests, static checks, and build.

---

## 2026-12-23 — Milestone M4: Discovery, Listing Details, Wishlist & Home Storefront

**Status:** Implemented and verified with server unit tests, client static checks/build, and a live API smoke test against a dedicated throwaway database (`bechedaw-m4-smoke`, dropped afterwards).
**Not yet verified:** interactive browser flows (no browser automation dependency installed; manual UI verification pending), real Resend email delivery (still requires a working `RESEND_API_KEY`), and checkout/payment behavior (deferred to M5).

### Scope delivered

| Area | Server (`bechedaw-server`) | Client (`bechedaw-client`) |
| :--- | :--- | :--- |
| Home Page (`FR-003`) | Reuses public categories (`GET /api/v1/categories`), featured listings (`GET /api/v1/listings/featured`), and new public testimonials (`GET /api/v1/reviews/testimonials`) | Dynamic Hero with “Start Selling” / “Explore Listings” CTAs and marketplace snapshot; `FeaturedListings` skeleton/empty/error; 4-step “How Bechedaw.com works”; `PopularCategories` API-backed cards with skeleton/empty/error and category links; “Why choose Bechedaw.com?” highlights; `Testimonials` API-backed 4–5 star feed with skeleton/empty/error; seller CTA banner; smooth scrolling (`scroll-smooth`), hover motion, and Framer Motion scroll reveals with reduced-motion fallback |
| Listing Details (`FR-027`, `FR-032`, `FR-033`) | Uses existing `GET /api/v1/listings/:id` (optional JWT; owner/admin visibility bypass, non-public `404`) and `POST /api/v1/listings/:id/view` (session-header dedupe, owner excluded) | `/listings/[id]` page (Suspense-wrapped client view) with loading skeleton, not-found/error states, image gallery/thumbnails, title, description, BDT price, condition badge, category link, location, quantity, listed date, view count, seller card with business details and trust score (rating average + review count), featured/condition badges; view POST wired once per tab session; disabled Buy Now states for sold, unavailable, own listing, and admin; guest CTA routes to login (no M5 checkout contract invented); wishlist toggle for public listings |
| Wishlist (`FR-033`) | `GET /api/v1/users/me/wishlist` now filters saved items with full BR-001 public visibility (approved + active + not deleted + approved/active seller not suspended/banned + active category); `GET /api/v1/users/me` `wishlistCount` and POST/DELETE wishlist responses return counts of visible saved listings | Root `WishlistProvider` loads saved ids via paginated wishlist API, exposes saved/pending state and live visible count, optimistic add/remove with rollback + toasts, guest sign-in prompt, user/seller-only controls (hidden for admin); `WishlistToggleButton` on listing cards (icon) and detail page (full); `/dashboard/user/wishlist` buyer/seller page with paginated saved cards, loading skeleton, error retry, empty state, remove action and details links; Navbar desktop/mobile “My Wishlist” links; buyer dashboard overview shows live count and quick-action links; “arrives in Milestone 4” placeholder removed |
| Public card linking | — | `ListingCard` now links to `/listings/[id]` while keeping the card accessible, shows condition/featured badges, seller trust score, and wishlist toggle; browse and featured sections now navigate to the real detail route |
| Homepage testimonials API | `GET /api/v1/reviews/testimonials` public endpoint (query `limit` default 6, min 1, max 12; filters `rating >= 4`, newest first; returns safe `ReviewDto[]`) | `fetchTestimonials(limit)` typed service; displays 4–5 star comments with “Verified buyer” + date (API returns `reviewerId` only, no name/avatar join was invented) |
| Tests | New `tests/m4.test.ts` covering wishlist pagination validation, testimonials validation/DTO, BR-001 visibility matrix and view dedupe key resolution | Static checks + production build; live API smoke covers end-to-end contracts |

### Key implementation details

**Server**
- `src/modules/users/repository.ts`: `findVisibleListingsByIds` now applies full BR-001 visibility via `findActiveSellerIds()` / `findActiveCategoryIds()` (returns `[]` when either list is empty); `addListingToWishlist` / `removeListingFromWishlist` return the user’s saved wishlist ids so services can compute visible counts.
- `src/modules/users/service.ts`: `getOwnProfile`, `updateOwnProfile`, `addWishlistItem` and `removeWishlistItem` report `wishlistCount` using the same visible-listing query as the wishlist list (FR-033 count matches visible saved items). Wishlist add still validates only that the listing id is valid and the listing exists/not deleted (per existing API contract), so a hidden listing can remain saved but is not listed or counted until visible again.
- `src/modules/reviews/{types,repository,validation,service,controller,routes}.ts`: testimonial endpoint (`rating >= 4`, sort `createdAt desc, _id desc`, `limit ≤ 12`, default 6) mounted at `/api/v1/reviews`. Review creation/trust-score recalculation/admin moderation remain M6.
- `src/app.ts`: mounted `/api/v1/reviews`.

**Client**
- `src/lib/api.ts`: added `optionalAuth` option so detail/view requests attach a JWT when a session exists but still work for guests instead of failing with `401` before the request.
- `src/lib/view-session.ts`: per-tab `sessionStorage` UUID (in-memory fallback if storage blocked) sent as `X-View-Session`; keeps server-side view dedupe stable across reloads without exposing the raw header in dedupe keys.
- `src/services/listings.ts`: `fetchListingDetail` now uses `optionalAuth`; new `recordListingView(id)` sends `POST /listings/:id/view` with the session header.
- `src/services/reviews.ts`, `src/types/index.ts`: typed `Review` / `fetchTestimonials`; `ListingDetail` unchanged contract.
- `src/components/wishlist/WishlistProvider.tsx` + root layout wiring: avoids duplicate wishlist fetches/toggles across cards, detail, wishlist page and dashboard overview; roles `user`/`seller` only; admin controls hidden and server still enforces `403`.
- `src/components/listings/ListingDetailView.tsx` + `src/app/(public)/listings/[id]/page.tsx`: request-id/cancellation guarded loading, retry, owner/admin/non-public awareness, best-effort view recording; gallery thumbnails switch selected image; price/condition/category/seller trust score/views shown.
- `src/components/listings/WishlistToggleButton.tsx`: icon and full variants, pressed state, pending spinner, accessible labels, optimistic state via provider.
- `src/components/listings/ListingCard.tsx`: real detail links, wishlist icon toggle, preserved hover/badge behavior.
- `src/components/home/Reveal.tsx`: Framer Motion `whileInView` reveal with `useReducedMotion` fallback (plain wrapper).
- `src/components/home/PopularCategories.tsx`: fetches `fetchCategories(false)`, max 8 cards, skeleton/empty/error with retry, links `/browse?category=<slug>`.
- `src/components/home/Testimonials.tsx`: fetches `fetchTestimonials(6)`, star rating, comment, verified-buyer caption, date; empty/error/skeleton states.
- `src/app/(public)/page.tsx`: rebuilt storefront sections per FR-003 (Hero, Featured, 4-step How It Works, Popular Categories, Why Choose, Testimonials, seller CTA).
- `src/app/dashboard/user/wishlist/page.tsx`: buyer/seller wishlist manager with pagination clamp, remove + profile refresh, empty/skeleton/error states, accessible links/buttons.
- `src/components/layout/Navbar.tsx`: “My Wishlist” in desktop account menu and mobile menu for user/seller.
- `src/app/dashboard/user/page.tsx`: wishlist stat card links to `/dashboard/user/wishlist` and uses live provider count; quick-action “My wishlist” card added; placeholder text removed.

### Technical decisions recorded

1. **Wishlist count consistency:** profile `wishlistCount` and add/remove responses count only publicly visible saved listings, matching what `GET /users/me/wishlist` returns per BR-001. Inactive categories, suspended/banned sellers, and non-approved/non-active listings disappear from the list and count until restored. Saved-but-hidden items remain in `users.wishlist` without inflating the count.
2. **Optional-auth reads:** public detail and view endpoints send the JWT when available (to let owners/admins see non-public listings) but must not turn guests into `401` failures; `optionalAuth` only throws if `authenticated` is true and no token exists and `optionalAuth` is false.
3. **View session key:** client keeps one id per browser tab session and sends `X-View-Session`; server continues to dedupe for 24h in memory by hashed session header (fallbacks: user id, then ip+user-agent hash) and excludes the owner.
4. **Testimonials display:** the public `ReviewDto` exposes `reviewerId` but not reviewer name/avatar; UI labels entries “Verified buyer” and shows date rather than inventing a join or exposing ids. Endpoint returns 4–5 star reviews newest first, matching the API specification.
5. **Buy Now at M4:** button reflects unavailable/sold/owner/admin states and redirects guests to login, but no checkout endpoint or fake order creation was introduced; M5 owns the checkout/payment contract.
6. **Framer Motion scope:** used only for lightweight scroll reveal (`Reveal`) with a reduced-motion fallback; hover/smooth-scroll effects use existing Tailwind/CSS to avoid adding dependencies.
7. **No checkout/order invention:** wishlist and detail pages only rely on existing M1–M3 APIs plus the public testimonials contract; reviews creation, order management, notifications UI and analytics stay in their assigned milestones.

### Files changed / added

**Server (`F:\assignment\bechedaw\bechedaw-server`)**
- Modified: `src/app.ts`, `src/modules/users/repository.ts`, `src/modules/users/service.ts`
- Added: `src/modules/reviews/{types,validation,repository,service,controller,routes}.ts`, `tests/m4.test.ts`

**Client (`F:\assignment\bechedaw\bechedaw-client`)**
- Modified: `src/app/layout.tsx`, `src/app/(public)/page.tsx`, `src/app/dashboard/user/page.tsx`, `src/components/layout/Navbar.tsx`, `src/components/listings/ListingCard.tsx`, `src/lib/api.ts`, `src/services/listings.ts`, `src/types/index.ts`
- Added: `src/components/wishlist/WishlistProvider.tsx`, `src/lib/view-session.ts`, `src/services/reviews.ts`, `src/components/listings/{ListingDetailView,WishlistToggleButton}.tsx`, `src/app/(public)/listings/[id]/page.tsx`, `src/app/dashboard/user/wishlist/page.tsx`, `src/components/home/{Reveal,PopularCategories,Testimonials}.tsx`

### Verification

| Check | Command | Result |
| :--- | :--- | :--- |
| Server typecheck | `npm run typecheck` (in `bechedaw-server`) | ✅ pass |
| Server tests | `npm test` | ✅ 8 files, 59 tests passed (`health`, `validate`, `verifyJwt`, `rbac`, `auth`, `m2`, `m3`, `m4`) |
| Server build | `npm run build` | ✅ pass |
| Client lint | `npm run lint` (in `bechedaw-client`) | ✅ 0 errors, 0 warnings |
| Client typecheck | `npx tsc --noEmit` | ✅ pass |
| Client production build | `npm run build` | ✅ pass, 30 routes generated/prerendered (added `/listings/[id]` Partial Prerender with Suspense, `/dashboard/user/wishlist`) |
| Live M4 smoke test | Temporary `m4-smoke.mjs` ran server on port 5055 with `BACKEND_URL=http://localhost:5055`, `MONGODB_DB_NAME=bechedaw-m4-smoke` (139 assertions), then stopped server and dropped temp DB; script removed | ✅ all assertions passed |

Live smoke coverage:
- Public pagination: 6 approved listings across 3 pages at `limit=2`, pages disjoint and complete (≥2 paginated pages purely via backend).
- Wishlist guards/validation: unauthenticated `401`, admin `403`, invalid listing id `400`, unknown valid id `404`, invalid page/limit `400`.
- Wishlist add/list/count: six adds increment `wishlistCount` 1→6; duplicate add idempotent; default limit 12; `limit=2` pages disjoint; profile `wishlistCount` = 6.
- BR-001 wishlist visibility: deactivating category hides saved listing and drops count (6→5); suspended seller drops to 4; reactivating restores 6; banned seller drops to 2; deactivating primary category leaves 1; restoring all returns 6; hidden add/remove never changes visible count.
- Removal: DELETE returns updated count, duplicate/unknown delete idempotent, list excludes removed item, re-add restores count.
- Detail/views: public detail returns listing + public seller (no email) + category; first session view → 1, repeat same `X-View-Session` → 1, new session → 2, owner view excluded.
- Testimonials: empty initially; seeded 3/4/5-star reviews returns only ≥4 sorted newest first; `limit=2`; `limit=13`, `limit=0`, `limit=abc` rejected `400`.

### Environment & test instructions

- Server `.env` still needs `MONGODB_URI`, `BETTER_AUTH_SECRET`, and matching `BACKEND_URL`/`FRONTEND_URL` for JWT issuer/audience; live smoke used `PORT=5055`, `BACKEND_URL=http://localhost:5055`, `MONGODB_DB_NAME=bechedaw-m4-smoke`, and did not touch the user’s dev server on port 5000.
- For future live tests: use a throwaway `MONGODB_DB_NAME`, drop it afterwards, and stop only the temporary server process. No Cloudinary upload was required for M4 smoke (listing image URL placeholder used); M2/M3 upload paths remain verified separately.
- Client uses `optionalAuth` for public detail/view calls; keep `authenticated: false` for anonymous-only endpoints.
- Next.js 16.3 with `cacheComponents`: `/listings/[id]` page wraps `ListingDetailView` (`useParams`, `useRouter`, auth hooks) in `<Suspense>` with `ListingDetailSkeleton` fallback to satisfy prerender blocking checks.
- Manual browser checks recommended: home CTAs/anchors, popular categories links, testimonials after seeding reviews, `ListingCard` link + wishlist heart as guest/user/admin, detail page gallery/view participation/wishlist toggle/Buy Now disabled states, `/dashboard/user/wishlist` pagination/empty/removal, navbar links desktop/mobile, dashboard live count.

### Known limitations & follow-ups

- **Not browser-automated:** verified via server tests, client lint/typecheck/build and live API smoke; interactive UI flows remain manual (no browser automation dependency installed).
- **Testimonials are empty until M6 review creation exists:** endpoint is live and tested with seeded reviews, but no buyer-created reviews until completed-order review APIs/UI are implemented in M6; UI shows an empty state until then.
- **Reviews/trust:** trust score uses existing seller fields; review submission, uniqueness/order checks, admin delete and rating recalculation remain M6.
- **Checkout/orders:** Buy Now is intentionally a non-purchasing state/placeholder; checkout, 15-minute lock, SSLCommerz and order creation remain M5.
- **View dedupe is in-process memory:** resets on restart and is per-process; acceptable for current single-process scope, revisit with M7/M8 scaling or analytics work.
- **Notifications remain persisted only:** read/list APIs and bell UI remain M7.
- **Resend email delivery unverified** without a working `RESEND_API_KEY`.
- **Docs naming discrepancy persists:** `AGENTS.md` references `docs/10-progress-log.md` and `docs/09-technical-decisions.md`, while actual docs are unnumbered and decisions are recorded here; no silent renaming was done.
- **Roadmap pacing:** cumulative totals after M4 feature commits are client 14 / server 9 (this docs commit brings client to 15); roadmap targets are client 13 / server 9. M4 commits are client `4cffabe`, `e33bd3e`, `f9095cd`, `74d010c` plus this docs commit, and server `29766ce`, `2ac5dd3`, `3c7528a`, `18c411c`, `16f5366`.

---

## 2026-12-23 — Milestone M3: Listings & Moderation

**Status:** Implemented and verified with server unit tests, client static checks/build, and a live API smoke test against a dedicated throwaway database (`bechedaw-m3-smoke`, dropped afterwards) with a real Cloudinary public image upload.
**Not yet verified:** interactive browser flows (no browser automation dependency installed; manual UI verification pending), real Resend email delivery (still requires a working `RESEND_API_KEY`), and the public listing detail page/wishlist UI (deferred to M4).

### Scope delivered

| Area | Server (`bechedaw-server`) | Client (`bechedaw-client`) |
| :--- | :--- | :--- |
| Listing CRUD (seller) | `GET/POST /api/v1/seller/listings`, `PATCH /api/v1/seller/listings/:id`, `PATCH /api/v1/seller/listings/:id/status`, `DELETE /api/v1/seller/listings/:id`; gated by `verifyJwt`, `verifyTokenSubject`, `loadActiveUser`, `requireRole("seller")`, `requireApprovedSeller`; strict zod validation (title, description, 1–5 image URLs, positive price, active category, condition enum, city/area, quantity); soft delete (`isDeleted`, `deletedAt`) | `ListingForm` (create/edit) with react-hook-form + zod, active category loading, condition labels, BDT price, quantity, city/optional area, 1–5 image uploads via `POST /api/v1/uploads/image` with previews/remove/upload limit, server field-error mapping (including nested `location.city`, `images.*`), re-moderation notice; `/dashboard/seller/listings` manager with approval/availability filters, badges, views, rejection reason, edit, pause/activate, mark sold, relist, delete confirm, pagination; `/dashboard/seller/listings/create`; `/dashboard/seller/listings/[id]/edit`; seller dashboard summary counts + Create Listing CTA |
| Public listing discovery | `GET /api/v1/listings` (`q`, `category` slug, `minPrice`, `maxPrice`, `condition`, `city`, `sort` newest/price_asc/price_desc/popular, `page`, `limit ≤ 48`), `GET /api/v1/listings/featured` (`limit ≤ 20`), `GET /api/v1/listings/:id` (optional JWT; owner/admin bypass; non-public returns `404`), `POST /api/v1/listings/:id/view` | `/browse` URL-synced search/filter/sort/paginated results (`BrowseListings`) with category options, price-range validation, loading skeletons, error retry, empty states, numbered pagination; `ListingCard`; home page featured listings section (`FeaturedListings`); `fetchListingDetail` typed helper ready for the M4 detail page |
| Admin moderation | `GET /api/v1/admin/listings` (`q`, `approvalStatus`, `status`, `isFeatured`, pagination) with seller + category summaries; `PATCH …/:id/moderate` (approve; reject requires 3–500 char reason); `PATCH …/:id/feature` (approved listings only); `DELETE …/:id` (soft delete, optional 3–500 char reason) | `/dashboard/admin/listings` queue with keyword search, approval/status/featured filters, image previews, description/location, seller trust + suspension/ban warnings, approve, reject with required inline reason validation, feature/unfeature toggle (approved only), remove with confirmation + optional reason, pagination; admin dashboard card now links to moderation |
| Visibility & moderation rules | Public visibility requires `approvalStatus="approved"` + `status="active"` + not deleted + seller `role="seller"`/`sellerStatus="approved"`/not suspended/not banned + category active; material edits (`title`, `description`, `images`, `categoryId`, `condition`) on approved/rejected listings reset `approvalStatus="pending"` and clear `rejectionReason`, notifying admins; non-material edits (`price`, `location`, `quantity`) keep approval; rejected listings can be edited/resubmitted; status transitions `active`/`pending`/`sold`; reactivation blocked with `409 OUT_OF_STOCK` or `409 LISTING_RESERVED`; cross-seller edits/status/delete return `404` | Client UI reflects dual statuses (`approvalStatus` + availability), shows rejection reasons, warns on edit of approved/rejected listings, and surfaces `OUT_OF_STOCK`/`LISTING_RESERVED` errors via toasts; public `/browse` and home featured section only show server-returned visible listings |
| View tracking | `POST /api/v1/listings/:id/view` records views with in-memory 24h dedupe (session header hash, else user id, else IP+UA hash); owner views excluded; non-public/deleted returns `404` | View count is displayed in seller/admin listings and cards; detail-page view POST wiring is deferred to M4 with the public detail page |

### Key implementation details

**Server**
- `src/modules/listings/validation.ts`: zod schemas for create/update/status/public/admin/review queries + moderation/feature/delete bodies; strict objects reject privileged fields (`approvalStatus`, `sellerId`, `isFeatured`, `isDeleted`) with `400 VALIDATION_ERROR`; query coercion and cross-field price range validation (`minPrice ≤ maxPrice`); `errorHandler` maps zod issues to `details[].field` (`location.city`, etc.).
- `src/modules/listings/repository.ts`: MongoDB queries/indexes for public/admin/seller listing pages, seller/category joins, featured lookups, atomic view increments and updates; `LISTING_SORTS` covers newest/price ascending/price descending/popular.
- `src/modules/listings/service.ts`: visibility rule (`isPubliclyVisibleListing`), material change detector (`isMaterialListingChange`), listing CRUD, status transition guards, moderation + delete notifications persisted via `createNotification`/`notifyAllAdmins` inside `withOptionalTransaction`, view resolution/dedupe (`resolveListingViewKey` + TTL map).
- `src/modules/listings/controller.ts`, `routes.ts`, `types.ts`: route wiring and DTO shaping (`id` DTO id, attached `seller`/`category` summaries; public seller summaries omit email; admin seller summaries include email/sellerStatus/isSuspended/isBanned).
- `src/app.ts`: mounted `/api/v1/listings`, `/api/v1/seller/listings`, `/api/v1/admin/listings`.
- Notifications written for listing creation (admins), approval/rejection (seller), material-edit resubmission (admins), admin delete (seller). Notification read APIs/UI remain M7.

**Client**
- `src/schemas/listing.ts`: `LISTING_CONDITIONS` aligned to server/DB enum (`new`, `like-new`, `used`, `refurbished`), labels, 1–5 image limit, 5 MB / JPEG-PNG-WebP validation, `listingFormSchema`.
- `src/services/listings.ts`: typed public/seller/admin API calls; public calls use `authenticated: false`; `uploadPublicImage` added to `src/services/uploads.ts`; listing types in `src/types/index.ts`.
- Seller pages: `/dashboard/seller/listings` manager, `/dashboard/seller/listings/create`, `/dashboard/seller/listings/[id]/edit` (loads own listing via paginated `fetchSellerListings`, request-id/cancellation guards, Suspense boundary around dynamic route hooks for Next 16 instant navigation), seller dashboard summary updated.
- Admin page: `/dashboard/admin/listings` uses awaited load effects with request-id/cancellation, inline reject/remove confirmation panels with client validation, pagination; admin dashboard "Listing moderation" placeholder replaced with `AdminActionCard` link.
- Public pages: `/browse` server page wraps `BrowseListings` in `<Suspense>`; URL is source of truth for filters/sort/page (`q`, `category`, `minPrice`, `maxPrice`, `condition`, `city`, `sort`, `page`), navbar search already navigates to `/browse?q=…`; home page renders `FeaturedListings` client section with skeletons/empty state. `ListingCard` is informational only (not linked) until the M4 `/listings/[id]` detail page exists.
- Build fix: `src/app/dashboard/seller/listings/[id]/edit/page.tsx` wraps `useParams`/auth usage in `<Suspense>` to satisfy Next 16.3 blocking-prerender-client-hook check.

### Technical decisions recorded

1. **Public visibility rule** requires all of: `approvalStatus === "approved"`, `status === "active"`, `isDeleted !== true`, seller live `role === "seller"` and `sellerStatus === "approved"` and not suspended/banned, and category active. Deactivating a category hides its approved listings publicly without changing their approvalStatus; reactivating restores visibility.
2. **Material vs non-material edits:** edits to `title`, `description`, `images`, `categoryId`, or `condition` on an approved or rejected listing reset `approvalStatus` to `pending`, clear `rejectionReason`, and notify all admins; edits only to `price`, `location`, or `quantity` keep the current approval status. Rejected listings can be resubmitted by editing without creating a new listing.
3. **Status transition guard:** seller `PATCH /seller/listings/:id/status` returns `{ _id, status }`; setting status to `active` rejects out-of-stock (`quantity < 1`, `409 OUT_OF_STOCK`) and actively reserved listings (`reservedBy` + future `reservedUntil`, `409 LISTING_RESERVED`). M5 checkout will use these reservation fields.
4. **Moderation contracts:** rejecting requires `rejectionReason` (3–500 chars) and stores it on the listing + notifies the seller; approving clears it; featuring is allowed only for `approved` listings (`400 LISTING_NOT_APPROVED`); admin remove is a soft delete with optional 3–500 char reason sent in the seller notification.
5. **View dedupe** is in-process TTL memory (24h) keyed by hashed `X-View-Session` header, else `u:<userId>`, else hashed `ip|userAgent`; owner views are excluded; non-public/deleted listings return `404`. Views reset on server restart (no new collection/index introduced in M3; sufficient for analytics baseline and M8 can replace if needed).
6. **Seller edit screen data source:** API spec has no single seller-owned listing GET endpoint, so the edit page loads pages from `GET /api/v1/seller/listings` (`limit=50`) and finds the listing by id; typed `fetchListingDetail` remains for owner/public detail.
7. **Client error mapping** handles nested zod fields from `ApiClientError.details` (`location.city`, `location.area`, `images.*`) in `ListingForm`, and client-side image count validation blocks submit when no images are present.
8. **Public browse is URL-driven** so searches from the navbar (`/browse?q=…`), shared links, back/forward and pagination are consistent; categories loaded from public active list, with current inactive category kept as an option when editing.

### Files changed / added

**Server (`F:\assignment\bechedaw\bechedaw-server`)**
- Modified: `src/app.ts`
- Added: `src/modules/listings/{types,validation,repository,service,controller,routes}.ts`, `tests/m3.test.ts`

**Client (`F:\assignment\bechedaw\bechedaw-client`)**
- Modified: `src/types/index.ts`, `src/services/uploads.ts`, `src/app/(public)/page.tsx`, `src/app/(public)/browse/page.tsx`, `src/app/dashboard/seller/page.tsx`, `src/app/dashboard/seller/listings/page.tsx`, `src/app/dashboard/admin/page.tsx`
- Added: `src/schemas/listing.ts`, `src/services/listings.ts`, `src/components/seller/ListingForm.tsx`, `src/components/listings/{ListingCard,BrowseListings,FeaturedListings}.tsx`, `src/app/dashboard/seller/listings/create/page.tsx`, `src/app/dashboard/seller/listings/[id]/edit/page.tsx`, `src/app/dashboard/admin/listings/page.tsx`

### Verification

| Check | Command | Result |
| :--- | :--- | :--- |
| Server typecheck | `npm run typecheck` (in `bechedaw-server`) | ✅ pass |
| Server tests | `npm test` | ✅ 7 files, 54 tests passed (`health`, `validate`, `verifyJwt`, `rbac`, `auth`, `m2`, `m3`) |
| Server build | `npm run build` | ✅ pass |
| Client lint | `npm run lint` (in `bechedaw-client`) | ✅ 0 errors, 0 warnings |
| Client typecheck | `npx tsc --noEmit` | ✅ pass |
| Client production build | `npm run build` | ✅ pass, 28 pages generated/prerendered (added `/browse` real page, `/dashboard/seller/listings` manager/create/edit, `/dashboard/admin/listings`) |
| Live M3 smoke test | `npx tsx src/server.ts` on port 5055 with `BACKEND_URL=http://localhost:5055`, `MONGODB_DB_NAME=bechedaw-m3-smoke` + script exercising M3 endpoints (349 assertions) | ✅ all assertions passed; temp DB dropped and server stopped afterwards |

Live smoke coverage (real MongoDB Atlas + real Cloudinary public upload):
- Auth/role guards: unauthenticated seller list `401`, buyer/non-admin `403`, pending seller blocked `403`, admin category create `201`, seller category create `403`.
- Upload: real Cloudinary public image upload `201`, returned secure delivery URL and publicId used as listing image.
- Listing validation: price `0` rejected (`price` detail), >5 images, empty images, unknown category `INVALID_CATEGORY`, mass-assigned `approvalStatus` rejected.
- Pre-approval: pending listings hidden from public list/detail/views/featured; owner/admin detail allowed; other buyer `404`; moderate/feature on pending blocked (`LISTING_NOT_APPROVED` for featuring); admin queue includes seller email/status/flags and category.
- Moderation + feature: approve 4 listings `200`; public list/detail/attached seller+category (no email leakage in public seller); feature → featured list contains listing; unfeature empties; feature again; seller notified of approval; non-admin moderation/feature `403`; reject without reason `400` (`rejectionReason` detail), short reason `400`, valid reject stores reason + notifies seller with reason + hides listing; owner can view rejected detail.
- Seller edits: price-only and quantity/location edits keep `approved`; title edit resets `pending`, clears rejection reason, notifies admins, hides publicly; re-approval restores; rejected edit resubmits (`pending`), approval restores public visibility; status pause→sold→active reflects visibility; invalid status `400`.
- Reactivation guards: seeded stock/reservation state produced `409 OUT_OF_STOCK` and `409 LISTING_RESERVED`, then reactivated successfully.
- Isolation/IDOR: seller2 cannot PATCH/status/DELETE seller1 listing (`404` each), DB unchanged.
- Public search: `q` title/description, category slug, price range inclusive + validation, condition, case-insensitive city, combined filters, price_asc/price_desc/popular ordering, pagination disjoint pages + out-of-range, featured limit, invalid queries/IDs `400`, missing listing `404`.
- Views: session-based dedupe (second same session no increment, different session increments), owner excluded, authenticated buyer dedupe, non-public view `404`, popular sort puts most viewed first.
- Seller restrictions: suspended seller listings hidden from list/detail/views; banned seller hidden; restoring flags restores visibility; owner detail bypass remains.
- Category lifecycle: deactivating category hides approved active listing from public list/detail/category filter and blocks new listing creation (`INVALID_CATEGORY`); admin still sees it; reactivation restores.
- Lists: seller own-only pagination/filter (`approvalStatus`, `status`), seller isolation between seller1/seller2, admin keyword/status/featured/pagination filters and invalid query handling.
- Soft delete: seller delete `200 {_id,isDeleted:true}`, hides public list/detail, owner public detail `404`, admin public detail allowed, seller/admin default lists exclude, DB has `isDeleted` + `deletedAt`, repeat delete/edit `404`.
- Admin delete: invalid/short reason `400`, non-admin `403`, valid removal with reason notifies seller with reason, repeat `404`, removal without body succeeds (reason optional), nonexistent moderate `404`.
- Notifications: 15 persisted `listing_moderation` notifications, all unread by default.

### Environment & test instructions

- Server `.env` needs `CLOUDINARY_*` for upload endpoints (`503 STORAGE_NOT_CONFIGURED` without them) and `MONGODB_URI`/`BETTER_AUTH_SECRET`/`BACKEND_URL`/`FRONTEND_URL`.
- For live smoke tests use a throwaway DB (`MONGODB_DB_NAME=bechedaw-m3-smoke`), non-default `PORT=5055`, `BACKEND_URL=http://localhost:5055` (issuer/audience must match the port used to mint tokens), drop the temp DB before/after, and do not stop the user's dev server on port 5000.
- Client requires `Suspense` around client components calling navigation hooks (`useParams`, `useSearchParams`, `usePathname`) on prerendered routes under Next 16.3 Instant Navigations (`cacheComponents` enabled).
- Manual browser checks recommended: seller upload+create listing → visible pending in `/dashboard/seller/listings`; admin promote account to `role:"admin"` in MongoDB → `/dashboard/admin/listings` approve feature/reject with reason; public `/browse` filters/search/sort; home featured section; seller edit material change re-enters moderation, pause/mark sold/relist/delete.

### Known limitations & follow-ups

- **Not browser-automated:** client UI was verified by lint/typecheck/production build and live API smoke test, not by browser automation.
- **Public listing detail page and wishlist UI are M4:** `ListingCard` is informational only (no dead links) and view tracking is server-side only until the detail page wires `POST /listings/:id/view`; `fetchListingDetail` helper is ready.
- **In-memory view dedupe resets on restart** and is per server process (acceptable for current single-process deployment; revisit when scaling or doing M8 analytics).
- **Notifications are persisted only:** notification list/read APIs and bell UI remain deferred to M7.
- **Contact email still unverified** without a working `RESEND_API_KEY` (`503 EMAIL_NOT_CONFIGURED` when missing).
- **Docs naming discrepancy:** `AGENTS.md` references `docs/10-progress-log.md` and `docs/09-technical-decisions.md`, but this repository's actual docs are unnumbered and decisions are recorded within this progress log; milestone entries follow that existing convention.
- **Deferred by design:** listing detail/views UI + wishlist (M4), checkout/orders/payments (M5), delivery/escrow/reviews + seller order management (M6), notification UI/admin governance/analytics (M7), AI features (M8).

---

## 2026-12-22 — Milestone M2: Categories, Seller Verification & Admin Review

**Status:** Implemented and verified with server unit tests, client static checks/build, and a live API smoke test against a dedicated throwaway database (`bechedaw-m2-smoke`, dropped afterwards) with real Cloudinary private NID upload/signed access.
**Not yet verified:** interactive browser flows (no browser automation dependency installed; manual UI verification pending), real Resend email delivery (still requires a working `RESEND_API_KEY`).

### Scope delivered

| Area | Server (`bechedaw-server`) | Client (`bechedaw-client`) |
| :--- | :--- | :--- |
| Categories | Public `GET /api/v1/categories` (active only), `GET /api/v1/categories/:slug`; admin `POST/PATCH/DELETE /api/v1/admin/categories`; `includeInactive=true` admin-only; slug generation; duplicate name/slug conflict `409`; delete blocked with `409 CATEGORY_IN_USE` when listings reference the category | Admin CRUD page `/dashboard/admin/categories` (create/edit/activate/deactivate/delete with inline confirm, `CATEGORY_IN_USE` handling); public `/categories` now lists active categories from API |
| Private NID uploads | `POST /api/v1/uploads/nid` (buyer/seller, rate-limited, 5 MB limit, magic-byte MIME validation JPEG/PNG/WebP/PDF), Cloudinary private upload to `bechedaw/nid/<userId>/<uuid>`; `POST /api/v1/uploads/image` for public images; no public URL/identifier exposed in application DTO | Buyer flow `/dashboard/user/become-seller` and seller flow `/dashboard/seller/status` reuse `SellerApplicationForm` with client-side file type/size validation and server field-error mapping |
| Seller applications | `POST /api/v1/seller-applications` (owner/seller), `GET /api/v1/seller-applications/me`, `GET /api/v1/seller-applications/:id/document` (owner/admin signed URL); validates uploaded document ownership + MIME; one pending application per user via partial unique index; writes notifications for admins and applicant decisions | `/dashboard/seller/status` full state flow (approved/suspended/pending/rejected, rejection reason, reapply, history); buyer `/dashboard/user/become-seller` (approved buyer auto-refreshes profile, pending/rejected states) |
| Admin seller review | `GET /api/v1/admin/seller-applications` with status filter + pagination + applicant summaries, `GET …/:id/document` signed private URL, `PATCH …/:id/review` approve/reject in a transaction (approval sets `role=seller`, `sellerStatus=approved`, business fields; rejection requires reason ≥ 3 chars; buyer rejection keeps `role=user` so they can reapply, seller rejection sets `sellerStatus=rejected`) | `/dashboard/admin/sellers` queue with pending/approved/rejected/all filters, pagination, applicant details, short-lived signed document link generation/open, approve with inline confirm, reject with reason; admin dashboard + navbar + buyer dashboard links updated |
| Pending seller blocking | Approved-seller guards preserved; pending/rejected sellers cannot access admin queue; seller dashboard/status routing keeps pending/rejected users on `/dashboard/seller/status` | Route guards unchanged; buyer "Become a Seller" link added to Navbar (desktop + mobile) and buyer dashboard |

### Key implementation details

**Server**
- `src/config/storage.ts`: Cloudinary-only storage (`isStorageConfigured()`, `uploadPrivateNid`, `uploadPublicImage`, `getPrivateDocumentUrl` using signed `private_download_url`). Missing credentials return `503 STORAGE_NOT_CONFIGURED`; there is no local filesystem fallback.
- `src/modules/uploads/*`: Multer memory storage with 5 MB limit, magic-byte MIME validation (JPEG, PNG, WebP, PDF), `uploadRateLimiter`; Multer errors mapped in `errorHandler.ts` (`LIMIT_FILE_SIZE` → `413 FILE_TOO_LARGE`, others → `400 UPLOAD_ERROR`).
- NID references are stored as `image:<ext>:bechedaw/nid/<userId>/<uuid>` or `raw:pdf:bechedaw/nid/<userId>/<uuid>.pdf`; the seller service verifies ownership prefix and MIME match before accepting an application (`validateNidDocumentReference`), preventing forged document references.
- `src/modules/categories/*`: repository/service/controller/routes, zod validation (`name`, `description`, `image` URL, `isActive`), `slugify`, duplicate checks against case-insensitive names/slugs, delete guard checks `listings` count for the category before deleting.
- `src/modules/sellers/*`: application submit/status/document/review, admin queue with applicant lookup and pagination, review wrapped in `withOptionalTransaction` (nested `withTransaction` bug in `src/utils/transaction.ts` fixed during smoke testing — result capture now works reliably with Atlas replica-set transactions).
- `src/modules/notifications/repository.ts`: `createNotification`, `notifyAllAdmins`; documents written for application submission and decisions (notification API/bell remains M7).
- `src/middleware/auth.ts`: added `optionalVerifyJwt` + `loadOptionalActiveUser` for the public category endpoints while keeping the mandatory `loadActiveUser` behavior unchanged on protected routes.
- `src/app.ts`: mounted `/api/v1/uploads`, `/api/v1/seller-applications`, `/api/v1/admin/seller-applications`, `/api/v1/admin/categories`, `/api/v1/categories`; Better Auth remains mounted before JSON body parsers.

**Client**
- Added types (`SellerApplication`, `AdminSellerApplication`, `Category`, etc.), zod schemas (`seller-application.ts`, `category.ts`), services (`uploads.ts`, `seller-applications.ts`, `categories.ts`), hook `use-seller-applications.ts`, components `ApplicationSummary.tsx`, `SellerApplicationForm.tsx`, `CategoryForm.tsx`, `CategoriesList.tsx`.
- New pages: `/dashboard/user/become-seller`, `/dashboard/admin/sellers`, `/dashboard/admin/categories`; `/dashboard/seller/status` and `/categories` rebuilt; admin/buyer dashboards and Navbar updated with M2 links.
- Fetch effects avoid synchronous `setState` in effect bodies (React lint rule) and use request-id + cancellation guards to prevent stale responses overwriting newer state.

### Technical decisions recorded

1. **Cloudinary-only private NID storage** (approved): NID files are uploaded as Cloudinary `type: "private"` resources and only ever exposed through short-lived signed URLs returned to the applicant or an admin; the raw storage key is never included in application responses.
2. **Signed document URL endpoint for the owner as well as admins**: `GET /api/v1/seller-applications/:id/document` (owner/admin) added alongside the admin path in the API spec, with ownership checks, so applicants can review their own submitted document.
3. **Rejection keeps buyers as buyers**: rejecting an application from a `role: "user"` account sets only the application/status fields (no role change), allowing the user to remain a buyer and resubmit; rejecting a `role: "seller"` account sets `sellerStatus: "rejected"` and blocks dashboard access until approved.
4. **Partial unique index on seller applications** (`{ userId: 1 }` where `status: "pending"`) enforces at most one pending application; Mongo duplicate-key errors are mapped to `409`.
5. **Notifications are persisted in M2** for application submission (admins) and decisions (applicant), even though the notification API/bell UI is deferred to M7.
6. **Category deletions are guarded server-side** by checking for referencing listings and returning `409 CATEGORY_IN_USE`; deactivation is the intended alternative.
7. **`MONGODB_TRANSACTIONS` fix**: `withOptionalTransaction` now captures the result inside the transaction callback and verifies completion, fixing an error where nested transaction completion returned no result.

### Files changed / added

**Server (`F:\assignment\bechedaw\bechedaw-server`)**
- Modified: `src/app.ts`, `src/middleware/auth.ts`, `src/middleware/errorHandler.ts`, `src/middleware/rateLimiter.ts`, `tests/health.test.ts`
- Added: `src/config/storage.ts`, `src/modules/uploads/{controller,fileValidation,routes,service}.ts`, `src/modules/sellers/{controller,repository,routes,service,types,validation}.ts`, `src/modules/categories/{controller,repository,routes,service,types,validation}.ts`, `src/modules/notifications/repository.ts`, `src/utils/slug.ts`, `src/utils/transaction.ts`, `tests/m2.test.ts`
- Dependencies: added `cloudinary` and `multer` (+ `@types/multer` dev) as required by the approved private upload storage design; no other new libraries.

**Client (`F:\assignment\bechedaw\bechedaw-client`)**
- Modified: `src/app/(public)/categories/page.tsx`, `src/app/dashboard/admin/page.tsx`, `src/app/dashboard/seller/status/page.tsx`, `src/app/dashboard/user/page.tsx`, `src/components/layout/Navbar.tsx`, `src/lib/utils.ts`, `src/types/index.ts`
- Added: `src/app/dashboard/admin/{categories,sellers}/page.tsx`, `src/app/dashboard/user/become-seller/page.tsx`, `src/components/admin/CategoryForm.tsx`, `src/components/categories/CategoriesList.tsx`, `src/components/seller/{ApplicationSummary,SellerApplicationForm}.tsx`, `src/hooks/use-seller-applications.ts`, `src/schemas/{category,seller-application}.ts`, `src/services/{categories,seller-applications,uploads}.ts`

### Verification

| Check | Command | Result |
| :--- | :--- | :--- |
| Server typecheck | `npm run typecheck` (in `bechedaw-server`) | ✅ pass |
| Server tests | `npm test` | ✅ 6 files, 43 tests passed (`health`, `validate`, `verifyJwt`, `rbac`, `auth`, `m2`) |
| Server build | `npm run build` | ✅ pass |
| Client lint | `npm run lint` (in `bechedaw-client`) | ✅ 0 errors, 0 warnings |
| Client typecheck | `npx tsc --noEmit` | ✅ pass |
| Client production build | `npm run build` | ✅ 25 routes compiled/prerendered (added `/dashboard/admin/categories`, `/dashboard/admin/sellers`, `/dashboard/user/become-seller`) |
| Live M2 smoke test | `tsx src/server.ts` on port 5055 with `MONGODB_DB_NAME=bechedaw-m2-smoke` + script exercising all M2 endpoints | ✅ all assertions passed; test DB dropped and server stopped afterwards |

Live smoke coverage (real MongoDB Atlas + real Cloudinary):
- Category list (public/admin), inactive visibility rules, create/duplicate `409`/non-admin `403`, deactivate hides from public list + slug `404`, reactivate, detail by slug, delete guard `409 CATEGORY_IN_USE` with a listing referencing the category, delete of unused category `200`.
- NID upload: invalid type `400`, >5 MB `413`, valid PNG `201` with private storage key and no public URL/identifier exposed.
- Buyer application: forged document ownership `400`, submit `201` pending, duplicate pending `409`, applicant status/history reads, admin queue with applicant summary, buyer blocked from admin document endpoint `403`, admin + owner signed document URLs (expiry + signature, signed URL fetched `200`), admin notification persisted.
- Rejection requires reason (`400` without), rejection `200` with reason, buyer stays `role: "user"`, applicant notification persisted, rejection reason visible to applicant, buyer can reapply `201`; approval `200` promotes to `role: "seller"`, `sellerStatus: "approved"`, stores business name/description, notifications, live `/users/me` reflects new role immediately, approved seller blocked from re-applying `409`.
- Pending seller flow: signup seller `role: "seller"`, `sellerStatus: "pending"`, upload NID, submit, reject (`sellerStatus: "rejected"`), admin queue still `403`, reapply and approve → `sellerStatus: "approved"`.

### Environment & test instructions

- Server `.env` requires `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` for uploads/signed documents (see `.env.example`). Without them upload endpoints return `503 STORAGE_NOT_CONFIGURED`; categories/seller-application endpoints that don't call storage still function.
- Manual browser checks still recommended: sign up as buyer → `/dashboard/user` → Become a Seller → upload NID → submit; sign up as seller → `/dashboard/seller/status`; promote an account to `role: "admin"` in MongoDB → review `/dashboard/admin/sellers` (generate/open signed NID link, approve/reject) and manage `/dashboard/admin/categories`; check public `/categories` reflects active categories only; confirm pending sellers are blocked from `/dashboard/seller` and redirect to `/dashboard/seller/status`.

### Known limitations & follow-ups

- **Not browser-automated:** interactive UI flows were verified by build/typecheck/lint and API smoke test, not by a browser automation tool.
- **Contact email still unverified** without a working `RESEND_API_KEY` (`503 EMAIL_NOT_CONFIGURED` expected when missing).
- **Listing schema mismatch remains an M3 issue:** M1/client listing condition values differ from server constants; not touched in M2.
- **Deferred by design:** notification API/bell (M7), listings/browse/search (M3), home page category sections (M4), checkout/orders (M5), delivery/escrow/reviews (M6), admin governance (M7), AI/analytics (M8).
- No git commits were created for this work.

---

## 2026-12-20 — Milestone M1: Identity, RBAC & Shell

**Status:** Implemented and verified with static checks + automated unit/route tests.
**Not yet verified:** live end-to-end flows against a running MongoDB and live contact email delivery (see [Verification](#verification) and [Limitations](#known-limitations--follow-ups)).

### Scope delivered

| Area | Server (`bechedaw-server`) | Client (`bechedaw-client`) |
| :--- | :--- | :--- |
| Authentication | Better Auth 1.7.31 with email/password + JWT plugin (`EdDSA`/Ed25519, 1h JWTs, remote JWKS) mounted at `/api/auth/*` **before** `express.json()` | `authClient` (`better-auth/react` + `inferAdditionalFields`) for register, login, logout, session |
| JWT + RBAC | `jose` verification (remote JWKS, issuer + audience + alg checks, ObjectId `sub`), `loadActiveUser` live MongoDB lookup on every protected request, `requireRole`, `requireApprovedSeller` | Route guards (`RequireAuth`) using `useSession` + live `GET /api/v1/users/me`; redirects to `/login?redirect=…`, `/unauthorized`, or `/dashboard/seller/status` |
| Users | `GET /api/v1/users/me`, `PATCH /api/v1/users/me` (strict schema rejects `role`, `sellerStatus`, `isBanned`, `isSuspended`; business fields sellers-only) | `/dashboard/user/profile`, `/dashboard/seller/profile`, `/dashboard/admin/profile` with RHF + zod forms |
| Wishlist | `GET /api/v1/users/me/wishlist` (paginated, visible listings only), `POST/DELETE /api/v1/users/me/wishlist/:listingId` (`$addToSet`/`$pull`) | Typed API helpers (`src/services/users.ts`); wishlist UI deferred to M4 per roadmap |
| Contact | `POST /api/v1/contact` via Resend, rate-limited (5 / 15 min / IP), `503 EMAIL_NOT_CONFIGURED` when `RESEND_API_KEY` is absent | `/contact` page + validated form with success/error toasts |
| Shell & public pages | — | Navbar (FR-001), Footer (FR-002, UI-only newsletter per FR-006), `/`, `/about`, `/terms`, `/contact`, placeholder `/browse` & `/categories`, `not-found.tsx`, `error.tsx`, `/unauthorized` |
| Dashboards | — | Base shells for `/dashboard`, `/dashboard/{user,seller,admin}`, plus placeholder My Orders, My Listings, seller status page; admin governance deferred to M7 |

### Key implementation details

**Server**
- `src/auth/betterAuth.ts` builds the Better Auth instance against the shared `user` collection (`COLLECTIONS.USERS = "user"`).
  - `role` is the only self-registrable custom field; `hooks.before` on `/sign-up/email` rejects any role other than `user`/`seller` with `422 DISALLOWED_ROLE` (so `admin` can never self-register) and validates name/password.
  - `databaseHooks.user.create.before` forces `sellerStatus: "pending"` for sellers, `null` for buyers, sets defaults (`isBanned`, `isSuspended`, ratings) and `wishlist: []`.
  - Sign-in hook on `/sign-in/email` checks `isBanned` live and returns `403 ACCOUNT_BANNED`.
  - JWT claims: `sub` = Better Auth user id (Mongo `_id` hex), `role`, `sellerStatus`; issuer and audience both `env.BACKEND_URL`; algorithm `EdDSA`; expiration `1h`.
  - Rate limits: global 100 req / 10s, `/sign-in/email` and `/sign-up/email` 5 req / 10s.
  - Cookies: `httpOnly`, `sameSite: "lax"`, `secure` only in production. Session lifetime 7 days with 1-day rolling refresh.
- `src/middleware/verifyJwt.ts` verifies tokens with `createRemoteJWKSet(new URL("/api/auth/jwks", env.BACKEND_URL))` and `jwtVerify` (issuer, audience, `EdDSA` only, 24-hex ObjectId `sub`). `createTokenVerifier` is injectable for tests.
- `src/middleware/auth.ts`: `verifyTokenSubject` + `loadActiveUser` (loads live user on every protected request; rejects missing/banned accounts; attaches `req.user` with live `role`, `sellerStatus`, `isSuspended`).
- `src/middleware/rbac.ts`: `requireRole(...)` → `403 FORBIDDEN`; `requireApprovedSeller` → `403 SELLER_NOT_APPROVED` / `403 SELLER_SUSPENDED`.
- `src/middleware/validate.ts`: validates `params`/`query`/`body` with zod and replaces them via `Object.defineProperty` (Express 5 makes `req.query` a getter).
- `src/modules/users/*`: repository/service/controller/routes. Wishlist list filters `approvalStatus: "approved"`, `status: "active"`, `isDeleted: false`; wishlist add validates the listing exists and is not deleted; removal is idempotent; pagination `page ≥ 1`, `limit ≤ 50`, default 12.
- `src/modules/contact/*`: strict zod schema, Resend dispatch with `replyTo` set to visitor email, maps provider failures to `502 EMAIL_SEND_FAILED`, missing key to `503 EMAIL_NOT_CONFIGURED`.
- `src/app.ts`: `trust proxy` set to 1 (needed for correct client IPs behind a proxy / rate limiting), helmet, CORS for `env.FRONTEND_URL` with credentials, Better Auth mounted before JSON/urlencoded parsers, `/health`, `/api/v1/users`, `/api/v1/contact`.
- `src/config/env.ts`: added `MONGODB_TRANSACTIONS` (`"true" | "false"`, default `"true"` → boolean) for local standalone MongoDB setups.

**Client**
- `src/lib/auth-client.ts`: `createAuthClient({ baseURL: NEXT_PUBLIC_API_URL })` (Better Auth appends `/api/auth`), typed session user fields via `inferAdditionalFields`.
- `src/lib/api.ts`: `apiFetch` fetches `GET /api/auth/token` with credentials, caches the JWT in memory until 30s before `exp`, attaches `Authorization: Bearer …`, and retries once on `401` after clearing the cache. Parses the standard `{ success, data, meta }` / `{ success: false, error }` envelopes into typed results or `ApiClientError`.
- `src/components/auth/RequireAuth.tsx`: checks session first, then fetches live profile from `GET /api/v1/users/me`; enforces allowed roles and approved-seller status against the **live** profile, not JWT claims. Exposes `useAuthProfile()` context so guarded pages do not refetch `/users/me`.
- Forms use React Hook Form + `@hookform/resolvers/zod` + zod v4 schemas (`src/schemas/*`), mirroring server rules client-side; server remains authoritative.
- Register form supports Buy/Sell intent (`role: "user" | "seller"`), optional profile image URL, and shows a pending-approval notice for sellers.
- Login/Register honor a safe relative `?redirect=` target (`sanitizeRedirect` rejects external/`//` URLs).
- Navbar has role-aware avatar dropdown, seller-only "My Listings", "My Orders" for buyers/sellers, mobile hamburger menu with search, and keyboard/outside-click dismissal.
- Footer newsletter is UI-only with toast feedback (FR-006); social links include the new X logo (inline SVG) plus Facebook/Instagram.
- Root `error.tsx` uses the Next 16.5 `{ error, retry }` signature; `not-found.tsx` provides return-home/browse actions.

### Technical decisions recorded

1. **Live user check on every protected request** (approved plan): bans, suspensions, role changes, and seller approval changes take effect immediately, regardless of JWT lifetime (`1h`).
2. **JWT `sub` = Better Auth user `id` = Mongo `_id` hex string**, repositories convert with `new ObjectId(userId)`.
3. **JWT plugin algorithm `EdDSA`** (Ed25519) with issuer/audience set to `env.BACKEND_URL`; client verifies through remote JWKS so key rotation is automatic.
4. **Wishlist stored on the `user` document as `ObjectId[]`**, managed only via server code (not an input field in Better Auth). List responses only include publicly visible listings, ordered newest-added first.
5. **`MONGODB_TRANSACTIONS` env flag** (default `true`) added because Better Auth uses Mongo transactions and local standalone MongoDB does not support them.
6. **Role/sellerStatus immutable through `PATCH /users/me`**: zod `strictObject` rejects unknown keys (`role`, `sellerStatus`, `isBanned`, `isSuspended` → `400 VALIDATION_ERROR`). Business fields (`businessName`, `businessDescription`) are only editable by sellers; non-sellers get `403 FORBIDDEN`.
7. **Admin creation is out-of-band** in M1 (no admin self-registration, admin governance endpoints deferred to M7 per approved plan). To test admin access, promote an existing registered user's `role` to `"admin"` directly in MongoDB.
8. **Contact endpoint uses `SUPPORT_EMAIL` / `EMAIL_FROM`** from env; Resend API key is read lazily per request, so the server boots without it and returns `503 EMAIL_NOT_CONFIGURED` from the endpoint when unconfigured.
9. **Placeholders for later-milestone routes**: `/browse`, `/categories`, `/dashboard/user/orders`, `/dashboard/seller/listings` exist so navigation never dead-ends; each clearly states its milestone.

### Files changed / added

**Server (`F:\assignment\bechedaw\bechedaw-server`)**
- Modified: `.env.example`, `package.json` (`typecheck` now uses `tsconfig.test.json`), `src/app.ts`, `src/config/env.ts`, `src/server.ts`
- Added: `src/auth/betterAuth.ts`, `src/types/auth.ts`, `src/types/express.d.ts`, `src/middleware/auth.ts`, `src/middleware/rbac.ts`, `src/middleware/validate.ts`, `src/middleware/verifyJwt.ts`, `src/middleware/rateLimiter.ts`, `src/modules/users/{types,validation,repository,service,controller,routes}.ts`, `src/modules/contact/{validation,service,controller,routes}.ts`, `vitest.config.ts`, `tsconfig.test.json`, `tests/{health,validate,verifyJwt,rbac,auth}.test.ts`
- Not modified: `src/config/indexes.ts` (already had the `user` collection and indexes), `src/middleware/errorHandler.ts`, `src/utils/*`, `src/shared/constants/index.ts`

**Client (`F:\assignment\bechedaw\bechedaw-client`)**
- Modified: `.gitignore` (`!.env.example`), `src/app/globals.css`, `src/app/layout.tsx`, removed `src/app/page.tsx` (replaced by `src/app/(public)/page.tsx`). `AGENTS.md` was updated by the Next.js tooling block injected by `next build`/`next dev`; left in place as instructed by the tooling.
- Added:
  - `src/lib/{auth-client,api,utils}.ts`, `src/types/index.ts`, `src/services/{users,contact}.ts`, `src/hooks/use-profile.ts`, `src/schemas/{auth,profile,contact}.ts`
  - `src/components/ui/{button,input,textarea,field,logo,loading-panel}.tsx`
  - `src/components/layout/{Navbar,Footer,NewsletterForm}.tsx`
  - `src/components/auth/{RequireAuth,LoginForm,RegisterForm}.tsx`
  - `src/components/contact/ContactForm.tsx`, `src/components/profile/ProfileForm.tsx`, `src/components/dashboard/DashboardHeader.tsx`
  - `src/app/(public)/{layout.tsx,page.tsx,about/page.tsx,terms/page.tsx,contact/page.tsx,unauthorized/page.tsx,browse/page.tsx,categories/page.tsx}`
  - `src/app/(auth)/{layout.tsx,login/page.tsx,register/page.tsx}`
  - `src/app/dashboard/{layout.tsx,page.tsx,user/page.tsx,user/profile/page.tsx,user/orders/page.tsx,seller/page.tsx,seller/profile/page.tsx,seller/listings/page.tsx,seller/status/page.tsx,admin/page.tsx,admin/profile/page.tsx}`
  - `src/app/{not-found,error}.tsx`

### Verification

| Check | Command | Result |
| :--- | :--- | :--- |
| Server typecheck | `npm run typecheck` (in `bechedaw-server`) | ✅ pass (covers `src` + `tests`) |
| Server build | `npm run build` | ✅ pass |
| Server tests | `npm test` | ✅ 5 files, 31 tests passed (`health`, `validate`, `verifyJwt`, `rbac`, `auth`) |
| Client typecheck | `npx tsc --noEmit` | ✅ pass |
| Client lint | `npm run lint` | ✅ 0 errors, 0 warnings |
| Client production build | `npm run build` | ✅ 22 routes compiled/prerendered |

Automated coverage includes: health envelope; 404 envelope; Better Auth route mount before JSON parsing (path preserved as `/api/auth/sign-in/email`); zod body/query validation + envelope; strict profile update rejection of privileged fields; contact input normalization; EdDSA JWT valid/expired/wrong-issuer/wrong-audience/tampered/non-ObjectId-subject cases; `verifyJwt` missing/malformed token; RBAC role + approved-seller matrix; Better Auth sign-up guard for `admin`/unknown role/weak password/missing name (before DB access) and banned sign-in (`403 ACCOUNT_BANNED`).

**Not yet executed (needs local MongoDB / real credentials):** live browser flows, real MongoDB writes, real email delivery, and interaction between Better Auth's MongoDB adapter and the shared `user` collection (`wishlist` field, `sellerStatus` persistence, `/api/auth/token` issuance, `/api/v1/users/me/wishlist` round-trip).

### Environment & test instructions

1. **Server env** — copy `bechedaw-server/.env.example` to `.env` and set at minimum:
   - `MONGODB_URI` (Atlas or local replica set), `MONGODB_DB_NAME`, `BETTER_AUTH_SECRET` (≥16 chars; use a 32-byte random value)
   - `FRONTEND_URL=http://localhost:3000`, `BACKEND_URL=http://localhost:5000`
   - If using standalone local MongoDB (no replica set): `MONGODB_TRANSACTIONS=false`
   - Optional for contact email: `RESEND_API_KEY`; note Resend test mode requires a verified sender/recipient (e.g. `onboarding@resend.dev`)
2. **Client env** — `bechedaw-client/.env` should contain `NEXT_PUBLIC_API_URL=http://localhost:5000` and `NEXT_PUBLIC_APP_URL=http://localhost:3000` (defaults in code match these for local dev).
3. Start server: `npm run dev` in `bechedaw-server` (or `npm run build && npm start` after build); start client: `npm run dev` in `bechedaw-client`.
4. **API smoke checks (PowerShell / curl):**
   - `GET http://localhost:5000/health` → `200`.
   - `POST http://localhost:5000/api/auth/sign-up/email` with JSON `{ "name": "Buyer One", "email": "buyer@example.com", "password": "Password123", "role": "user" }` and `-c cookies.txt` / `-H "Origin: http://localhost:3000"` → session cookie set. Repeating with `role: "admin"` → `422 DISALLOWED_ROLE`.
   - `POST http://localhost:5000/api/auth/sign-in/email` with the same credentials (cookie jar) → `200`.
   - `GET http://localhost:5000/api/auth/token` with the cookie jar → `{ "token": "…" }`.
   - `GET http://localhost:5000/api/v1/users/me` with `Authorization: Bearer <token>` → profile envelope. Call with no/invalid token → `401 UNAUTHORIZED`.
   - `PATCH http://localhost:5000/api/v1/users/me` with `{ "role": "admin" }` → `400 VALIDATION_ERROR`; with `{ "name": "New Name" }` → `200`.
   - `POST http://localhost:5000/api/v1/contact` with `{ "name": "Visitor", "email": "visitor@example.com", "subject": "Hello there", "message": "I have a question about the marketplace." }` → `200 { data: { sent: true } }` when Resend is configured, otherwise `503 EMAIL_NOT_CONFIGURED`. Repeat 6+ times → `429 RATE_LIMITED`.
   - Register a `seller` (`role: "seller"`) → `/users/me` shows `sellerStatus: "pending"`, `role: "seller"`.
5. **Browser checks:**
   - Register as Buy → lands on `/dashboard/user`; hard-refresh keeps session; open avatar menu → Dashboard / My Orders / Profile Settings / Logout; edit profile on `/dashboard/user/profile`.
   - Register as Sell → lands on `/dashboard/seller/status` showing pending notice; visiting `/dashboard/seller` redirects back to `/dashboard/seller/status`; visiting `/dashboard/admin` redirects to `/unauthorized`.
   - Logged out, open `/dashboard/user` → redirected to `/login?redirect=%2Fdashboard%2Fuser`; sign in → returns to that page.
   - Promote the seller user in MongoDB (`role: "seller"`, `sellerStatus: "approved"`) → reloading `/dashboard/seller` now loads the seller dashboard without re-login.
   - Promote another account to `role: "admin"` in MongoDB → `/dashboard/admin` loads; `/dashboard/seller` redirects to `/unauthorized`.
   - Set `isBanned: true` on a logged-in user in MongoDB → next protected request fails with `403 ACCOUNT_BANNED` and the client signs out; signing in again returns `403 ACCOUNT_BANNED` with the error banner.
   - Submit Contact form (valid → success toast; invalid → inline field errors); test mobile navbar hamburger + newsletter form at ~375px.
6. Automated re-run: server `npm run typecheck && npm test && npm run build`; client `npm run lint && npx tsc --noEmit && npm run build`.

### Known limitations & follow-ups

- **Not live-verified yet:** no MongoDB instance or server `.env` was available in this environment, and no `RESEND_API_KEY` was provided. The automated tests cover middleware, validation, RBAC, JWT cryptography, and Better Auth request guards without a database; DB-backed endpoints and browser flows must be smoke-tested as above when credentials/MongoDB are available.
- **Documentation discrepancies found:**
  - `AGENTS.md` references `docs/10-progress-log.md` and `docs/09-technical-decisions.md`, which do not exist; this `docs/progress-log.md` is the actual file and records decisions inline.
  - `docs/api_specification.md` states sign-up returns `201` and duplicate email returns `409`; Better Auth 1.7.31 returns `200` on success and `422` (`USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL`) for duplicates. The client maps this code to a friendly "account already exists" message. This behavior was observed from the installed Better Auth source, not yet from a live database run.
  - API spec lists admin user-management endpoints; per the approved M1 plan these are deferred to M7 (no admin routes are mounted in M1).
  - Roadmap places Wishlist in M4; per the approved M1 plan the wishlist **API** is implemented now, while wishlist UI remains M4.
- **Client `.env` observation:** the local (gitignored) `bechedaw-client/.env` currently contains server-side keys (`MONGODB_URI`, `BETTER_AUTH_SECRET`) and no `NEXT_PUBLIC_*` values. It was left untouched. Client falls back to `http://localhost:5000`/`http://localhost:3000`; recommended to replace that `.env` with the values in `.env.example` and keep server secrets only in `bechedaw-server/.env`.
- **Production cookies/CORS:** localhost:3000 → localhost:5000 is same-site so `SameSite=Lax` works. In production, deploy frontend and API on the same parent domain (e.g. `app.example.com` + `api.example.com`) with HTTPS, or switch to `SameSite=None; Secure`. `trust proxy` is enabled for proxied deployments.
- **Profile updates cannot clear optional fields** (phone, address, profile image) to empty because the server schema rejects empty strings; M1 only sends non-empty changes.
- **Pending/rejected sellers** are redirected away from `/dashboard/seller/profile` to `/dashboard/seller/status`; they can still edit personal details at `/dashboard/user/profile`.
- **Deferred by design:** Google OAuth (FR-009 optional), email verification / forgot-password flows (not in brief/API spec), notification bell (M7), seller application workflow (M2), categories/listings/home sections (M2–M4), checkout/orders (M5), delivery/escrow/reviews (M6), admin governance (M7), AI/analytics (M8).
- **Placeholder social links** in the footer (`x.com/bechedaw`, Facebook, Instagram) are placeholders to be replaced with real accounts before launch.
- No git commits were created for this work.
