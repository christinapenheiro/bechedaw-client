# Software Requirements Specification (SRS): Bechedaw.com

**Project:** Bechedaw.com — Community Buy & Sell Marketplace for Pre-Owned Goods  
**Version:** 1.1 (All Requirements Locked — Approved for Design)  
**Baseline Inputs:** `Assignment-10_CAT_0004` & Approved `Project Discovery Document v2`  
**Prepared By:** Senior Software Engineer & Requirements Analyst  

> [!IMPORTANT]
> **Scope & Status Legend**
> - **Mandatory:** Required for the core release per the brief or client-confirmed decisions.
> - **Optional:** Explicitly marked optional or Phase 2 distinction scope.
> - **Requires Clarification:** Ambiguous, partially defined, or dependent on a final business/operational confirmation—**not silently resolved**.
> - Items marked *(v2 Default)* reflect delegated defaults recorded in Discovery Baseline v2; if you want any changed before design begins, flag them during this review.
> - **No code and no database schema design** are included in this document.

---

## 1. Functional Requirements (FR)

### 1.1 Public Pages, Navigation & Layout

| ID | Requirement | Responsible Actor / Component | Verification Method | Status |
| :--- | :--- | :--- | :--- | :--- |
| **FR-001** | The system shall display a responsive global navbar containing the Bechedaw.com logo/name, navigation links (Home, Browse Listings, Categories, About Us, Contact), a product search bar, Login/Register buttons (when logged out), and a profile avatar dropdown menu (when logged in: role-specific Dashboard, My Listings for sellers only, My Orders, Profile Settings, Logout) with a mobile hamburger menu. | UI / Navigation Module; Visitor, User, Seller, Admin | Inspect navbar on desktop, tablet, and mobile breakpoints in both unauthenticated and authenticated states for all three roles. | Mandatory |
| **FR-002** | The system shall display a global footer containing logo, short description, quick navigation links, About Us / Contact / Terms links, contact info, social media links (using the new X logo), copyright notice, and a newsletter subscription UI. | UI / Layout Module | Visual inspection across public pages; verify links navigate correctly and X logo is used. | Mandatory |
| **FR-003** | The system shall render a Home Page containing: Hero Banner (CTAs: "Start Selling", "Explore Listings"), dynamic Featured Listings section (with skeleton loader and empty state), 4-step "How Bechedaw.com Works", Popular Categories cards, "Why Choose Bechedaw.com?" highlights, dynamic customer testimonials (if available), a seller CTA banner, and smooth scroll/hover animations. | Public Web Client; Listing & Review Services | Load Home Page with populated and empty data; verify dynamic fetch, skeleton loaders, empty state, and CTA navigation. | Mandatory |
| **FR-004** | The system shall provide dedicated public pages for Browse Listings, Listing Details, Categories, About Us, Contact Us, Terms & Conditions, Custom 404 Not Found, and Unauthorized Access. | Public Web Client / Routing | Navigate to every route and verify rendered content, navigation links, and return-to-home actions on error pages. | Mandatory |
| **FR-005** | The system shall allow visitors to submit an inquiry form on the Contact Us page, deliver the inquiry **via email** to the platform support address, and display a confirmation/error toast. | Visitor; Contact / Email Service | Submit valid and invalid contact forms; confirm email dispatch and user feedback. | Mandatory |
| **FR-006** | The newsletter subscription section in the footer shall operate as UI-only without requiring backend persistence. | UI / Footer Component | Submit email in footer form and verify visual feedback without backend error. | Mandatory |

### 1.2 Authentication, Sessions & Account Lifecycle

| ID | Requirement | Responsible Actor / Component | Verification Method | Status |
| :--- | :--- | :--- | :--- | :--- |
| **FR-007** | The system shall allow visitors to register with name, unique email, password, profile image, and account intent (`Buy` or `Sell`). Selecting `Buy` activates the account immediately as a Buyer (`User`). Selecting `Sell` creates a `Seller` account in `pending` status that cannot sell until approved. | Visitor; Auth Service (BetterAuth) | Register both Buy and Sell accounts; verify immediate Buyer access and restricted Seller pending state. | Mandatory |
| **FR-008** | The system shall allow users to log in with registered email and password and display meaningful error messages for invalid credentials or banned accounts. | User, Seller, Admin; Auth Service | Attempt login with valid, invalid, and banned credentials; confirm expected access or error message. | Mandatory |
| **FR-009** | The system shall allow users to log in using Google social login. New Google accounts default to Buyer (`User`) role *(v2 Default)*. | Visitor; Auth Service (Google OAuth) | Complete Google OAuth login; confirm session creation and default Buyer role. | Optional |
| **FR-010** | The system shall maintain authenticated sessions across browser reloads and route refreshes without redirecting logged-in users to the login page. | Auth Service; Web Client | Log in as each role, navigate to private dashboard routes, hard-refresh the browser, and verify session persists. | Mandatory |
| **FR-011** | The system shall issue and verify JWT tokens via BetterAuth for all protected backend API requests. | Auth Service; Express Auth Middleware | Call protected APIs with valid, expired, missing, and tampered tokens; verify only valid tokens succeed. | Mandatory |
| **FR-012** | The system shall provide secure logout functionality that terminates the active session and clears client authentication state. | User, Seller, Admin; Auth Service | Click Logout; verify protected routes and APIs are no longer accessible until re-authentication. | Mandatory |
| **FR-013** | The system shall allow authenticated Buyers and Sellers to view and update their profile information (name, profile image, phone, address; Sellers can also update business name and business description). | User, Seller; Profile Service | Update fields on `/dashboard/user/profile` and `/dashboard/seller/profile`; reload and verify persistence. | Mandatory |

### 1.3 Seller Onboarding & Verification

| ID | Requirement | Responsible Actor / Component | Verification Method | Status |
| :--- | :--- | :--- | :--- | :--- |
| **FR-014** | The system shall require users who registered directly with `Sell` intent (`pending` status) to view a Seller Status page and submit business details and identity document (`businessName`, `businessDescription`, `nidOrDocument`) before Admin can approve them *(v2 Default)*. | Pending Seller; Seller Application Service | Register as Seller, log in, confirm blocked access to listing creation, and verify application submission prompt on status page. | Mandatory |
| **FR-015** | The system shall allow existing Buyers (`User`) to apply for Seller status via `/dashboard/user/become-seller` by submitting business name, business description, and NID/document upload, and to view their existing application status (`pending`, `approved`, or `rejected`). | User (Buyer); Seller Application Service | Submit application as Buyer; verify status displays `pending`, and approved users redirect to Seller Dashboard. | Mandatory |
| **FR-016** | The system shall allow Admin to review pending seller applications (including viewing the submitted NID/document securely) and either **Approve** or **Reject** them with an optional/required rejection reason. | Admin; Admin Seller Service | Approve one application and reject another as Admin; verify role/status changes and notifications. | Mandatory |
| **FR-017** | The system shall allow a rejected seller applicant to remain able to buy as a regular User and to submit a new application after correcting their information *(v2 Default)*. | Rejected Seller / User; Seller Application Service | Reject an application; verify buyer purchase works and user can reapply. | Mandatory |
| **FR-018** | The system shall allow Admin to promote any existing Buyer (`User`) directly to approved `Seller` from User Management, recording an auditable promotion entry *(v2 Default)*. | Admin; Admin User Service | Promote a Buyer to Seller as Admin; verify immediate Seller Dashboard access and audit record creation. | Mandatory |

### 1.4 Listing Management & Moderation

| ID | Requirement | Responsible Actor / Component | Verification Method | Status |
| :--- | :--- | :--- | :--- | :--- |
| **FR-019** | The system shall allow **approved** (non-suspended, non-banned) Sellers to create a product listing with title, description, category, condition (`new`, `like-new`, `used`, `refurbished`), price (in BDT), structured location, images, and optional quantity (default `1` for pre-owned). | Approved Seller; Listing Service | Create a listing with valid data; verify it is saved with admin moderation status `pending` and is hidden from public Browse. | Mandatory |
| **FR-020** | The system shall track two separate status dimensions on every listing: **admin approval status** (`pending`, `approved`, `rejected`) and **seller availability status** (`active`, `pending`, `sold`). | Listing Service; Seller; Admin | Confirm listing creation sets approval=`pending`; admin approval sets approval=`approved`; seller toggles availability status independently. | Mandatory |
| **FR-021** | The system shall allow Admin to approve or reject pending listings (with a rejection reason on rejection) and remove inappropriate listings. | Admin; Admin Listing Service | Approve and reject listings as Admin; verify public visibility changes and seller notifications fire. | Mandatory |
| **FR-022** | The system shall allow approved Sellers to view all of their own listings with title, price, both statuses, view count, and creation date. | Approved Seller; Seller Listing Service | Log in as Seller A and verify only Seller A's listings appear. | Mandatory |
| **FR-023** | The system shall allow Sellers to edit their own listings. Material edits (`title`, `description`, `images`, `category`, `condition`) on an already-approved listing reset admin approval to `pending` *(v2 Default)*, and edits never alter historical order snapshots. | Approved Seller; Listing Service | Edit an approved listing and verify moderation status resets to `pending` while an existing order still displays the original price/title. | Mandatory |
| **FR-024** | The system shall allow Sellers to delete their own listings using a confirmation dialog. Deleting a listing with historical orders must **soft-delete (archive)** it so historical orders, payments, and reviews remain intact *(v2 Default)*. | Approved Seller; Listing Service | Delete a listing with an associated order; verify it disappears from public views while the order history stays readable. | Mandatory |
| **FR-025** | The system shall allow Admin to mark/unmark approved listings as **Featured** (admin curation) for homepage placement. | Admin; Admin Listing Service | Feature and unfeature a listing as Admin; verify Home Page Featured Listings updates dynamically. | Mandatory |
| **FR-026** | The system shall reserve a separate optional **Promotion** attribute (`isPromoted` / promotion metadata) distinct from Admin `isFeatured` curation. The **paid seller promotion workflow is deferred to Phase 2**. | Seller / Admin; Listing Service | Confirm field/attribute separation; paid promotion UI deferred to Phase 2. | Optional (Phase 2) |
| **FR-027** | The system shall display complete listing details on `/listings/[id]`, including images, title, description, price (BDT), category, condition badge, location, seller profile info & trust score (average rating + review count), and a "Buy Now" button (disabled for sold/unavailable/own listings). | Visitor, User, Seller; Public Listing Client | Open active, sold, and own listing detail pages; verify displayed info and Buy Now button state. | Mandatory |

### 1.5 Discovery, Advanced Search & Wishlist

| ID | Requirement | Responsible Actor / Component | Verification Method | Status |
| :--- | :--- | :--- | :--- | :--- |
| **FR-028** | The system shall provide backend-powered keyword search matching listing title and description. | Public Client; Search API | Query keywords against title and description; verify network request hits backend and returns matching records only. | Mandatory |
| **FR-029** | The system shall provide backend-powered filtering by category, minimum/maximum price range (BDT), condition, and location. | Public Client; Search API | Apply single and combined filters; verify results match every filter criterion via backend query. | Mandatory |
| **FR-030** | The system shall provide backend-powered sorting by price (Low-to-High, High-to-Low), newest, and popularity (views). | Public Client; Search API | Switch sort options and verify backend response order matches expected ranking. | Mandatory |
| **FR-031** | The system shall provide backend-powered pagination (minimum 2 pages supported; default 12 listings per page *(v2 Default)*). | Public Client; Search API | Seed >12 listings, navigate across page 1 and page 2, verify page boundaries and total counts. | Mandatory |
| **FR-032** | The system shall increment a listing's view count once per visitor session when viewing details, excluding views by the listing's own seller *(v2 Default)*. | Public Client; Listing Service | Reload listing detail as a visitor twice (expect +1) and once as owner (expect +0). | Mandatory |
| **FR-033** | The system shall allow authenticated Buyers and Sellers to save/remove listings in their Wishlist and view saved items on `/dashboard/user/wishlist` (User Dashboard Section D). | User, Seller; Wishlist Service | Add and remove items from Listing Details/cards; confirm Wishlist count on overview and list on `/dashboard/user/wishlist`. | Mandatory |

### 1.6 Checkout, SSLCommerz Payment & Order Creation

| ID | Requirement | Responsible Actor / Component | Verification Method | Status |
| :--- | :--- | :--- | :--- | :--- |
| **FR-034** | The system shall allow an authenticated Buyer (or Seller buying someone else's item) to click **Buy Now**, review the listing summary on `/checkout/[listingId]`, confirm shipping address/contact details, and initiate payment. | User, Seller (as buyer); Checkout Client | Complete checkout form on a valid listing; verify redirect to SSLCommerz sandbox gateway. | Mandatory |
| **FR-035** | The system shall retrieve the authoritative item price (in BDT) strictly from the backend database—never trusting frontend-submitted prices—and place a 15-minute checkout reservation lock on single-quantity items to prevent concurrent double purchases *(v2 Default)*. | Order / Payment Service | Attempt checkout with a tampered price in request payload (verify DB price is used) and test two concurrent checkouts on a qty-1 listing. | Mandatory |
| **FR-036** | The system shall integrate **SSLCommerz** as the primary payment gateway (in BDT) with a pre-payment pending transaction intent record and unique transaction ID. | Payment Service; SSLCommerz | Initiate checkout and confirm pending payment record with unique transaction ID is created prior to redirect. | Mandatory |
| **FR-037** | Upon return from SSLCommerz to the backend callback route, the system shall verify the payment response **server-side** with SSLCommerz before trusting payment success. | Payment Service | Simulate valid, failed, cancelled, and spoofed callbacks; verify only server-verified success proceeds. | Mandatory |
| **FR-038** | Only after successful server-side payment verification, the system shall mark the payment `paid`, **create the Order** with `paymentStatus = paid` and `status = confirmed` (per Page 2 Step 6 / Client Decision C3), snapshot listing title/price, decrement stock / mark listing `sold` if stock reaches `0`, and place funds on **escrow hold**. | Order & Payment Services | Complete sandbox payment; verify payment record is `paid`, new order is created with `confirmed`/`paid`, listing becomes `sold`, and escrow is marked held. | Mandatory |
| **FR-039** | The system shall prevent duplicate payment processing and multiple successful payments for the same checkout/order, and reject payment initiation for invalid, already-sold, or cancelled items. | Payment Service | Replay a valid callback twice and try paying an already-sold listing; confirm duplicate order/charge is prevented. | Mandatory |
| **FR-040** | The system shall display payment/transaction history in the Buyer, Seller, and Admin dashboards with transaction ID, order ID, amount (BDT), method, and payment status. | User, Seller, Admin; Payment Service | Complete a purchase and verify matching transaction data renders in all three dashboards. | Mandatory |

### 1.7 Order Fulfillment, Dual Delivery Confirmation & Escrow

| ID | Requirement | Responsible Actor / Component | Verification Method | Status |
| :--- | :--- | :--- | :--- | :--- |
| **FR-041** | The system shall allow Buyers to view all orders placed (`/dashboard/user/orders` and Seller `/dashboard/seller/purchases`) and view full order details including timeline, seller info, amount, payment status, and order status. | User, Seller (as buyer); Order Service | Place an order and inspect list + detail views and status timeline. | Mandatory |
| **FR-042** | The system shall allow Sellers to view incoming sales orders (`/dashboard/seller/sales`) showing buyer info, amount, payment status, and order status. | Approved Seller; Order Service | Log in as Seller and confirm incoming paid orders appear with accurate buyer/payment info. | Mandatory |
| **FR-043** | The system shall allow the Seller to mark a `confirmed` order as **`shipped`** (with optional courier/tracking info) or **`shipped and delivered`** (setting seller delivery confirmation and timestamp). | Approved Seller; Order Service | Mark an order shipped and verify timeline updates and buyer receives notification. | Mandatory |
| **FR-044** | The system shall allow the Buyer to mark an order as **`Received / Delivered`** (setting buyer delivery confirmation and timestamp). | User / Buyer; Order Service | Confirm delivery as Buyer; verify buyer confirmation flag/timestamp is stored and notification fires. | Mandatory |
| **FR-045** | When **only one** party confirms delivery, the order status shall transition to `delivered` (awaiting counterpart confirmation) and escrow shall **remain held**. When **both** Buyer and Seller have confirmed delivery, the order status shall automatically transition to **`completed`** and the **escrow hold shall end** *(Client Decisions C1 & C2)*. | Order & Escrow Service | Test both sequences (Seller-first then Buyer; Buyer-first then Seller); confirm `completed` and escrow release occur only after both confirm. | Mandatory |
| **FR-046** | If one party confirms delivery (`delivered`) and the counterpart does not respond, resolution shall require **Admin manual override** (with audit trail) to transition the order to `completed` (releasing escrow) or `refunded`. | Admin; Admin Order Service | Trigger Admin manual override on a single-party `delivered` order; verify status updates, escrow release/refund, and both parties notified. | Mandatory |

### 1.8 Cancellations & Refunds

| ID | Requirement | Responsible Actor / Component | Verification Method | Status |
| :--- | :--- | :--- | :--- | :--- |
| **FR-047** | The system shall allow Buyers to submit a cancellation/refund request with a reason on `confirmed` or `shipped` orders (prior to `completed`). | User / Buyer; Order Service | Submit refund request on a confirmed order; verify request status is visible to Admin. | Mandatory *(v2 Default)* |
| **FR-048** | The system shall allow Admin to review, approve, or reject cancellation/refund requests in `/dashboard/admin/orders`, updating order status to `cancelled`/`refunded` and payment status to `refunded` when approved. | Admin; Admin Order Service | Process a refund request as Admin; verify order/payment statuses update and both parties are notified. | Mandatory |
| **FR-049** | When Admin approves a refund request, the system shall **automatically** trigger the **SSLCommerz Refund API**, store the gateway refund reference, and update order/payment statuses to `refunded` only after verified refund response. | Admin; Payment Service (SSLCommerz) | Approve a refund request in sandbox; confirm Refund API call succeeds and refund reference is recorded. | Mandatory |

### 1.9 Reviews & Ratings

| ID | Requirement | Responsible Actor / Component | Verification Method | Status |
| :--- | :--- | :--- | :--- | :--- |
| **FR-050** | The system shall allow a Buyer to submit a review (rating 1–5 and comment) **only** for orders with status **`completed`**, and strictly **once per order**. | User, Seller (as buyer); Review Service | Attempt reviewing a `confirmed`/`shipped`/one-party `delivered` order (expect blocked); review a `completed` order twice (expect 1st succeeds, 2nd rejected). | Mandatory |
| **FR-051** | The system shall allow Buyers to view all reviews they have submitted on `/dashboard/user/reviews`. | User / Buyer; Review Service | Submit a review and confirm it appears in My Reviews. | Mandatory |
| **FR-052** | The system shall compute and display seller trust scores based on verified buyer reviews (mean rating 1.0–5.0 + review count *(v2 Default)*). | Review Service; Listing Details | Add two reviews (e.g., 5 and 3 stars) and confirm seller trust score displays 4.0 (2 reviews). | Mandatory |
| **FR-053** | The system shall allow Admin to view all platform reviews on `/dashboard/admin/reviews` and remove abusive or fraudulent reviews (recalculating affected seller ratings). | Admin; Admin Review Service | Delete a review as Admin; confirm it disappears publicly and seller average updates. | Mandatory |

### 1.10 Notifications

| ID | Requirement | Responsible Actor / Component | Verification Method | Status |
| :--- | :--- | :--- | :--- | :--- |
| **FR-054** | The system shall display immediate toast notifications for successful and failed user actions across the frontend. | Web Client / Toast Module | Trigger success and validation/API error actions; verify toast feedback appears. | Mandatory |
| **FR-055** | The system shall create and store **persistent in-app notifications** (visible in a notification center/dashboard with read/unread state) for: seller application approved/rejected, listing approved/rejected, order placed, payment verified, order shipped/delivered/completed, and refund status updates. | Notification Service; All Roles | Trigger each lifecycle event; confirm recipient sees persistent notification across browser reloads and can mark as read. | Mandatory |
| **FR-056** | The system shall send automated **email notifications** for order confirmations, payment success, listing approvals, and seller application decisions. | Notification / Email Service | Trigger events and inspect outgoing sandbox email inbox. | Optional |

### 1.11 AI Shopping Assistant (*Bechedaw Assistant*)

| ID | Requirement | Responsible Actor / Component | Verification Method | Status |
| :--- | :--- | :--- | :--- | :--- |
| **FR-057** | The system shall provide a conversational chat UI (floating drawer across public pages *(v2 Default)*) named **Bechedaw Assistant** with loading indicators and graceful error states. | Visitor, User, Seller; Web Client | Open chat widget, send a message, verify loading indicator renders and API errors show friendly fallback text. | Mandatory |
| **FR-058** | The assistant shall interpret natural-language shopping requests (e.g., *"I need a used iPhone under 30,000 BDT in Dhaka"*), query actual approved & active platform listings, and return grounded recommendations without inventing listings, prices, or availability. | AI Service (Gemini API default) | Ask for matching and non-existent products; verify returned items exist in live data and no fake listings/prices are fabricated. | Mandatory |
| **FR-059** | The assistant shall suggest relevant categories and answer FAQs about buying, selling, conditions, pricing, payments, escrow, and reviews. | AI Service | Ask FAQ questions (e.g., how escrow works, how to become a seller) and confirm accurate platform-aligned answers. | Mandatory |
| **FR-060** | All AI provider calls shall route strictly through the backend, exposing only non-sensitive public listing/platform data and never leaking API keys or private user/NID/order info. | Backend AI Proxy | Inspect browser network/bundle for API keys (expect none) and prompt the AI for another user's email/NID (expect refusal). | Mandatory |
| **FR-061** | The assistant shall apply basic backend rate limiting (e.g., 20 requests/min/IP or user *(v2 Default)*) and keep conversation history per browser session. | Backend AI Proxy | Exceed request threshold and verify graceful rate-limit response. | Mandatory |

### 1.12 Dashboards & Analytics

| ID | Requirement | Responsible Actor / Component | Verification Method | Status |
| :--- | :--- | :--- | :--- | :--- |
| **FR-062** | The **User (Buyer) Dashboard** (`/dashboard/user`) shall display total orders placed, total amount spent (BDT), wishlist count, recent orders, and recent reviews. | User; Analytics Service | Compare displayed counts/totals against known buyer transactions. | Mandatory |
| **FR-063** | The **Seller Dashboard** (`/dashboard/seller`) shall display total listings by status (`active`, `pending`, `sold`), total orders received, total sales revenue (BDT, distinguishing held escrow vs. released completed funds), pending shipments, recent orders, and monthly revenue trends. | Approved Seller; Analytics Service | Compare dashboard figures against backend aggregation output for seeded seller data. | Mandatory |
| **FR-064** | The **Admin Dashboard** (`/dashboard/admin`) shall display platform-wide statistics generated via **MongoDB aggregation pipelines**: total users, total sellers (`pending` + `approved`), total listings (`active`, `pending`, `sold`), total orders, GMV / total revenue (clearly labeled separately from platform commission *(v2 Default)*), monthly listing & order trends (default 6 months, toggle 12), popular categories by listing count, and pending seller application counts/approval trends. | Admin; Analytics Service | Inspect network response to verify backend aggregation; verify figures match seeded dataset across all charts and KPI cards. | Mandatory |
| **FR-065** | Charts and data visualizations across all three dashboards shall adapt cleanly to mobile, tablet, and desktop screen sizes with proper empty and loading states. | Web Client / Charts | Test dashboards at 375px, 768px, and 1440px widths with and without data. | Mandatory |

### 1.13 Admin Governance & Category Management

| ID | Requirement | Responsible Actor / Component | Verification Method | Status |
| :--- | :--- | :--- | :--- | :--- |
| **FR-066** | The system shall allow Admin to list, search (by name/email), view details/orders of, **ban/unban**, and promote Buyer (`User`) accounts on `/dashboard/admin/users`. | Admin; Admin User Service | Search user, view orders, ban/unban, verify banned user cannot log in or transact. | Mandatory |
| **FR-067** | The system shall allow Admin to view all seller accounts on `/dashboard/admin/sellers`, filter by seller status (`pending`, `approved`, `rejected`), review applications, view each seller's listings/sales, and **suspend** (temporary, hides listings) or **ban** (blocks login/actions) approved sellers *(v2 Default)*. | Admin; Admin Seller Service | Suspend a seller (verify listings disappear publicly) and ban a seller (verify login blocked while Admin still views open orders). | Mandatory |
| **FR-068** | The system shall allow Admin to view, search, filter, sort, approve, reject, feature/unfeature, and remove any listing across the platform on `/dashboard/admin/listings`. | Admin; Admin Listing Service | Perform each action and verify public marketplace visibility updates immediately. | Mandatory |
| **FR-069** | The system shall allow Admin full CRUD (create, read, update, deactivate/activate, delete) on product categories (`/dashboard/admin/categories`), and **prevent deletion** of any category that has listings attached. | Admin; Category Service | Attempt deleting a category with listings (expect blocked with clear message) and an empty category (expect success). | Mandatory |
| **FR-070** | The system shall allow Admin to search all platform orders by order ID or user, filter by status, payment status, and date, view details, and manage refund requests on `/dashboard/admin/orders`. | Admin; Admin Order Service | Apply each search/filter combination and inspect matching orders. | Mandatory |
| **FR-071** | The system shall allow Admin to view all payment transactions on `/dashboard/admin/transactions` (transaction ID, order ID, buyer, seller, amount, method, status) and monitor platform-wide GMV/revenue. | Admin; Admin Payment Service | Verify all verified/failed/refunded payment records are visible to Admin only. | Mandatory |
| **FR-072** | The system shall require confirmation dialogs for destructive or high-impact actions (deleting listings, cancelling/refunding orders, banning/suspending accounts, removing reviews/categories). | Web Client | Trigger each destructive action and verify confirmation prompt precedes execution. | Mandatory |

### 1.14 Optional Distinction Features

| ID | Requirement | Responsible Actor / Component | Verification Method | Status |
| :--- | :--- | :--- | :--- | :--- |
| **FR-073** | The system may provide downloadable **PDF invoices/receipts** for paid orders on Buyer Order Details. | User, Seller (as buyer); Receipt Service | Click Download Receipt on a paid order and verify generated PDF details match order/transaction. | Optional |
| **FR-074** | The system may support **Wishlist price-drop notifications** when a seller lowers the price of a wishlisted item. | Notification Service | Lower price on a wishlisted item and verify alert is triggered. | Optional |
| **FR-075** | The system may support **Real-Time Messaging** (in-app buyer-seller chat on a listing). | User, Seller; Messaging Module | Exchange messages between buyer and seller on a listing in real time. | Optional |
| **FR-076** | The system may allow Sellers to pay to **promote** a listing (`isPromoted`) for elevated visibility. | Approved Seller; Payment Service | Complete promotion purchase and verify `isPromoted` flag toggles without affecting Admin `isFeatured`. | Optional |

---

## 2. Non-Functional Requirements (NFR)

| ID | Category | Requirement | Responsible Component | Verification Method | Status |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **NFR-001** | Security | All private backend APIs shall enforce JWT verification (via BetterAuth) and strict server-side RBAC checks. | Express Middleware | Automated/manual API tests with missing, invalid, and wrong-role tokens (expect HTTP 401/403). | Mandatory |
| **NFR-002** | Security | The system shall prevent **IDOR** (cross-user access): users/sellers must never read or mutate another user's orders, listings, reviews, wishlist, or seller applications by manipulating URLs or payloads. | All Protected API Controllers | Attempt accessing/editing User B's resources with User A's token (expect HTTP 403/404). | Mandatory |
| **NFR-003** | Security | Sensitive secrets (database URI, JWT secrets, SSLCommerz store credentials, AI API keys, image storage keys) shall be stored solely in environment variables and never committed or exposed to the frontend bundle. | Deployment & Build Pipeline | Scan client build output and repository history; confirm zero exposed secrets. | Mandatory |
| **NFR-004** | Security | Seller `nidOrDocument` files shall be stored privately (not publicly indexed/accessible) and viewable only by the owning applicant and authorized Admins. | File Storage / Access Proxy | Request document URL unauthenticated and as a different User (expect denied). | Mandatory |
| **NFR-005** | Integrity | Payment verification, amount calculation, escrow tracking, duplicate-payment prevention, and analytics aggregations shall execute strictly on the backend. | Backend Services | Audit network requests and attempt frontend tampering of totals/statuses. | Mandatory |
| **NFR-006** | Reliability | Payment callbacks and order creation must be **idempotent**: retrying the same verified transaction callback shall never create duplicate orders or charge records. | Payment & Order Services | Replay identical SSLCommerz callback payload multiple times; verify single payment and single order exist. | Mandatory |
| **NFR-007** | Reliability | Single-unit checkout reservation locks must automatically expire after 15 minutes if payment is not completed, freeing the listing for other buyers *(v2 Default)*. | Listing / Reservation Logic | Start checkout without paying; verify item unlocks after 15 minutes. | Mandatory |
| **NFR-008** | Performance | All listing search, filtering, sorting, pagination, and dashboard statistics must be processed server-side without downloading entire datasets to filter in the browser. | Backend API / Web Client | Inspect API payload sizes and confirm query parameters return paginated/aggregated slices. | Mandatory |
| **NFR-009** | Performance | Every async view (home cards, browse grid, dashboards, auth actions, payment processing, AI chat) shall display skeleton loaders or spinners to avoid blank screens. | Web Client UI | Throttle network in browser DevTools and verify loading indicators appear cleanly. | Mandatory |
| **NFR-010** | Usability | The platform shall present a unique, modern, consistent visual identity (consistent typography, color palette, button styles, spacing, equal-height listing/category cards, high-quality imagery, no excessive clutter/gradients) that does not copy reference websites. | UI / Design System | Visual design review across all pages against UI requirements checklist. | Mandatory |
| **NFR-011** | Responsiveness | All public pages, forms, cards, navigation, charts, and dashboard tables shall be fully usable across mobile (~375px), tablet (~768px), and desktop (1280px+) viewports. | Web Client UI | Viewport testing across mobile, tablet, and desktop breakpoints. | Mandatory |
| **NFR-012** | Accessibility | Color contrast, readable labels, meaningful validation messages, and keyboard-accessible modals/navigation shall be maintained across pages. | Web Client UI | Contrast & accessibility audit (e.g., Lighthouse / keyboard tab checks). | Mandatory |
| **NFR-013** | Availability / Deployment | Production deployment shall operate with zero CORS, 404, or 504 errors; landing page loads cleanly, deep route refreshes succeed, and live SSLCommerz callbacks work end-to-end. | Hosting / Server Config | Smoke-test all routes, refreshes, auth roles, and sandbox payment flow in production URL. | Mandatory |
| **NFR-014** | Maintainability | Backend code shall follow a modular architecture; all forms shall validate on both client and server; commits shall use descriptive messages. | Engineering Process | Code review of module separation, shared validation rules, and git commit history. | Mandatory |
| **NFR-015** | Performance Target | Standard responsive marketplace target (keep typical API responses fast using indexed queries and server-side pagination); no strict contractual SLA imposed. | Infrastructure / Backend | Smoke-test paginated queries and analytics under representative seed data. | Mandatory |

---

## 3. Business Rules (BR)

| ID | Business Rule | Source / Basis | Status |
| :--- | :--- | :--- | :--- |
| **BR-001** | **Public Listing Visibility:** A listing appears on the public marketplace (Home, Browse, Categories, Search, AI recommendations) **only when** admin `approvalStatus = approved` **AND** seller `status = active` **AND** it is not soft-deleted (`isDeleted = false`) **AND** its seller is neither suspended nor banned. | Client Decision C5 + v2 Default | Mandatory |
| **BR-002** | **Dual Status Separation:** Admin moderation (`pending / approved / rejected`) and seller availability (`active / pending / sold`) are strictly separate fields. Sellers cannot approve their own listings. | Client Decision C5 | Mandatory |
| **BR-003** | **Seller Prerequisite:** Only accounts with `role = seller` AND `sellerStatus = approved` (and not suspended/banned) can create listings or access seller-only APIs. Pending and rejected sellers are blocked. | Brief + Client Decision | Mandatory |
| **BR-004** | **Dual Role for Sellers:** An approved Seller automatically retains Buyer capabilities (wishlist, checkout, My Purchases, reviews on other sellers' items). Sellers **cannot buy their own listings**. | Brief | Mandatory |
| **BR-005** | **Single Currency (BDT):** All listing prices, checkout totals, payment transactions, escrow balances, and analytics are denominated in **BDT** (Bangladeshi Taka). | Client Decision | Mandatory |
| **BR-006** | **Pre-Owned & New Allowed:** Listings may be marked `new`, `like-new`, `used`, or `refurbished`. | Client Decision | Mandatory |
| **BR-007** | **Order Creation on Verified Payment:** Orders are created in the system only **after** SSLCommerz payment verification succeeds server-side, initialized with `paymentStatus = paid` and `status = confirmed`. | Client Decision C3 (Page 2 Step 6) | Mandatory |
| **BR-008** | **Server-Derived Pricing:** Checkout totals and payment amounts are always read from the backend database listing record, never from client request bodies. | Brief | Mandatory |
| **BR-009** | **Dual Delivery Confirmation & Escrow Release:** Both **Buyer** (*Received / Delivered*) and **Seller** (*Shipped and Delivered*) can confirm delivery independently. When only one confirms, order status is `delivered` and escrow remains held. When **both** confirm, order status becomes **`completed`** and the **escrow hold ends**. | Client Decisions C1, C2 & Escrow | Mandatory |
| **BR-010** | **Review Eligibility:** A review may be submitted **only** when the order status is **`completed`**, only by that order's Buyer, and **at most once per order**. | Brief + Client Decision C2 | Mandatory |
| **BR-011** | **Soft Delete & Historical Snapshots:** Deleting a listing with existing orders archives it rather than removing historical records; orders retain a snapshot of the purchased item's title and price. | Brief + v2 Default | Mandatory |
| **BR-012** | **Category Deletion Guard:** A category cannot be deleted while one or more listings (including archived/sold listings) reference it. | Brief | Mandatory |
| **BR-013** | **Promotion vs. Featured Independence:** Admin `isFeatured` curation and optional seller `isPromoted` promotion are stored and managed as separate attributes. | Client Decision C4 | Mandatory |
| **BR-014** | **Revenue / GMV Transparency:** Platform commission is confirmed at **0% (configurable)** for MVP; Admin analytics must distinguish **Gross Merchandise Value (GMV)** from **platform commission revenue**, excluding `cancelled` and `refunded` orders. | Client Confirmed | Mandatory |
| **BR-015** | **AI Grounding Rule:** *Bechedaw Assistant* must never invent products, prices, discounts, seller verification status, or stock availability not present in live approved/active platform data. | Brief | Mandatory |
| **BR-016** | **Re-Moderation on Material Edit:** Editing a listing's title, description, images, category, or condition resets admin `approvalStatus` to `pending` so unmoderated content cannot bypass review. | v2 Default | Mandatory |

---

## 4. User Roles and Permissions (RBAC Matrix)

Legend: **Yes** = Allowed | **Own** = Allowed for own records only | **No** = Denied (HTTP 403 / hidden) | **Cond.** = Conditional (see note)

| Capability / Action | Visitor (Guest) | User (Buyer) | Pending / Rejected Seller | Approved Seller | Suspended / Banned Seller | Admin |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| Browse public pages, listings, categories, details | Yes | Yes | Yes | Yes | Yes (suspended) / No (banned) | Yes |
| Use Search, Filters, Sorting, Pagination | Yes | Yes | Yes | Yes | Yes (suspended) / No (banned) | Yes |
| Use *Bechedaw Assistant* (AI chat) | Yes | Yes | Yes | Yes | Cond. | Yes |
| Register / Log In | Yes | — | — | — | — | — |
| Manage Wishlist | No | Own | Own | Own | No (banned) | No |
| Purchase other sellers' listings (Checkout / Pay) | No | Yes | Yes (rejected: v2 Default) | Yes (not own) | No | No |
| View own orders & request cancellation/refund | No | Own | Own | Own | No (banned) | View All |
| Confirm delivery — Buyer ("Received / Delivered") | No | Own | Own | Own | No | Override* |
| Leave review on `completed` order (once) | No | Own | Own | Own | No | No |
| Apply to "Become a Seller" / submit NID doc | No | Yes | Yes (reapply) | — | No | No |
| Access Seller Status Page | No | No | Own | Redirect to Dash | Own | Yes |
| Access Seller Dashboard & Create/Edit/Delete listings | No | No | **No** | Own | **No** | All (mod) |
| Mark order "Shipped" / "Shipped and Delivered" | No | No | **No** | Own sales | No | Override* |
| View own Seller Revenue / Escrow stats | No | No | **No** | Own | Read-only (suspended) | View All |
| Receive & read persistent in-app notifications | No | Own | Own | Own | Own (suspended) | Own / All |
| Access Admin Dashboard & Platform Analytics | No | No | No | No | No | Yes |
| Ban/Unban users & promote users to Seller | No | No | No | No | No | Yes |
| Review Seller Applications & view private NID docs | No | No | No (own only) | No (own only) | No | Yes |
| Approve/Reject/Feature/Remove any listing | No | No | No | No | No | Yes |
| Manage Categories (CRUD) | No | No | No | No | No | Yes |
| Handle Refund Requests & View All Transactions | No | No | No | No | No | Yes |
| Moderate/Delete abusive Reviews | No | No | No | No | No | Yes |

*\*Admin manual delivery/dispute override behavior is flagged under `FR-046` (**Requires Clarification**).*

---

## 5. Input Validation Requirements

All validations must execute on **both frontend (UX feedback) and backend (enforcement)**.

| ID | Form / Input Area | Validation Rules | Verification | Status |
| :--- | :--- | :--- | :--- | :--- |
| **VAL-001** | **Registration** | Name required; valid, unique email format; password min 8 chars with ≥1 uppercase, ≥1 lowercase, ≥1 number *(v2 Default; brief minimum is 6 + upper + lower)*; valid role choice (`user` or `seller`); valid profile image if provided. | Submit missing, duplicate email, weak password, invalid role payloads to UI & API. | Mandatory |
| **VAL-002** | **Login** | Valid email format and non-empty password required. | Submit empty/malformed inputs; verify clear field-level messages. | Mandatory |
| **VAL-003** | **Seller Application (Become a Seller)** | Business name required; business description required; `nidOrDocument` required (JPEG, PNG, or PDF, **max 5 MB**). | Submit without document, unsupported file type, or file >5 MB; confirm rejection. | Mandatory |
| **VAL-004** | **Create / Edit Listing** | Title required; description required; category must exist and be active; condition must be in (`new`, `like-new`, `used`, `refurbished`); price must be positive numeric value (`> 0`, BDT); location required; ≥1 valid image required (max 5, JPEG/PNG/WebP, max 5 MB *(v2 Default)*); optional quantity integer `≥ 1`; seller status enum valid. | Submit negative/zero price, 0 images, invalid category ID, invalid condition, or >5 images. | Mandatory |
| **VAL-005** | **Search, Filter & Pagination** | Search query sanitized string; `minPrice`/`maxPrice` non-negative numbers with `minPrice ≤ maxPrice`; valid enum values for `condition`/`sort`; positive integers for `page` and `limit` (capped max limit). | Pass `minPrice > maxPrice`, negative page, or arbitrary sort strings to API. | Mandatory |
| **VAL-006** | **Checkout / Shipping** | Shipping recipient name, phone number (valid local format), and delivery address required; `listingId` must reference an approved, active, unlocked, non-own item. | Submit blank address, invalid phone, own listing ID, or sold listing ID. | Mandatory |
| **VAL-007** | **Order / Delivery Action** | Validate legal state transitions only (e.g., cannot mark `confirmed` before payment, cannot confirm delivery twice by the same party, cannot modify `completed`/`refunded` orders). | Send out-of-order transition requests via API. | Mandatory |
| **VAL-008** | **Cancellation / Refund Request** | Reason required (non-empty text); allowed only on `confirmed` or `shipped` orders owned by the requesting buyer. | Submit blank reason or request refund on a `completed` order. | Mandatory |
| **VAL-009** | **Review Submission** | `rating` integer strictly between `1` and `5`; comment non-empty (reasonable max length); `orderId` must belong to reviewer, be `completed`, and have no existing review. | Submit rating `0` or `6`, empty comment, or duplicate review. | Mandatory |
| **VAL-010** | **Category CRUD (Admin)** | Name required and unique; description required; valid image URL/file; `isActive` boolean. | Submit duplicate category name or missing name. | Mandatory |
| **VAL-011** | **Contact Us Form** | Name, valid email, subject/message required. | Submit malformed email or blank message. | Mandatory |
| **VAL-012** | **AI Assistant Prompt** | Non-empty text prompt with reasonable max character length; reject empty/whitespace-only or excessively large payloads. | Send empty string and oversized prompt. | Mandatory |
| **VAL-013** | **Profile Update** | Name non-empty; phone/address valid format if provided; business fields editable only by sellers; reject attempts to escalate `role`, `sellerStatus`, `isBanned`, or `isSuspended` via profile payload. | Send `role: "admin"` in profile update body; verify server ignores/rejects it. | Mandatory |

---

## 6. System Constraints

| ID | Constraint | Source | Status |
| :--- | :--- | :--- | :--- |
| **CON-001** | **Frontend Stack:** Next.js (App Router), Tailwind CSS, UI library (HeroUI / DaisyUI / ShadCN UI), TypeScript or JavaScript, Framer Motion / Motion for animations. | Brief (Page 16) | Mandatory |
| **CON-002** | **Backend Stack:** Express.js, MongoDB, TypeScript or JavaScript, Modular Pattern. | Brief (Page 16) | Mandatory |
| **CON-003** | **Auth Stack:** BetterAuth with MongoDB adapter and JWT plugin; Express middleware verifies JWT tokens compatible with BetterAuth. | Brief (Pages 6, 15–16) | Mandatory |
| **CON-004** | **Payment Gateway & Currency:** SSLCommerz (primary) with BDT currency; Stripe may remain optional for future expansion. | Brief + Client Decision | Mandatory |
| **CON-005** | **AI Provider:** Google Gemini API (default) or another suitable provider (OpenAI / Anthropic), invoked exclusively from the backend. | Brief (Pages 14–16) | Mandatory |
| **CON-006** | **Backend-Only Search & Analytics:** Search, filtering, sorting, and pagination must use backend MongoDB query operators; dashboard stats must use backend MongoDB aggregation pipelines. | Brief (Pages 15–16) | Mandatory |
| **CON-007** | **Reference Sites Non-Plagiarism:** `bikroy.com`, `olx.com`, `ebay.com`, and `facebook.com/marketplace` may be referenced for UX concepts only—layouts and designs must not be copied. | Brief (Page 3) | Mandatory |
| **CON-008** | **Repository & Documentation Delivery Rules:** Minimum 20 meaningful client commits and 12 meaningful server commits; README with project name, purpose, live URL, key features, test credentials for all three roles, and npm packages used. | Brief (Page 3) | Mandatory (Evaluation) |
| **CON-009** | **Production Hosting Rules:** Live deployment must support SPA/App Router refreshes, cross-origin API communication without CORS errors, no 404/504 errors, working RBAC for all roles, and working payment callbacks in production. | Brief (Page 3) | Mandatory |
| **CON-010** | **Data Model Scope (8 Collections):** Platform logically organizes around 8 core collections (with Collection #7 designated as `notifications` per v2 Default), aligned with BetterAuth's managed auth records. *(Detailed schema deferred to next phase.)* | Brief + v2 Default | Mandatory |

---

## 7. Error and Failure Scenarios

| ID | Scenario | Expected System Behavior | Handling Component | Status |
| :--- | :--- | :--- | :--- | :--- |
| **ERR-001** | **Invalid / Expired / Missing JWT** | Return HTTP `401 Unauthorized`; prompt re-login on UI without exposing internal stack traces or crashing private pages. | Auth Middleware / Web Client | Mandatory |
| **ERR-002** | **Insufficient Role / Pending Seller Calling Seller API** | Return HTTP `403 Forbidden`; display Unauthorized Access page or clear toast explaining required approval/role. | RBAC Middleware / Web Client | Mandatory |
| **ERR-003** | **Cross-User Resource Access (IDOR Attempt)** | Return HTTP `403`/`404` without revealing whether the other user's record exists. | API Controllers | Mandatory |
| **ERR-004** | **Banned Account Login / Action** | Block login/mutations with a clear account-suspended/banned message; never leak sensitive moderation notes. | Auth Service / Middleware | Mandatory |
| **ERR-005** | **Two Buyers Click "Buy Now" on Same Single-Item Listing** | First buyer acquires the 15-minute checkout lock; second buyer sees a friendly *"Currently reserved by another buyer—try again shortly"* message and cannot initiate payment. | Listing / Checkout Service | Mandatory |
| **ERR-006** | **SSLCommerz Payment Failed or Cancelled** | Do **not** create an `orders` record; mark payment intent `failed`/`cancelled`; release the checkout reservation lock immediately; show retry option to buyer. | Payment Service / Web Client | Mandatory |
| **ERR-007** | **Tampered Amount / Spoofed Gateway Callback** | Server-side verification detects mismatch/invalid signature; reject transaction, log security warning, do **not** create an order or mark payment `paid`. | Payment Service | Mandatory |
| **ERR-008** | **Duplicate Payment Callback (User Refresh / Gateway Retry)** | Detect already-processed transaction ID; return idempotent success response without creating a second order or duplicate payment record. | Payment Service | Mandatory |
| **ERR-009** | **AI Provider Down, Timeout, or Rate Limited** | Catch error gracefully on backend; display friendly fallback message (e.g., *"Assistant is temporarily busy—try using Search & Filters"*) with retry option and never crash the page. | Backend AI Proxy / Chat UI | Mandatory |
| **ERR-010** | **Image or NID Upload Failure** | Abort listing/application submission cleanly; display specific error message (format, size, or network failure) without saving orphaned partial records. | Upload Service / Forms | Mandatory |
| **ERR-011** | **Deleting Category With Attached Listings** | Block deletion (HTTP `409 Conflict`) and inform Admin to reassign or deactivate the category instead. | Admin Category Service | Mandatory |
| **ERR-012** | **Duplicate Review or Premature Review Attempt** | Block submission (HTTP `400`/`409`) with clear message stating order must be `completed` and can only be reviewed once. | Review Service | Mandatory |
| **ERR-013** | **Unknown Route / Invalid Listing ID / API Outage** | Render custom 404 Not Found page (or inline friendly error state with retry) and a button to return to the homepage/listings. | Next.js Error/404 Boundaries | Mandatory |
| **ERR-014** | **Network / DB Write Failure During Multi-Step Checkout Finalization** | Avoid inconsistent state (e.g., payment marked `paid` with no order created or listing left `active` when sold); log for Admin reconciliation and surface safe error message. | Order & Payment Services | Mandatory |

---

## 8. Acceptance Criteria for Major Features

### AC-001: Registration & Seller Onboarding
- **Given** a visitor registers with `Sell` intent and valid fields, **When** they log in, **Then** they see the Seller Status page (`pending`), are blocked from creating listings and calling seller-only APIs, and can submit `businessName`, `businessDescription`, and `nidOrDocument`.
- **Given** an Admin approves that application, **When** the seller refreshes, **Then** they can access `/dashboard/seller`, receive a persistent approval notification, and create listings.
- **Given** an Admin rejects an application with a reason, **When** the applicant views their status page, **Then** they see `rejected` status, the reason, a persistent notification, can still buy products as a buyer, and can reapply.

### AC-002: Listing Creation & Dual-Status Moderation
- **Given** an approved seller submits a valid listing in BDT, **When** saved, **Then** its admin status is `pending`, it does not appear in public search/browse/Home/AI results, and it appears in the Admin moderation queue.
- **Given** an Admin approves the listing, **When** the seller's availability status is `active`, **Then** the listing becomes publicly visible.
- **Given** the seller switches the approved listing's availability status to `pending` or `sold`, **When** a visitor searches, **Then** the listing is hidden from default active results without requiring Admin to revoke approval.
- **Given** the seller deletes a listing that has a past order, **When** confirmed, **Then** the listing is archived from public view while the past order remains fully viewable in Buyer, Seller, and Admin dashboards.

### AC-003: Advanced Search, Filtering, Sorting & Pagination
- **Given** more than 12 approved, active listings exist across categories, conditions, prices, and locations, **When** a user applies keyword + category + price range + condition + location + sort + page 2, **Then** every filter/sort/page operation is executed via backend query parameters and returns accurate paginated results.

### AC-004: *Bechedaw Assistant* (AI Shopping Assistant)
- **Given** a user asks `"I need a used iPhone under 30,000 BDT in Dhaka"`, **When** live matching listings exist, **Then** the assistant recommends only actual approved/active listings matching the criteria with real prices and links.
- **Given** no matching listings exist, **When** the user asks for an unavailable product, **Then** the assistant explicitly states none were found and does not invent fake listings, prices, or availability.
- **Given** the browser bundle and network traffic are inspected, **Then** zero AI API keys or private user/NID records are exposed.

### AC-005: Checkout & SSLCommerz Payment Verification
- **Given** an authenticated buyer clicks **Buy Now** on an available listing, **When** they complete checkout and SSLCommerz returns a verified callback, **Then** the backend verifies the amount from the database (ignoring any tampered client price), creates a `paid` payment record with unique transaction ID, creates the `confirmed`/`paid` order, places funds on escrow hold, marks a single-item listing `sold`, and notifies the seller and buyer.
- **Given** the same callback is replayed twice, **Then** no duplicate order or duplicate payment record is created.
- **Given** the buyer cancels or fails payment, **Then** no order is created and the 15-minute checkout lock is released.

### AC-006: Dual Delivery Confirmation & Escrow Release
- **Given** a paid `confirmed` order, **When** only the seller clicks **"Shipped and Delivered"**, **Then** the order status becomes `delivered`, escrow remains held, and review submission is still blocked.
- **Given** the buyer then clicks **"Received / Delivered"**, **Then** both confirmations are recorded, the order transitions to **`completed`**, the **escrow hold ends**, seller released revenue updates, and the buyer can now leave a review.
- **Given** the reverse order (buyer confirms first, seller confirms second), **Then** the same `delivered` → **`completed`** + escrow release transition occurs.

### AC-007: Verified Reviews & Trust Score
- **Given** a buyer has a `completed` order, **When** they submit a 1–5 rating and comment, **Then** the review is saved, appears in My Reviews and on the seller's profile/listings, and updates the seller's average trust score.
- **Given** the same buyer attempts a second review for the same order, **Then** the system rejects it cleanly.

### AC-008: Persistent Notifications
- **Given** any key event occurs (application decision, listing decision, order placed, payment verified, shipment/delivery/completion, refund update), **When** the recipient reloads the app, **Then** the notification persists in their notification feed with read/unread state.

### AC-009: Admin Governance & Aggregated Analytics
- **Given** an Admin opens `/dashboard/admin`, **Then** all KPIs and monthly charts (users, sellers, listings by status, orders, GMV vs. commission, popular categories, pending seller trends) load from backend aggregation pipelines—never computed in the browser.
- **Given** an Admin attempts to delete a category that has listings attached, **Then** the system blocks deletion with a clear conflict message.

### AC-010: Production Route Refresh & RBAC Resilience
- **Given** an authenticated User, Seller, or Admin hard-refreshes a nested private dashboard route in production, **Then** the session persists, the page renders without 404/CORS errors, and unauthorized roles are blocked both in UI and API.

---

## 9. Resolved Final Clarifications (v1.1)

All previously open items from v1.0 are now closed and incorporated into the requirements above:

| Related ID | Client Decision |
| :--- | :--- |
| **FR-005** | **Contact Us** submissions are sent **via email**. |
| **FR-026** | Seller-paid **Promotion** (`isPromoted`) workflow is deferred to **Phase 2**. |
| **FR-046** | Stalled single-party `delivered` orders require **Admin manual override**. |
| **FR-049** | Approved refunds trigger the **SSLCommerz Refund API automatically**. |
| **BR-014** | **0% configurable commission** for MVP confirmed (GMV labeled separately from commission). |
| **VAL-003 / NFR-015** | **5 MB max** file size for NID document uploads confirmed (JPEG/PNG/PDF). |

---

## Next Step

The SRS (**v1.1**) is completely locked with zero unresolved ambiguities. Whenever you're ready, confirm and I will proceed to the **Database Schema Design & ERD** (covering all 8 MongoDB collections + BetterAuth alignment + indexes + relationships).
