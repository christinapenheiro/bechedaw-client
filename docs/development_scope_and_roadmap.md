# Development Scope, Prioritization & Roadmap: Bechedaw.com

**Project:** Bechedaw.com — Community Buy & Sell Marketplace for Pre-Owned Goods  
**Version:** 1.0  
**Source Inputs:** Approved `SRS v1.1` & `Assignment-10_CAT_0004`  
**Prepared By:** Senior Technical Project Manager  

> [!IMPORTANT]
> **MVP Prioritization vs. Final Submission Scope**
> - **MVP** means the *earliest working end-to-end marketplace slice*—built first to validate core flows early and reduce integration risk.
> - **Final Submission** requires **ALL** items in **Section 1 (MVP)**, **Section 2 (Core Assignment)**, and **Section 3 (Advanced — Mandatory Challenges)**, plus deployment and repository rules. **No mandatory assignment requirement has been removed or downgraded.**
> - **Section 4 (Optional)** contains distinction/Phase 2 features that carry no mandatory marks.
> - **No code has been written.**

---

## Priority & Complexity Legend

| Priority | Meaning | Complexity | Meaning |
| :---: | :--- | :---: | :--- |
| **P0** | Critical path — blocks MVP or downstream modules | **Low** | Standard UI/CRUD, minimal edge cases |
| **P1** | Mandatory for Final Submission | **Medium** | Multi-step workflow, RBAC, external API, or state machine |
| **P2** | Optional distinction feature (add if time permits) | **High** | Concurrency, financial idempotency, AI grounding, or complex aggregations |
| **P3** | Deferred to Phase 2 | | |

---

## 1. MVP (Minimum Usable Marketplace)

*Goal: Prove the core marketplace loop end-to-end as early as possible: register → verify seller → approve listing → discover → pay via SSLCommerz → confirm delivery → complete order.*

| Feature Name (SRS Ref) | Business Value | Complexity | Dependencies | Priority | Acceptance Criteria |
| :--- | :--- | :---: | :--- | :---: | :--- |
| **Auth, Sessions & Core Roles** (`FR-007`, `FR-008`, `FR-010`, `FR-012`) | Enables distinct Buyer, Seller, and Admin accounts with persistent login. | Medium | None (Foundation) | **P0** | Users register (`Buy`/`Sell`), log in/out, and keep active sessions across reloads (`AC-001`, `AC-010`). |
| **Global Layout, Navbar, Footer & Error Pages** (`FR-001`, `FR-002`, `FR-004`, `FR-006`) | Establishes brand shell, role-aware navigation, and clean routing/404 handling. | Low | Auth & Sessions | **P0** | Responsive navbar/footer (with X logo), Terms/About/Contact routes, custom 404 & Unauthorized pages render cleanly. |
| **Category Management — Basic CRUD** (`FR-069`) | Required before any listing can be categorized or browsed. | Low | Auth & RBAC | **P0** | Admin creates/edits/deactivates categories; deletion blocked if listings reference the category (`AC-009`). |
| **Seller Onboarding & Verification** (`FR-014`–`FR-016`) | Core trust pillar: ensures only vetted sellers can list products. | Medium | Auth, Private File Storage (5 MB NID) | **P0** | Pending sellers submit business details + NID doc; Admin approves/rejects; rejected users can buy & reapply (`AC-001`). |
| **Listing CRUD & Dual-Status Moderation** (`FR-019`–`FR-024`, `FR-027`) | Supply side of the marketplace with admin safety gate & independent seller availability. | Medium | Seller Verification, Categories, Image Storage | **P0** | Approved sellers create/edit/delete listings (`approvalStatus` + `status`); only `approved`+`active` appear publicly (`AC-002`). |
| **Home Page & Public Listing Discovery** (`FR-003`, `FR-027`) | Lets visitors browse featured/approved products immediately. | Low | Listing CRUD, Categories | **P0** | Dynamic hero, Featured Listings, How It Works, Popular Categories, skeleton loaders, and empty states render properly. |
| **Basic Checkout & SSLCommerz Payment** (`FR-034`, `FR-036`–`FR-038`) | Replaces risky cash transfers with verified BDT online payments and creates confirmed orders. | High | Auth, Listing CRUD, SSLCommerz Sandbox | **P0** | DB-priced checkout redirects to SSLCommerz; verified callback creates `paid` payment + `confirmed` order (`AC-005`). |
| **Basic Order Fulfillment & Dual Delivery Confirmation** (`FR-041`–`FR-045`) | Completes the transaction loop for both Buyer and Seller. | Medium | Checkout & Payment | **P0** | Seller marks shipped/delivered; Buyer marks received/delivered; both confirming transitions order to `completed` (`AC-006`). |
| **Core Role Dashboards (Shell Views)** (`FR-062`–`FR-064` basic) | Gives each role a home to manage orders, listings, and approvals. | Medium | Auth, Listings, Orders | **P0** | Buyer, Seller, and Admin can access their dedicated `/dashboard/*` routes with role enforcement. |

---

## 2. Core Features Required for the Assignment

*All items below are **Mandatory for Final Submission** (`Assignment-10_CAT_0004`). They elevate the MVP into the complete, polished platform.*

| Feature Name (SRS Ref) | Business Value | Complexity | Dependencies | Priority | Acceptance Criteria |
| :--- | :--- | :---: | :--- | :---: | :--- |
| **Verified Reviews & Seller Trust Score** (`FR-050`–`FR-053`) | Builds community trust and accountability post-purchase. | Medium | Dual Delivery (`completed` orders) | **P1** | Only buyers of `completed` orders can review once; mean rating displays on listings; Admin can delete abusive reviews (`AC-007`). |
| **Mandatory Persistent In-App Notifications** (`FR-054`, `FR-055`) | Keeps buyers, sellers, and admins informed on approvals, orders, and payouts. | Medium | Auth, Seller/Listing/Order Events | **P1** | Live toasts + DB-backed unread/read notifications persist across reloads for all lifecycle events (`AC-008`). |
| **Wishlist (User Dashboard Section D)** (`FR-033`) | Increases buyer engagement and repeat visits. | Low | Auth, Listing Details | **P1** | Buyers/sellers save/remove favorite listings, see count on overview, and view items at `/dashboard/user/wishlist`. |
| **Profile Management (Buyer & Seller)** (`FR-013`) | Lets users maintain contact/shipping and business details safely. | Low | Auth | **P1** | Users update profile info; sellers update business info; role/ban escalation payloads rejected (`VAL-013`). |
| **Listing View Counter** (`FR-032`) | Powers popularity sorting and seller insight. | Low | Listing Details | **P1** | View increments once per visitor session per listing, excluding listing owner. |
| **Admin User & Seller Governance** (`FR-018`, `FR-066`, `FR-067`) | Gives Admins control over bad actors, suspensions, bans, and direct seller promotions. | Medium | Auth, Seller Verification, Listings | **P1** | Admin bans/unbans users, suspends/bans sellers (hiding suspended listings), and directly promotes users with audit record. |
| **Admin Listing Moderation & Featured Curation** (`FR-025`, `FR-068`) | Ensures marketplace quality and curated homepage highlights. | Low | Listing CRUD | **P1** | Admin searches/filters/sorts, approves/rejects (with reason), removes, and features/unfeatures listings (`AC-002`). |
| **Admin Orders, Transactions & Review Moderation** (`FR-040`, `FR-070`, `FR-071`) | Full financial and dispute oversight across the marketplace. | Medium | Payment, Orders, Reviews | **P1** | Admin searches/filters orders, inspects all payment transactions, monitors GMV vs. commission, and moderates reviews. |
| **Contact Us Email Delivery** (`FR-005`, `VAL-011`) | Provides a real support channel for community inquiries. | Low | Email Service | **P1** | Valid Contact Us submissions send email to support address and display toast confirmation. |
| **UI Polish, Animations, Confirmations & Responsiveness** (`FR-065`, `FR-072`, `NFR-009`–`NFR-012`) | Meets recruiter-ready visual quality and prevents accidental destructive actions. | Medium | All UI Pages | **P1** | Framer Motion/Motion polish, equal-height cards, skeleton loaders, confirmation dialogs, responsive 375–1440px layouts. |
| **Production Deployment, README & Git Hygiene** (`CON-008`, `CON-009`, `NFR-013`) | Required for grading and live evaluation without errors. | Medium | All Mandatory Features | **P1** | Zero CORS/404/504 errors, route refresh works for all roles, ≥20 client & ≥12 server commits, complete README with credentials. |

---

## 3. Advanced Features (Mandatory Challenges & Hard Engineering)

*All items below are **Mandatory for Final Submission** despite higher engineering complexity.*

| Feature Name (SRS Ref) | Business Value | Complexity | Dependencies | Priority | Acceptance Criteria |
| :--- | :--- | :---: | :--- | :---: | :--- |
| **Challenge 3: BetterAuth + JWT RBAC & IDOR Protection** (`FR-011`, `NFR-001`–`NFR-004`) | Secures every protected endpoint, private NID document, and cross-user boundary. | High | Auth Foundation | **P0** | Express verifies BetterAuth JWTs; pending/rejected sellers blocked from seller APIs; cross-user tampering returns 403/404. |
| **Checkout Reservation Lock, Idempotency & DB Pricing** (`FR-035`, `FR-039`, `NFR-005`–`NFR-007`) | Prevents double-selling single-item goods, tampered prices, and duplicate charges. | High | Checkout & SSLCommerz | **P0** | 15-min checkout lock prevents race conditions; tampered prices ignored; duplicate callbacks create zero extra orders (`AC-005`). |
| **Escrow Hold & Admin Manual Delivery Override** (`FR-045`, `FR-046`) | Protects buyers until receipt is confirmed and unblocks stalled disputes safely. | High | Dual Delivery Confirmation, Orders | **P1** | Funds stay held until both confirm (`completed`); Admin can manually resolve stalled single-party `delivered` orders with audit trail. |
| **Automated SSLCommerz Refund API & Cancellation Flow** (`FR-047`–`FR-049`) | Gives buyers safe recourse and automates gateway refunds cleanly. | High | SSLCommerz Payment, Orders, Notifications | **P1** | Buyers request refund on `confirmed`/`shipped` orders; Admin approval invokes SSLCommerz Refund API automatically & records ref. |
| **Challenge 2: Backend Search, Filter, Sort & Pagination** (`FR-028`–`FR-031`, `NFR-008`) | Enables fast, structured discovery across large pre-owned catalogs. | Medium | Listing CRUD | **P1** | Keyword, category, price range, condition, location, sort (price/newest/views), and pagination (≥2 pages) run strictly via MongoDB queries (`AC-003`). |
| **Challenge 4: MongoDB Aggregation Analytics** (`FR-062`–`FR-064`, `CON-006`) | Delivers real-time GMV, escrow, listing, category, and seller-approval intelligence. | High | Orders, Payments, Listings, Seller Apps | **P1** | All Buyer/Seller/Admin KPIs & 6/12-month trend charts load from backend MongoDB aggregation pipelines (`AC-009`). |
| **Challenge 1: *Bechedaw Assistant* (AI Shopping Assistant)** (`FR-057`–`FR-061`, `BR-015`) | Differentiating conversational discovery that helps buyers find real goods faster. | High | Search/Listings Data, Backend AI Proxy (Gemini) | **P1** | Floating chat drawer recommends only real approved/active items (no hallucinations), answers FAQs, hides API keys, handles errors & rate limits (`AC-004`). |

---

## 4. Optional Features (Distinction & Phase 2)

*No mandatory marks depend on these. Include only after all **MVP + Core + Advanced Mandatory** milestones are tested and stable.*

| Feature Name (SRS Ref) | Business Value | Complexity | Dependencies | Priority | Acceptance Criteria |
| :--- | :--- | :---: | :--- | :---: | :--- |
| **PDF Invoice / Receipt Download** (`FR-073`) | Professional post-purchase proof for buyers. | Low | Orders, Payments | **P2** | Buyers download a PDF receipt matching order ID, transaction ID, amount (BDT), and seller info. |
| **Automated Email Notifications** (`FR-056`) | Off-platform alerts for orders, payments, approvals, and rejections. | Low | Notifications, Email Service | **P2** | Sandbox emails trigger on key lifecycle events without blocking primary request flows. |
| **Google Social Login** (`FR-009`) | Reduces signup friction for new buyers. | Medium | BetterAuth OAuth Config | **P2** | New Google users sign in cleanly and default to `role = user`. |
| **Wishlist Price-Drop Alerts** (`FR-074`) | Drives conversion on saved items. | Medium | Wishlist, Listing Edit, Notifications | **P2** | Lowering price on a wishlisted item creates a notification for affected buyers. |
| **Real-Time Buyer-Seller Messaging** (`FR-075`) | Lets buyers ask item questions before buying. | High | Auth, Listings, WebSocket/Realtime Layer | **P3** | Authenticated buyer & seller exchange real-time messages tied to a listing. |
| **Seller-Paid Listing Promotion (`isPromoted`)** (`FR-026`, `FR-076`) | Future monetization channel for higher seller visibility. | High | Listings, SSLCommerz Payment | **P3 (Phase 2)** | Separate `isPromoted` field reserved now; paid promotion checkout & UI built in Phase 2. |

---

## 5. Dependency Sequencing (What Must Be Built First)

The critical build order is strictly layered so no feature is built on missing foundations:

```mermaid
flowchart LR
  M0["M0: Project Setup & Env"] --> M1["M1: Auth + JWT RBAC + Layout"]
  M1 --> M2["M2: Categories + Seller Verification + Storage"]
  M2 --> M3["M3: Listing CRUD + Dual-Status Moderation"]
  M3 --> M4["M4: Search/Filter/Sort + Wishlist + Home"]
  M3 --> M5["M5: SSLCommerz Checkout + Lock + Idempotency"]
  M5 --> M6["M6: Dual Delivery + Escrow + Refunds + Reviews"]
  M2 --> M7["M7: Notifications + Admin Governance"]
  M6 --> M7
  M4 --> M8["M8: AI Assistant + Aggregation Analytics"]
  M7 --> M8
  M8 --> M9["M9: Optional Polish + Prod Deployment"]
```

### Hard Prerequisites Summary
1. **Auth & JWT RBAC (`M1`)** must precede **every** private dashboard, API, and seller/admin workflow.
2. **Categories + Private File Storage (`M2`)** must precede **Seller Applications** (NID upload) and **Listing Creation** (category reference + product images).
3. **Dual-Status Listing Moderation (`M3`)** must precede **Home/Search/AI recommendations** and **Checkout**.
4. **SSLCommerz Verified Payment & Order Creation (`M5`)** must precede **Fulfillment, Dual Delivery Confirmation, Escrow Release, Refunds, and Reviews**.
5. **Dual Delivery Confirmation (`completed`) (`M6`)** must precede **Verified Reviews & Trust Score** and **Escrow Release Analytics**.
6. **Populated Domain Events (`M5`–`M6`)** must precede **Aggregation Analytics (`M8`)** and **AI Assistant live-listing grounding (`M8`)**.

---

## 6. Milestone-Based Implementation Roadmap

> *Suggested pacing assumes a focused 2–3 week solo/assignment sprint. Dates are intentionally relative so you can adjust to your actual deadline.*

| Milestone | Scope Included | Key Exit Criteria | Gate Status | Target Commits (Cumulative) |
| :--- | :--- | :--- | :---: | :---: |
| **M0: Foundation** | Repo setup (Client/Server), env vars, BetterAuth + MongoDB connection, shared validation/error handling, base modular architecture. | Both apps start cleanly; zero secrets in repo; health endpoint live. | Prep | Client: 2 / Server: 2 |
| **M1: Identity, RBAC & Shell** | Auth (`Buy`/`Sell`), BetterAuth JWT middleware, RBAC + IDOR guards, global Navbar/Footer, 404/Unauthorized, Contact Us email. | All 3 roles log in, persist session on refresh, and hit role-protected APIs safely. | Prep | Client: 5 / Server: 4 |
| **M2: Onboarding & Categories** | Category CRUD (with delete guard), private 5 MB NID storage, Seller Status & Become a Seller flows, Admin Seller Review. | Pending sellers blocked; approved sellers gain dashboard access; NID stays private. | Prep | Client: 7 / Server: 6 |
| **M3: Listings & Moderation** | Listing CRUD, dual status (`approvalStatus` + `status`), image uploads, soft delete, Admin moderation & `isFeatured`. | Only `approved` + `active` + non-deleted listings appear publicly. | Prep | Client: 10 / Server: 8 |
| **M4: Discovery & Storefront** | Home Page (dynamic sections + skeletons), Listing Details + views, Wishlist, **Challenge 2** (backend search/filter/sort/pagination). | Users discover listings across ≥2 paginated pages purely via backend queries. | Prep | Client: 13 / Server: 9 |
| **M5: Checkout & Payments** | Checkout page, 15-min lock, DB pricing, **SSLCommerz** integration, server-side verification, idempotency, order creation on `paid`. | Sandbox payment creates verified `paid`/`confirmed` order; duplicate callbacks blocked. | **MVP Ready** *(with basic M6 view)* | Client: 15 / Server: 11 |
| **M6: Fulfillment, Escrow & Reviews** | Seller ship/delivered, Buyer received/delivered, `completed` + escrow release, Admin manual override, **SSLCommerz Refund API**, Reviews & Trust Score. | Full order lifecycle (confirm → ship → dual confirm → complete → review + refund) verified. | Core Complete | Client: 18 / Server: 13 |
| **M7: Governance & Notifications** | Mandatory persistent in-app Notifications, Admin User/Seller suspend/ban & promotion audit, Admin Orders/Transactions/Reviews views. | All dashboards handle full oversight; notifications persist across reloads. | Core Complete | Client: 20 / Server: 15 |
| **M8: AI & Analytics Challenges** | **Challenge 1** (*Bechedaw Assistant* + rate limit + grounding) & **Challenge 4** (MongoDB aggregation pipelines + 6/12-mo charts). | AI recommends only real items with zero key leaks; all charts powered by DB aggregations. | **All Mandatory Complete** | Client: 22 / Server: 17 |
| **M9: Optional Polish & Launch** | Selected **P2** distinction items (e.g., PDF receipt, email alerts), Framer Motion polish, responsive QA, production deploy, README & test creds. | Live production URL passes CORS, refresh, RBAC, and SSLCommerz checks with zero errors. | **Final Submission Ready** | Client: 24+ / Server: 18+ |

---

## 7. Key Project Risks & Mitigations

| Risk | Likelihood | Impact | Mitigation |
| :--- | :---: | :---: | :--- |
| **SSLCommerz callback/refund delays in production** | Medium | High | Integrate and test sandbox early in **M5**; verify callback URLs and IPN handling before UI polish. |
| **Race conditions / duplicate orders during checkout** | Medium | High | Enforce unique transaction ID constraint + 15-minute reservation lock from day one of **M5**. |
| **AI Assistant hallucinating prices or unavailable items** | Medium | High | Always query MongoDB first with strict filters and pass only matched records as grounding context; instruct AI to say "none found" when empty. |
| **Scope creep from optional features** | High | Medium | Strictly freeze **P2/P3** items until **M8** passes end-to-end QA. |
| **Production CORS / Auth refresh failures** | Medium | High | Deploy early after **M1** and **M5** (not only at the end) to catch cookie/JWT/CORS issues immediately. |

---

## Next Step

Please review and approve this **Development Scope, Prioritization & Roadmap** document. Once approved, we can proceed to the **Database Schema Design & ERD** (no coding until design is finalized).
