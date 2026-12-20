# Project Discovery Document: Bechedaw.com

**Project:** Bechedaw.com — Community Buy & Sell Marketplace for Pre-Owned Goods  
**Source Document:** `Assignment-10_CAT_0004` (17-page project brief)  
**Status:** Discovery Baseline v2 — Decisions Resolved (Pending Final Sign-Off)  
**Prepared By:** Senior Product Engineer & Business Analyst  

> [!IMPORTANT]
> **How to Read This Document**
> - **Client-Confirmed** means explicitly stated in the original brief or decided directly by the client in review.
> - **Delegated Default** means a practical, production-grade decision proposed by the Senior Product Engineer for an open item the client delegated ("handle the rest of the cases on your own").
> - **Business/Product Requirements** are separated from **Delivery/Evaluation Rules** (such as commit counts, grading rules, and README criteria) so you can review the product scope clearly.

---

## Plain-English Glossary (Unfamiliar Business Concepts)

For clarity during review, here are simple explanations of key business and platform terms referenced in this document:

- **Two-Sided Marketplace:** A platform that connects two main groups—people who want to sell items and people who want to buy them—without necessarily owning the products itself.
- **Seller Verification / KYC ("Know Your Customer"):** Checking a seller's identity and business details (such as a National ID document) before allowing them to list products, to reduce scams.
- **Listing Moderation:** Having an administrator review and approve each product post before the public can see it.
- **Role-Based Access Control (RBAC):** Rules that decide what each type of account (Buyer, Seller, Admin) is allowed to view or do.
- **Server-Side Payment Verification:** Confirming directly with the payment company (Stripe or SSLCommerz) behind the scenes that money was truly paid, rather than trusting a message from the user's browser.
- **Duplicate Payment Prevention (Idempotency):** Safeguards ensuring a buyer is not accidentally charged twice for the same order, even if they click "Pay" multiple times or refresh the page.
- **Escrow vs. Direct Payout:** *Escrow* means the platform holds the buyer's money safely until the buyer confirms delivery, then releases it to the seller. *Direct payout* means money goes straight to the seller right away.
- **Gross Merchandise Value (GMV) vs. Platform Revenue:** *GMV* is the total value of all items sold on the site. *Platform revenue* is only the money the platform itself keeps (for example, a small fee or commission per sale).
- **Soft Delete:** Hiding a deleted listing from the store instead of erasing it from the database, so past order records and receipts remain accurate.
- **AI Grounding (No Hallucinations):** Ensuring the AI assistant only recommends real products currently stored on Bechedaw.com, rather than making up fake products, prices, or stock.

---

## 1. Business Problem Statement

### Confirmed Problem (From Brief)
Buying and selling pre-owned goods through fragmented social media groups, informal chat platforms, and unverified networks creates four major problems:

1. **No Trust or Verification:** Buyers cannot reliably verify who the seller is, whether the product is legitimate, or if its stated condition is accurate.
2. **No Structured Search:** Finding a specific product within a specific budget, category, condition, or location is nearly impossible in unorganized chat/social feeds.
3. **No Secure Payments:** Transactions often rely on cash-in-hand meetups or risky manual money transfers with no payment verification or transaction trail.
4. **No Analytics or Accountability:** Platform operators/admins have no centralized visibility into listings, transactions, user behavior, or potentially fraudulent activity.

### Proposed Solution Direction (Confirmed)
Bechedaw.com addresses these problems by centralizing community pre-owned trade into a moderated, role-based marketplace with verified sellers, approved listings, structured search/filtering, integrated online payment processing, buyer reviews/ratings, admin oversight with analytics, and an AI-powered shopping assistant.

---

## 2. Target Users & Stakeholders

### Confirmed Stakeholders

| Stakeholder | Role in System | Key Capabilities / Responsibilities | Status |
| :--- | :--- | :--- | :--- |
| **Visitor (Unauthenticated)** | Prospective user | Browse home page, listings, categories, About Us, Contact; search products; register or log in. | Confirmed (implicitly required by public pages) |
| **User (Buyer)** | `role = user` | Immediately active on registration. Browse/search listings, save items to wishlist, purchase via online payment, track orders, confirm delivery, leave one review per delivered order, manage profile, apply to become a seller. | Confirmed |
| **Seller** | `role = seller` | Verified account (`sellerStatus = approved` required before selling). Create/edit/delete listings, view incoming orders/sales, ship items, view sales revenue, and **also act as a buyer** ("My Purchases"). | Confirmed |
| **Pending / Rejected Seller** | `role = seller` (`pending` or `rejected`) | Can log in and view a status page, but **cannot** create listings or access seller-only APIs. (Exact buyer-side permissions for rejected sellers are ambiguous—see Section 6.) | Partially Confirmed |
| **Admin** | `role = admin` | Full platform oversight: view platform analytics, manage users (ban/unban, promote to seller), manage sellers & approve/reject applications (suspend/ban), moderate/feature/remove listings, manage categories, view orders & handle refund requests, monitor transactions/revenue, moderate/remove abusive reviews. | Confirmed |

### External / Third-Party Stakeholders (Confirmed Dependencies)
- **Payment Gateway Provider:** Stripe or SSLCommerz (exact choice not yet finalized—see Section 6).
- **AI Provider:** Google Gemini API (default), or an alternative such as OpenAI/Anthropic.
- **Authentication Provider:** BetterAuth (with MongoDB adapter and JWT plugin; optional Google social login).

### Unconfirmed / Not Specified Target Audience Details
- Geographic scope is **not formally confirmed** (the AI prompt example mentions `"used iPhone under 30,000 BDT in Dhaka"`, suggesting Bangladesh/Dhaka as a likely market context, alongside references to `bikroy.com`, but this is not stated as a confirmed requirement).
- Specific customer demographics (age groups, casual individuals vs. small second-hand shops/resellers) are **not specified**.

---

## 3. Main Business Objectives

### Confirmed Product & Business Objectives
1. **Build a Trusted Community Marketplace:** Reduce fraud and unverified trading through admin-approved sellers (with ID/business document review) and moderated product listings.
2. **Improve Product Discovery:** Help buyers quickly find relevant pre-owned goods using structured categories, backend search/filtering/sorting/pagination, and an AI shopping assistant (*Bechedaw Assistant*).
3. **Enable Safe, Verifiable Transactions:** Replace risky informal transfers with server-verified online payments, unique transaction records, and duplicate-payment protection.
4. **Foster Accountability & Reputation:** Collect verified buyer feedback (strictly tied to delivered orders, one review per order) and allow admins to remove abusive reviews or ban bad actors.
5. **Provide Operational Visibility:** Give sellers and admins data-driven dashboards powered by backend database aggregations (orders, revenue, listing status distributions, popular categories, monthly trends, seller approval trends).
6. **Support Dual Participation:** Allow any community member to start as a buyer and upgrade to a seller, and allow approved sellers to also purchase items from others.

### Separate Delivery / Evaluation Objectives (Non-Business Constraints)
- Maintain a unique visual identity and responsive UI (not copied from reference sites).
- Meet code/repository targets (minimum 20 meaningful client commits, 12 server commits, README with credentials for all 3 roles, environment-secured secrets).
- Ensure error-free production deployment (no CORS/404/504 errors, route refresh persistence, working RBAC and payments in production).

---

## 4. Core Value Proposition

| For Whom | Value Delivered (Confirmed) |
| :--- | :--- |
| **Buyers** | A single, organized, searchable place to find affordable pre-owned goods from **verified sellers**, inspect structured listing details (condition, price, category, location), get faster recommendations from an **AI shopping assistant**, pay **securely online**, and rely on **verified buyer reviews**. |
| **Sellers** | A credible storefront with an approval badge/verification workflow, a structured dashboard to manage listings and incoming sales, visibility through featured placements and search, and integrated payment tracking—while still being able to buy on the same account. |
| **Platform Operators (Admins)** | Centralized control over who can sell, what goes live, order/refund visibility, transaction auditing, review moderation, and live aggregated analytics across the marketplace. |

---

## 5. Major Business Workflows

Below are the core end-to-end workflows derived strictly from the brief. Areas with unresolved gaps are flagged inline and detailed in Section 6.

### Workflow A: Account Registration & Authentication
1. Visitor registers with name, email (must be unique), password (min 6 chars, 1 uppercase, 1 lowercase), profile image, and role choice (`Buy` or `Sell`).
2. **If `Buy`:** Account is created with `role = user` and is immediately active.
3. **If `Sell`:** Account is created with `role = seller` and `sellerStatus = pending`. User can log in, sees a pending status page, and cannot create listings or access seller APIs. *(Gap: Brief does not specify where/when this user uploads `businessName`, `businessDescription`, or `nidOrDocument`.)*
4. Users log in with email/password (or optional Google social login) and maintain authenticated sessions across page reloads.

### Workflow B: Buyer-to-Seller Upgrade ("Become a Seller")
1. An existing `user` visits the Become a Seller page (`/dashboard/user/become-seller`).
2. User submits business name, business description, and NID/document upload.
3. System stores the request in `sellerApplications` with `status = pending`.
4. Admin reviews the application in `/dashboard/admin/sellers`.
5. **If approved:** `users.role` becomes `seller`, `sellerStatus` becomes `approved`, and user gains access to the Seller Dashboard.
6. **If rejected:** User stays `role = user` and receives a rejection notification. *(Gap: Re-application rules and `rejectionReason` field are missing.)*
7. *Alternate path:* Admin can promote any existing `user` to `seller` directly from `/dashboard/admin/users`. *(Gap: Verification requirement for direct promotion is unclear.)*

### Workflow C: Listing Creation & Moderation
1. An approved seller creates a listing (title, description, category, condition, price, location, images).
2. Listing is saved with `status = pending` (hidden from the public marketplace).
3. Admin reviews the listing in `/dashboard/admin/listings` and either approves or rejects it (and can feature/unfeature or remove inappropriate listings).
4. Seller receives notification of approval or rejection.
5. Approved listings appear publicly on the marketplace. *(Gap: Ambiguity between `approved` and `active` listing statuses; unclear whether editing a live listing triggers re-approval.)*

### Workflow D: Product Discovery (Search & AI Assistant)
- **Structured Browse/Search:** Users search by title/description, filter by category, price range (min/max), condition, and location, sort by price (low-high / high-low), newest, or popularity (views), with backend-driven pagination (minimum 2 pages).
- **AI Shopping Assistant (*Bechedaw Assistant*):** Users describe what they want in natural language (e.g., `"I need a used iPhone under 30,000 BDT in Dhaka"`). Backend calls the AI provider with safe, real platform listing data. Assistant recommends matching real listings, suggests categories, explains conditions/processes, and answers FAQs—without inventing listings, prices, or availability.

### Workflow E: Purchase, Payment, Fulfillment, Escrow & Review
1. Buyer selects a listing and clicks **Buy Now**.
2. Buyer confirms shipping details on the checkout page.
3. System records a short-lived checkout/payment intent (so the listing price is locked from the database, never trusted from the frontend) and redirects the buyer to **SSLCommerz** (primary gateway, currency **BDT**).
4. Gateway redirects back to the backend callback route.
5. Backend verifies payment server-side and prevents duplicate payments.
6. Upon verified payment, a unique payment record is created in `payments`, the **order is created** in `orders` with `paymentStatus = paid` and `status = confirmed` *(per Client Decision C3 / Page 2 Step 6)*, and funds are held in **escrow**.
7. Seller receives a persistent in-app notification and views the order in `/dashboard/seller/sales`.
8. Seller ships/delivers the item and marks it **Shipped** or **Shipped and Delivered** (`sellerConfirmedDelivery = true`).
9. Buyer marks the item **Received / Delivered** (`buyerConfirmedDelivery = true`).
10. **Both** buyer and seller confirming delivery transitions the order to **`completed`**, **ends the escrow hold**, and unlocks the seller payout balance *(Client Decisions C1 & C2)*.
11. Once `completed`, the buyer may leave **one** rating (1–5) and comment for that order (`orderId` unique).
12. Admin can view/remove abusive or fraudulent reviews.

### Workflow F: Admin Governance, Refunds & Analytics
- Admin bans/unbans users, suspends/bans approved sellers, manages categories (cannot delete categories with attached listings), reviews orders, handles refund requests *(Gap: no buyer refund-request workflow exists)*, monitors transactions/revenue, and reviews aggregated analytics (totals, monthly trends, status distributions, popular categories, pending seller applications).

---

## 6. Ambiguities, Missing Information & Conflicting Requirements

### A. Conflicting Requirements (Direct Contradictions)

| # | Area | Conflict Found in Brief | Impact |
| :--- | :--- | :--- | :--- |
| **C1** | **Who Marks an Order as "Delivered"** | Page 2, Page 8 (User Dashboard), and Page 12 (Payment Workflow) state the **buyer** marks the order received/delivered. Page 10 (Seller Dashboard — My Sales) says the **seller** can mark orders as **"shipped and delivered"**. | High — affects trust, disputes, payout timing, and when buyers can leave reviews. |
| **C2** | **Order Final Status Name (`completed` vs `delivered`)** | Page 2 ("Example Workflow" Step 8) says buyer marks order as **`completed`**. Page 4 (`orders.status`), Pages 8–10, Page 12, and Page 17 use **`delivered`** (no `completed` status exists in the schema). | Medium — causes inconsistent UI labels, API checks, and review eligibility rules. |
| **C3** | **When Orders Are Created in DB** | Page 2 Step 6 says *"The backend verifies the payment and **creates** an order with Paid status."* Page 12 Steps 2–7 imply the order **already exists** prior to payment callback and is *updated* to `paymentStatus: paid` and `status: confirmed`. | Medium — affects failed/abandoned payment tracking and order ID generation. |
| **C4** | **Featured Listings Control** | Page 11 (Admin Dashboard D) gives **Admin** the ability to feature/unfeature listings. Page 17 (Optional Requirements) says **"Sellers can promote a listing for higher visibility."** | Medium — unclear whether featuring is free admin curation or a paid seller feature. |
| **C5** | **Listing Status `approved` vs `active`** | `listings.status` enum (Page 4) includes **both** `approved` and `active`. Pages 2 & 17 say approved listings become public, while Pages 10 & 16 report distributions using `(active, pending, sold)`. | Medium — risks inconsistent filtering in search, home page, and analytics. |
| **C6** | **Seller Registration vs Verification Data** | Page 2 & Page 6 (Section 1) let a new user register directly as a Seller using only name, email, password, and profile image. Yet `sellerApplications` (Page 4) and "Become a Seller" (Page 6, Section 3) require `businessName`, `businessDescription`, and `nidOrDocument`. | High — direct seller signups would lack verification documents for admin review. |

### B. Missing Information & Structural Gaps in the Brief

| # | Area | Missing Information |
| :--- | :--- | :--- |
| **M1** | **Missing Collection #7** | Page 3 explicitly says *"8 MongoDB collections"*, lists 1–6, then skips directly to **`8. sellerApplications`**. Collection #7 is completely omitted (possibly `notifications`, though not confirmed). |
| **M2** | **Missing Dashboard Sections** | User Dashboard (Pages 8–9) jumps from **`C. Order Details`** to **`E. My Reviews`** (Section `D` missing—likely Wishlist). Admin Dashboard (Pages 11–12) jumps from **`G. Manage Transactions`** to **`I. Manage Reviews`** (Section `H` missing). |
| **M3** | **Notification Delivery Mechanism** | Page 13 requires notifying sellers and buyers on approvals, orders, and payments, while Page 17 lists **Email Notifications** as *optional*. It is unclear if core notifications must be persisted in-app notifications, browser toasts only, or emails. |
| **M4** | **Monetization & Payout Model** | No commission rate, listing fee, featured-listing fee, escrow hold period, or seller payout process is defined. It is also unclear whether **"Total Revenue"** in Admin analytics means **GMV** (total sales value) or **platform fees earned**. |
| **M5** | **Refund & Cancellation Workflow** | Admin can *"handle refund requests"*, and `orders`/`payments` have `cancelled`/`refunded` statuses—but there is no buyer-facing "Cancel Order" or "Request Refund" flow, no cancellation window/rules, no `refundReason`, and no mention of automated gateway refunds vs. manual handling. |
| **M6** | **Inventory & Concurrent Purchases** | Pre-owned items are usually one-of-a-kind, yet `listings` has **no `quantity`/`stock` field**. There is no rule for when a listing becomes `sold` (on payment vs. delivery) or how two buyers clicking "Buy Now" simultaneously are prevented from both paying for the same item. |
| **M7** | **Soft-Delete & Listing Edit Rules** | Brief says *"Deleting a listing with existing orders must not affect historical records"* and *"Handle listings with existing confirmed orders carefully"*, but provides no archived/deleted status and no rules on whether edits lock fields or require admin re-approval. |
| **M8** | **File Storage & Media Limits** | No image/document limits (min/max listing images, allowed formats, max file size) and no storage provider (e.g., Cloudinary, S3, local). |
| **M9** | **PII / NID Document Security** | `nidOrDocument` is sensitive government ID data. No privacy, encryption, access control, or retention/deletion policy is defined. |
| **M10** | **Missing Page Specs** | Footer requires a **`Terms`** link (Page 5), and payment flow requires a **`Checkout`** page (Page 12), but neither appears in the "Main Layout & Pages" list (Pages 5–6). Also no dedicated **Wishlist** page route or **Bechedaw Assistant** placement (floating widget vs. page) is specified. |
| **M11** | **Contact Form & BetterAuth Schema Alignment** | No destination/storage is defined for Contact Us submissions. Also, `users` includes a `password` field, whereas BetterAuth typically stores credentials and sessions in its own managed collections/tables. |
| **M12** | **Incomplete Field Definitions** | Missing `rejectionReason` (for rejected listings and seller applications), `currency`, `shippingFee`, `trackingNumber`/`courierName`, and structured `location` fields (city/district/area). |

### C. Ambiguities Requiring Business Decisions

- **Payment Gateway Choice & Currency:** Stripe *or* SSLCommerz—which one is primary? Does currency need to be strictly BDT (matching the Dhaka/iPhone example), USD, or multi-currency?
- **Brand-New Items Allowed?** The site is branded for **pre-owned/second-hand goods**, yet `listings.condition` includes **`new`**. Is selling brand-new items permitted?
- **Rejected Seller Permissions:** If someone registers directly as a Seller and Admin rejects them, can they still buy products as a regular user? Can they reapply after fixing their application?
- **Suspend vs. Ban:** Admin can *"suspend or ban approved sellers"*, but `users` only has a boolean `isBanned`. Is suspending temporary? What happens to a banned/suspended seller's active listings and open orders?
- **Direct Admin Promotion:** When an Admin promotes an existing user directly to Seller, does that bypass the `sellerApplications` / NID verification requirement?
- **AI Assistant Scope & Access:** Can unauthenticated visitors use *Bechedaw Assistant*? Is chat history saved per user/session, or cleared on refresh? Are rate limits/usage caps needed?
- **Analytics Rules:** What time range applies to "monthly trends" (last 6 months, 12 months, all time)? Which orders count toward revenue (paid, confirmed, delivered, excluding cancelled/refunded)?
- **Review & Trust Score Rules:** Is "seller trust score" simply the average star rating? Can buyers edit/delete reviews or sellers reply?
- **Listing Visibility & View Counting:** Should `sold` listings appear in search results? How is a listing `view` counted (per load vs. unique user, excluding owner)? What is the default pagination page size?
- **Dynamic Testimonials:** Where do homepage customer testimonials come from (top-rated `reviews` vs. admin-curated testimonials)?
- **Password Strength:** Minimum 6 characters with 1 uppercase and 1 lowercase is specified—is that acceptable for a payment-enabled marketplace handling NID documents?
- **Google Login Default Role:** If Google social login is implemented, should new Google users default to `role = user` or be prompted to pick Buy vs. Sell?

---

## 7. Prioritized Questions to Ask the Client Before Development

### Priority 1: Critical Blockers (Resolve Before Database & API Design)

1. **Order Delivery Authority:** Who should be allowed to mark an order as `delivered`—only the **buyer**, only the **seller**, or should there be a two-step confirmation (plus an automatic timeout if a buyer forgets)? And should we standardize the final status name to `delivered` (retiring `completed`)?
2. **Payment Gateway, Currency & Target Market:** Should we integrate **SSLCommerz** (BDT/local market), **Stripe** (international/card payments), or both? Which currency should all prices, orders, and analytics use?
3. **Revenue, Fees & Seller Payouts:** Does Bechedaw.com charge a commission or listing fee? Does the platform hold buyer funds in **escrow** until delivery, or pay sellers immediately? Should Admin "Total Revenue" display **GMV** (total sales) or **platform commission**?
4. **Direct Seller Registration Verification:** When a visitor selects `"I want to Sell"` on the registration page, should they submit `businessName`, `businessDescription`, and `nidOrDocument` **during registration**, or be redirected to submit a `sellerApplication` right after login?
5. **Single-Quantity Inventory & Race Conditions:** Are pre-owned listings strictly single-item (`quantity = 1`)? When should a listing become `sold` (at payment confirmation or at checkout reservation), and how should simultaneous "Buy Now" clicks be handled?
6. **Missing Collection #7 & Missing Dashboard Sections:** What were the intended **Collection #7** (e.g., `notifications`), **User Dashboard Section D** (e.g., `Wishlist`), and **Admin Dashboard Section H**?
7. **Listing Statuses (`approved` vs `active`) & Soft Delete:** Should we merge `approved` and `active` into a single status, or do they mean different things? Should deleted listings be **soft-deleted** (archived) so historical orders stay intact?

### Priority 2: Important Workflow & Policy Decisions (Resolve Before Feature Build)

8. **Refund & Cancellation Policy:** Who can cancel an order and at which stage? How do buyers submit a refund request? Should Admin refunds trigger an automatic refund through the payment gateway API, or be tracked manually?
9. **Editing Live Listings:** If a seller edits an already-approved listing (e.g., price or photos), should it return to `pending` admin review? Should editing be locked once a confirmed order exists?
10. **Rejected Seller & Ban Behavior:** Can a rejected seller still buy products and/or reapply? What is the difference between **suspending** and **banning** a seller, and what happens to their live listings and open orders?
11. **Direct Admin Promotion:** Can an Admin promote a user to Seller without an `nidOrDocument` application, or should the system still record an audit entry?
12. **Notifications Channel:** For required notifications (order placed, payment success, approvals/rejections), should we implement **database-backed in-app notifications**, **email notifications**, or both?
13. **Featured Listings:** Is featuring a listing strictly a **free admin curation** action, or a **paid seller promotion**?
14. **Pre-Owned vs. New Goods:** Should sellers be allowed to list `new` condition items, or only pre-owned/used/refurbished items?
15. **NID Document Security & Media Storage:** Which storage service should host listing images, profile photos, and sensitive NID documents? What are the file size/count limits, and what privacy/retention rules apply to NID files?

### Priority 3: Experience, Analytics & Security Details (Can Confirm in Sprint 1)

16. **AI Assistant (*Bechedaw Assistant*):** Should it be a floating widget on all pages or a dedicated page? Can logged-out visitors use it? Should chat history persist across refreshes, and are rate limits required?
17. **Analytics Definitions:** What time window should monthly charts cover (e.g., last 6 or 12 months)? Which order statuses count toward revenue?
18. **Reviews, Trust Score & Testimonials:** Is seller trust score simply the average star rating? Should homepage testimonials pull from high-rated `reviews`? Can buyers edit reviews or sellers reply?
19. **Search, Location & View Tracking:** Should `location` be structured (City/District/Area) or free text? Should `sold` items be hidden from search? What is the default pagination size? How should unique listing `views` be counted?
20. **Auth & Compliance:** Is the 6-character password rule sufficient, or would you prefer stronger rules (e.g., 8+ characters with a number/symbol)? Should Google login default users to `user` role? Where should Contact Us form submissions be routed?
21. **Optional Scope Confirmation:** Which of the optional distinction features (Real-Time Messaging, Wishlist price-drop alerts, PDF Receipts, Seller-Promoted Featured Listings, Email Notifications) should be included in the initial release?

---

## 8. Resolved Decisions Log (Discovery Baseline v2)

All conflicts, missing items, and open ambiguities from Sections 6 and 7 are now resolved below. Items are strictly separated between **Client-Confirmed** decisions and **Delegated Defaults**.

### A. Client-Confirmed Decisions

| ID | Topic | Final Decision |
| :--- | :--- | :--- |
| **C1** | **Who Marks Order Delivered** | **Both** buyer and seller can mark delivery. Buyer sees **"Received / Delivered"**; Seller sees **"Shipped and Delivered"**. Each sets its own confirmation flag and timestamp. |
| **C2** | **Final Order Status Name** | Use **`completed`**. Lifecycle: `pending` → `confirmed` → `shipped` → `delivered` (one party confirmed) → **`completed`** (both parties confirmed). |
| **C3** | **When Orders Are Created** | Follow **Page 2 Step 6**: verify payment server-side first, then **create** the order record with `paymentStatus: paid`. (Use a lightweight pre-payment intent record in `payments` with `status: pending` so gateway callbacks can be verified safely and idempotently.) |
| **C4** | **Featured / Promoted Listings** | Promotion is **optional** and stored in a **separate field** (e.g., `isPromoted` / `promotion` metadata) distinct from admin curation (`isFeatured`). |
| **C5** | **Dual Listing Status Fields** | Separate into **two fields**: **Admin moderation status** (`approvalStatus`: `pending \| approved \| rejected`) and **Seller availability status** (`status`: `active \| pending \| sold`). A listing is publicly visible only when `approvalStatus = approved` AND `status = active` AND not archived. |
| **M3** | **Notifications** | **Mandatory.** Implement persistent, database-backed in-app notifications (plus toast feedback on live actions). |
| **M4 (Escrow)** | **Escrow Hold Period** | Funds remain on **escrow hold** until **both buyer and seller confirm delivery** (order status reaches `completed`). |
| **P1 (Gateway)** | **Payment Gateway & Currency** | **SSLCommerz** is the primary payment gateway. All prices, orders, payments, and analytics use **BDT** (Bangladeshi Taka). |
| **A (Condition)** | **Brand-New Items** | Selling **brand-new** items (`condition: new`) is **allowed** alongside `like-new`, `used`, and `refurbished`. |

### B. Delegated Defaults (Senior Engineer Recommendations)

Because the client asked to handle the remaining open cases, the following practical, low-risk defaults are proposed for the baseline:

| ID | Topic | Delegated Default Decision |
| :--- | :--- | :--- |
| **C6** | **Direct Seller Registration Verification** | Visitors selecting `"I want to Sell"` during signup get `role = seller, sellerStatus = pending` immediately, and are redirected after login to submit `businessName`, `businessDescription`, and `nidOrDocument` on their Seller Status page before Admin can approve them. |
| **M1** | **Missing Collection #7** | Designate **Collection #7** as **`notifications`** (aligning with mandatory persistent notifications and completing the 8-collection model). |
| **M2** | **Missing Dashboard Sections** | **User Dashboard Section D:** **Wishlist** (`/dashboard/user/wishlist`). **Admin Dashboard Section H:** **Seller Applications / Verifications** (or dedicated tab inside Sellers, keeping `/dashboard/admin/notifications` optional). |
| **M4 (Revenue)** | **Commission & "Total Revenue"** | Default platform fee/commission to **0% (configurable constant via env/config)** for MVP so payout math is transparent; Admin analytics clearly labels **GMV (Gross Sales Value)** separately from **Platform Commission**. |
| **M5** | **Refunds & Cancellations** | Buyers can request a **cancellation/refund** on `confirmed`/`shipped` orders (before `completed`) by providing a reason. Admin reviews requests in Manage Orders and marks them refunded after processing via SSLCommerz (or manual reconciliation in sandbox). |
| **M6** | **Inventory & Race Conditions** | Default `quantity = 1` for pre-owned items (optional `quantity` field for `new` bulk items, defaulting to `1`). When a buyer initiates checkout, place a **15-minute reservation lock** so two buyers cannot pay for the same single-unit listing simultaneously; mark `status = sold` once payment is verified and stock hits `0`. |
| **M7** | **Soft Delete & Listing Edits** | Add `isDeleted` (soft delete) so deleting a listing with historical orders hides it from public/search without breaking past orders or receipts. Editing `title`, `description`, `images`, `categoryId`, or `condition` on an already-approved listing resets `approvalStatus = pending` for re-moderation; price/details cannot change retroactively on existing orders (orders snapshot title & price at purchase). |
| **M8** | **File Storage & Media Limits** | Host listing/profile images on **Cloudinary** (or equivalent object storage) — max 5 listing images (JPEG/PNG/WebP, max 5 MB each). |
| **M9** | **PII / NID Document Security** | Store `nidOrDocument` in a **private, access-restricted** storage bucket/folder (never a public URL). Only the owning user and **Admins** can view it via short-lived signed URLs/protected proxy endpoint. |
| **M10** | **Missing Page Specs** | Include `/terms` (Terms & Conditions), `/checkout/[listingId]`, `/dashboard/user/wishlist`, and `/dashboard/seller/status` (for pending/rejected sellers). Render **Bechedaw Assistant** as a **floating chat drawer** accessible across public pages (plus optional `/assistant` full view). |
| **M11** | **Contact Form & BetterAuth Schema** | Persist Contact Us submissions in an internal admin inbox or email notification; keep newsletter signup UI-only per brief. Align `users` credentials with **BetterAuth's MongoDB adapter** (do not store raw/duplicate passwords outside BetterAuth's managed `account` collection). |
| **M12** | **Additional Schema Fields** | Include `rejectionReason` on `listings` and `sellerApplications`; `currency` (default `"BDT"`) on `listings`, `orders`, `payments`; `trackingNumber`/`courierName` (optional) on `orders`; and structured `location` (`division`/`city` + optional `area` text) for reliable Dhaka/city filtering. |
| **A (Accounts)** | **Rejected Seller & Suspend vs. Ban** | Rejected direct-signup sellers **can still buy** as buyers and can **reapply** after updating their application. Add `isSuspended` (temporary, reversible, hides listings from public view) distinct from `isBanned` (blocks account login/actions; open orders remain visible to Admin for resolution). |
| **A (Promotion)** | **Direct Admin Promotion** | When an Admin directly promotes a `user` to `seller`, record an auto-approved audit entry in `sellerApplications` (`reviewedBy: adminId`, note: `"Direct admin promotion"`) so approval history remains auditable. |
| **A (AI)** | **AI Assistant Access & Safety** | Accessible to both guests and logged-in users; conversation history kept **per browser session** (not persisted to DB in MVP); apply basic backend rate limiting (e.g., 20 requests/min/IP or user). Only pass non-sensitive, approved/active listing fields to the AI prompt. |
| **A (Analytics)** | **Analytics Window & Revenue Rule** | Default monthly trends to **last 6 months** (with toggle for 12 months). Revenue/GMV counts `paid` orders excluding `cancelled` and `refunded`. |
| **A (Reviews & Views)** | **Trust Score, Testimonials, Views & Pagination** | Seller trust score = **simple mean rating** (1.0–5.0) + review count. Homepage testimonials dynamically pull recent **4–5 star reviews**. Listing `views` increment once per visitor session per listing (excluding owner). Default pagination = **12 listings per page**; `sold` listings hidden from default search (optional toggle). |
| **A (Auth)** | **Password & Google Login** | Strengthen password policy slightly to **min 8 chars, 1 uppercase, 1 lowercase, 1 number** (still satisfies the brief's minimum 6 + upper + lower). New Google login users default to `role = user` and can upgrade via Become a Seller. |
| **A (Optional)** | **Optional Distinction Scope** | Include **Wishlist (Section D)**, **PDF Invoice/Receipt**, and **Email Notifications** as the primary distinction features; treat Real-Time Messaging and Paid Seller Promotion as Phase 2. |

---

## Next Step

With **Discovery Baseline v2** locked, please confirm if you approve these delegated defaults (or want any tweaked). Once confirmed, I can proceed directly to:
1. **System Requirements Specification (SRS) & User Stories**
2. **Database Schema (8 Collections + BetterAuth Alignment + ERD)**
3. **System Architecture & REST API Contract**

*(No application code has been written yet.)*
