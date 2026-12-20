# User Flows & Interaction Specification: Bechedaw.com

**Project:** Bechedaw.com — Community Buy & Sell Marketplace for Pre-Owned Goods  
**Version:** 1.0  
**Source Inputs:** Approved `Project Discovery Document v2`, `SRS v1.1`, `Development Scope & Roadmap`  
**Prepared By:** Senior UX Engineer & Software Analyst  

> [!IMPORTANT]
> - All flows reflect locked decisions (dual delivery confirmation, `completed` status, order creation after server-verified SSLCommerz payment, dual listing status fields, mandatory persistent notifications, automated SSLCommerz refunds, BDT currency).
> - **No code is included.**
> - Subtle gaps not defined in the SRS/brief are explicitly flagged under **Missing Business Rules / Flags** rather than silently invented.

---

## 1. Buyer Registration & Login

- **Starting Point:** Visitor is on any public page and clicks **Register** or **Login** in the Navbar (or is redirected from a protected action like **Buy Now**).
- **User Actions & System Responses:**
  1. **Register (`Buy`):** Visitor fills name, email, password, optional profile image, selects **"Buy"**, and submits.
  2. **System:** Validates fields client-side & server-side (unique email, password policy), creates active `User` account via BetterAuth, starts authenticated session, shows success toast, and redirects to Home or `/dashboard/user` (or original return URL).
  3. **Login:** Returning Buyer enters email and password (or optional Google login) and submits.
  4. **System:** Verifies credentials & checks `isBanned`, issues BetterAuth session/JWT, loads profile dropdown in Navbar, and redirects to `/dashboard/user` (or intended page).
- **Decision Points:**
  - Registration vs. Login?
  - Email already registered?
  - Password meets strength policy?
  - Account banned?
- **Error & Edge Cases:**
  - Duplicate email → inline error *"An account with this email already exists."*
  - Invalid credentials → generic error *"Invalid email or password"* (prevents user enumeration).
  - Banned account → block login with clear notice to contact support.
  - Session expired during browsing → redirect to `/login` with return path preserved.
  - Hard refresh on private route while logged in → session persists without redirecting to Login.
- **Final State:** Authenticated Buyer (`role = user`) with active session and immediate purchasing access.
- **Flagged Missing Rules:**
  - *Email verification on signup* and *Forgot Password / Password Reset* flows are not specified in the brief or SRS.

---

## 2. Seller Registration & Approval

- **Starting Point:** Visitor clicks **Register** or Hero CTA **"Start Selling"**.
- **User Actions & System Responses:**
  1. Visitor fills name, email, password, profile image, selects **"I want to Sell"**, and submits.
  2. **System:** Creates account with `role = seller`, `sellerStatus = pending`, signs user in, and redirects to `/dashboard/seller/status`.
  3. On `/dashboard/seller/status`, Pending Seller fills `businessName`, `businessDescription`, uploads `nidOrDocument` (JPEG/PNG/PDF, max 5 MB), and submits.
  4. **System:** Stores NID securely in private storage, creates `sellerApplications` record (`status = pending`), notifies Admin, and shows *"Application Under Review"* state.
  5. **Admin Action:** Admin opens `/dashboard/admin/sellers`, views application & private NID document, and clicks **Approve** or **Reject** (with reason).
  6. **System (Approve):** Updates `sellerStatus = approved`, records reviewer/timestamp, sends persistent notification to Seller, unlocks `/dashboard/seller` and listing creation.
  7. **System (Reject):** Sets `sellerStatus = rejected`, stores rejection reason, notifies user, displays reason + **Reapply** button on status page; user retains buyer capabilities.
- **Decision Points:**
  - Is NID file valid (JPEG/PNG/PDF, ≤ 5 MB)?
  - Does Admin Approve or Reject?
  - If Rejected, does the user reapply?
- **Error & Edge Cases:**
  - Pending/rejected seller manually navigates to `/dashboard/seller/listings/create` or calls seller API → blocked (`403` / redirected to Seller Status page).
  - Private NID URL accessed without Admin/owner auth → denied (`403`).
  - Upload fails mid-submission → show retryable error; do not create incomplete application.
- **Final State:** Approved Seller with full dashboard & listing access **OR** Rejected applicant (able to buy & reapply).

```mermaid
flowchart TD
  Start["Visitor clicks Register / Start Selling"] --> Form["Fill signup form + select 'Sell'"]
  Form --> Valid{"Valid & unique email?"}
  Valid -- "No" --> ErrSignup["Show validation / duplicate error"]
  ErrSignup --> Form
  Valid -- "Yes" --> CreatePend["Create Seller (sellerStatus: pending)"]
  CreatePend --> StatusPg["Redirect to Seller Status Page"]
  StatusPg --> SubmitDoc["Submit business details + NID (max 5 MB)"]
  SubmitDoc --> DocOk{"Valid type & size?"}
  DocOk -- "No" --> ErrDoc["Show upload error & retry"]
  ErrDoc --> SubmitDoc
  DocOk -- "Yes" --> AdminQ["Create pending application + notify Admin"]
  AdminQ --> Review{"Admin decision"}
  Review -- "Approve" --> Approved["sellerStatus = approved + notify Seller"]
  Approved --> Dash["Unlock Seller Dashboard"]
  Review -- "Reject" --> Rejected["sellerStatus = rejected + reason + notify"]
  Rejected --> Reapply["User can buy & reapply later"]
```

---

## 3. Existing Buyer Applying to Become a Seller

- **Starting Point:** Authenticated Buyer (`role = user`) navigates to `/dashboard/user/become-seller`.
- **User Actions & System Responses:**
  1. Buyer checks the page. If no active application exists, fills `businessName`, `businessDescription`, uploads `nidOrDocument` (JPEG/PNG/PDF, max 5 MB), and submits.
  2. **System:** Creates `sellerApplications` (`status = pending`), notifies Admin, updates page to show live `pending` status card.
  3. Once Admin approves: `users.role` becomes `seller`, `sellerStatus = approved`, persistent notification sent, and visiting `/dashboard/user/become-seller` redirects to `/dashboard/seller`.
  4. Once Admin rejects: user stays `role = user`, sees rejection reason + notification, and can submit a corrected re-application.
- **Decision Points:**
  - Does user already have a `pending`, `approved`, or `rejected` application?
  - Admin approves or rejects?
- **Error & Edge Cases:**
  - Duplicate pending submission blocked while an application is already `pending`.
  - Direct Admin promotion bypasses application form and writes an auditable auto-approved entry.
  - Banned buyer blocked from applying.
- **Final State:** Upgraded Approved Seller (retaining Buyer capabilities) **OR** remains active Buyer (`user`) with rejection notice.

---

## 4. Seller Creating & Submitting a Listing

- **Starting Point:** Approved (non-suspended, non-banned) Seller clicks **Create Listing** (`/dashboard/seller/listings/create`).
- **User Actions & System Responses:**
  1. Seller enters Title, Description, Category (from active categories), Condition (`new`, `like-new`, `used`, `refurbished`), Price (BDT), structured Location (division/city + area), Quantity (default `1`), and uploads 1–5 product images.
  2. Seller clicks **Submit Listing**.
  3. **System:** Validates all inputs & image uploads client-side and server-side; saves listing with **`approvalStatus = pending`** and **`status = active`**; displays confirmation toast; adds to Admin moderation queue; redirects Seller to `/dashboard/seller/listings`.
- **Decision Points:**
  - Is Seller approved & not suspended/banned?
  - Are all required fields, active category, positive price, and 1–5 valid images provided?
  - Is this a new listing or an edit to an already-approved listing?
- **Error & Edge Cases:**
  - Inactive/invalid category rejected.
  - Image upload failure aborts listing creation (no partial record saved).
  - Editing a live approved listing's material fields (`title`, `description`, `images`, `category`, `condition`) resets `approvalStatus = pending` for re-moderation; historical order snapshots stay untouched.
  - Deleting a listing with historical orders triggers confirmation dialog and **soft-deletes (archives)** it.
- **Final State:** Listing saved in Seller Dashboard with `approvalStatus = pending`, hidden from public until Admin approves.

---

## 5. Admin Approving or Rejecting Listings

- **Starting Point:** Admin opens **Manage Listings** (`/dashboard/admin/listings`) or clicks a new-listing notification.
- **User Actions & System Responses:**
  1. Admin filters queue by `approvalStatus = pending`, opens a listing preview (images, title, description, price, condition, seller trust info).
  2. Admin selects **Approve**, **Reject** (entering rejection reason), **Feature / Unfeature** (for approved listings), or **Remove**.
  3. **System (Approve):** Sets `approvalStatus = approved`, records notification to Seller. If seller `status = active` and seller is not suspended/banned, listing immediately appears publicly.
  4. **System (Reject):** Sets `approvalStatus = rejected`, stores `rejectionReason`, sends persistent notification to Seller. Listing stays hidden from public.
  5. **System (Remove):** Prompts confirmation dialog; soft-deletes/removes inappropriate listing and notifies Seller.
- **Decision Points:**
  - Approve vs. Reject vs. Remove?
  - Toggle `isFeatured` curation flag (independent of optional Phase 2 `isPromoted`)?
- **Error & Edge Cases:**
  - Rejecting without a reason (show validation prompting brief explanation).
  - Approving a listing whose category was deactivated or whose seller was just suspended (remains hidden until resolved).
- **Final State:** Listing publicly visible (`approved` + `active`) **OR** hidden (`rejected` with reason / removed), Seller notified.
- **Flagged Missing Rules:**
  - *Resubmission UX for rejected listings:* Brief does not explicitly state whether a Seller edits and resubmits a `rejected` listing in place or must create a new one.

```mermaid
flowchart TD
  Create["Seller submits listing form"] --> Valid{"Valid fields & 1-5 images?"}
  Valid -- "No" --> FixForm["Show validation / upload errors"]
  FixForm --> Create
  Valid -- "Yes" --> SavePend["Save: approvalStatus=pending, status=active"]
  SavePend --> Queue["Appears in Admin Moderation Queue"]
  Queue --> Decision{"Admin review"}
  Decision -- "Approve" --> App["approvalStatus = approved + notify Seller"]
  App --> Vis{"Seller status = active & not suspended?"}
  Vis -- "Yes" --> Public["Visible in Home / Search / AI"]
  Vis -- "No" --> Hidden["Saved but hidden from public"]
  Decision -- "Reject" --> Rej["approvalStatus = rejected + reason + notify"]
  Rej --> SellerView["Hidden; Seller sees rejection reason"]
```

---

## 6. Buyer Searching & Purchasing a Product

- **Starting Point:** Visitor or Buyer starts on Home Page, Navbar search bar, Browse Listings, Category Page, or **Bechedaw Assistant** (AI chat drawer).
- **User Actions & System Responses:**
  1. **Discovery:** User enters keywords, selects filters (category, min/max price BDT, condition, location), sorts (price/newest/views), and navigates pages—or asks *Bechedaw Assistant* in natural language.
  2. **System:** Queries backend MongoDB (returning only `approved` + `active` + non-deleted listings from active sellers). AI assistant grounds recommendations strictly on real matched records.
  3. **Details:** User clicks **View Details** → `/listings/[id]`. System increments view count once per session (excluding owner) and displays full info, seller trust score, wishlist toggle, and **Buy Now**.
  4. **Checkout:** Authenticated Buyer (or Seller buying another seller's item) clicks **Buy Now** → `/checkout/[listingId]`.
  5. **System:** Checks item availability & locks qty-1 listing for **15 minutes**; loads authoritative price from DB; Buyer enters/confirms recipient name, phone, and shipping address, and clicks **Proceed to Payment**.
- **Decision Points:**
  - Is user logged in? (If guest, redirect to `/login` then return.)
  - Is item the user's own listing, sold, or locked by another buyer?
  - Sufficient stock / lock acquired?
- **Error & Edge Cases:**
  - AI provider unavailable/rate-limited → friendly fallback advising manual Search & Filters.
  - Concurrent buyer clicks **Buy Now** on qty-1 item → second buyer sees *"Currently reserved by another buyer—try again shortly."*
  - Seller clicks **Buy Now** on own listing → button disabled / API returns `400`.
  - Listing price changes between browsing and checkout → checkout always shows & locks the latest DB price.
- **Final State:** Pending payment intent created (`status = pending`), item reserved for 15 minutes, Buyer redirected to SSLCommerz gateway.
- **Flagged Missing Rules:**
  - *Saved Shipping Address Book:* Not specified whether Buyers can save/reuse multiple shipping addresses or type shipping info per checkout.

---

## 7. Payment Success & Failure (SSLCommerz)

- **Starting Point:** Buyer completes, cancels, or fails payment on the SSLCommerz hosted checkout page.
- **User Actions & System Responses:**
  1. SSLCommerz redirects/posts callback to the backend callback endpoint with transaction details.
  2. **System:** Verifies payment signature, status, and **BDT amount** strictly server-side against SSLCommerz validation API and the pending payment record.
  3. **Success Path (Idempotent):**
     - Checks if transaction ID was already processed (if yes, redirects cleanly without duplicating).
     - Updates `payments` record to `status = paid` (storing gateway response).
     - **Creates `orders` record** with `paymentStatus = paid`, `status = confirmed`, item snapshot (title/price), and **escrow status = `held`** (per Client Decision C3 / Page 2 Step 6).
     - Decrements stock / marks single-item listing `status = sold`; releases reservation lock.
     - Sends persistent notifications to Buyer (*Payment Successful*) and Seller (*New Order Received*).
     - Redirects Buyer to Order Details / Success Confirmation page.
  4. **Failure / Cancel / Tampered Path:**
     - Does **not** create an `orders` record.
     - Marks payment intent `failed` (or `cancelled`).
     - Immediately releases the 15-minute reservation lock so the item is available again.
     - Redirects Buyer to friendly Failure/Cancelled page with **Retry Payment** button (if item is still available).
- **Decision Points:**
  - Already processed callback (duplicate)?
  - Server-side SSLCommerz verification passed?
  - Paid amount matches DB amount?
- **Error & Edge Cases:**
  - User refreshes success URL or SSLCommerz sends duplicate IPN → idempotent handler returns existing order safely.
  - Tampered amount / spoofed callback → rejected, logged as security warning, no order created.
  - Network/DB hiccup mid-finalization → logged for Admin reconciliation; buyer shown safe status message.
- **Final State:** Verified `paid` payment + `confirmed` order with escrow `held` **OR** `failed` intent with no order and unlocked listing.

```mermaid
flowchart TD
  CB["SSLCommerz callback hits backend"] --> Dup{"Already processed?"}
  Dup -- "Yes" --> Idem["Return existing order (no duplicate)"]
  Dup -- "No" --> Verify{"Server-side verify + BDT amount match?"}
  Verify -- "No / Failed / Cancelled" --> Fail["Mark payment failed + release 15-min lock"]
  Fail --> FailPg["No order created; show retry page"]
  Verify -- "Yes" --> Paid["Mark payment = paid"]
  Paid --> CreateOrd["Create Order (confirmed, paid, escrow: held)"]
  CreateOrd --> Stock["Decrement qty / mark listing sold"]
  Stock --> Notify["Notify Buyer & Seller"]
  Notify --> SuccessPg["Redirect to Order Details page"]
```

---

## 8. Seller Processing an Order

- **Starting Point:** Approved Seller opens **My Sales** (`/dashboard/seller/sales`) or clicks a new-order notification.
- **User Actions & System Responses:**
  1. Seller inspects order details (item snapshot, buyer shipping info, BDT amount, `paymentStatus = paid`, escrow `held`).
  2. Seller prepares/dispatches the item and clicks either:
     - **Mark as Shipped** (optionally adding courier name & tracking number) → `status = shipped`; notifies Buyer.
     - **Shipped and Delivered** → sets `sellerConfirmedDelivery = true` + timestamp.
  3. **System:** Checks whether Buyer has already confirmed delivery:
     - If Buyer has **not** confirmed yet → sets `status = delivered`, keeps escrow **`held`**, notifies Buyer to confirm receipt.
     - If Buyer **already** confirmed → sets `status = **`completed`**`, **ends escrow hold**, updates Seller's released earnings, notifies both parties.
- **Decision Points:**
  - Mark `shipped` only vs. `shipped and delivered`?
  - Has Buyer already confirmed delivery?
- **Error & Edge Cases:**
  - Seller attempts to process another seller's order → `403`.
  - Seller tries to modify a `refunded` or `completed` order → blocked.
  - Suspended seller handling previously confirmed orders → Admin may assist/monitor.
- **Final State:** Order is `shipped`, `delivered` (awaiting Buyer), or `completed` (escrow released).
- **Flagged Missing Rules:**
  - *Seller-Initiated Cancellation:* The brief does not specify whether a Seller can cancel a paid order (e.g., item damaged before shipping) without Buyer/Admin involvement.

---

## 9. Buyer Marking an Order Delivered (Dual Confirmation & Escrow Release)

- **Starting Point:** Buyer opens **My Orders** (`/dashboard/user/orders/[id]`) or Seller's **My Purchases** (`/dashboard/seller/purchases`).
- **User Actions & System Responses:**
  1. Buyer receives the physical product and clicks **"Received / Delivered"**.
  2. **System:** Prompts quick confirmation dialog; records `buyerConfirmedDelivery = true` + timestamp.
  3. **System evaluates dual confirmation:**
     - If Seller has **not** confirmed yet → sets `status = delivered`, keeps escrow **`held`**, notifies Seller.
     - If Seller **already** confirmed → sets `status = **`completed`**`, **ends escrow hold**, enables **Leave a Review** button, notifies both parties.
  4. **Stalled Single-Party Case:** If one party confirms and the counterpart never responds, **Admin** can inspect the order and execute a **manual override** (to `completed` + release escrow, or `refunded` via SSLCommerz Refund API) with an audit record.
- **Decision Points:**
  - Has Seller already confirmed delivery?
  - Is the order stalled requiring Admin manual override?
  - Does Buyer request a cancellation/refund before completion instead?
- **Error & Edge Cases:**
  - Double-clicking confirmation button → idempotent (no error/duplicate state).
  - Buyer requests refund on `confirmed`/`shipped` order → routed to Admin Orders queue; Admin approval triggers automatic **SSLCommerz Refund API** and marks `refunded`.
- **Final State:** `delivered` (escrow held, awaiting counterpart) **OR** `completed` (both confirmed, escrow released, review unlocked).

```mermaid
flowchart TD
  Ord["Order: confirmed / shipped (escrow: held)"] --> Actor{"Who confirms delivery?"}
  Actor -- "Seller clicks 'Shipped and Delivered'" --> SFlag["Set sellerConfirmedDelivery = true"]
  Actor -- "Buyer clicks 'Received / Delivered'" --> BFlag["Set buyerConfirmedDelivery = true"]
  SFlag --> Check{"Both Buyer & Seller confirmed?"}
  BFlag --> Check
  Check -- "No (only one)" --> Deliv["Status = delivered (escrow HELD)"]
  Deliv --> Stalled{"Counterpart unresponsive?"}
  Stalled -- "No" --> Actor
  Stalled -- "Yes (dispute/timeout)" --> AdminOvr["Admin Manual Override (complete or refund)"]
  Check -- "Yes (both)" --> Comp["Status = completed + Escrow RELEASED"]
  Comp --> ReviewOpen["Unlock Leave a Review for Buyer"]
```

---

## 10. Buyer Submitting a Review

- **Starting Point:** Buyer has a **`completed`** order and clicks **Leave a Review** on Order Details or My Orders.
- **User Actions & System Responses:**
  1. Buyer selects a star rating (`1–5`), enters review comment, and clicks **Submit Review**.
  2. **System:** Validates order ownership, `status = completed`, and uniqueness (no existing review for that `orderId`).
  3. Saves review, recalculates Seller's mean trust score + review count, displays review in `/dashboard/user/reviews` and on Seller/listing pages, and shows success toast.
- **Decision Points:**
  - Is order status `completed`?
  - Has a review already been submitted for this `orderId`?
- **Error & Edge Cases:**
  - Attempting to review a `confirmed`, `shipped`, or single-party `delivered` order → blocked with explanation.
  - Duplicate submission (API replay or double submit) → rejected (`409 Conflict`).
  - Rating outside `1–5` or empty comment → validation error.
- **Final State:** Verified review published; Seller trust score updated; button changes to *Reviewed*.
- **Flagged Missing Rules:**
  - *Review editing/deletion by buyer* and *Seller replies to reviews* are not defined in the brief.

---

## 11. Admin Managing Users, Sellers, Orders & Listings

- **Starting Point:** Authenticated Admin logs in and opens `/dashboard/admin`.
- **User Actions & System Responses:**
  1. **Overview Analytics (`/dashboard/admin`):** Views MongoDB-aggregated KPIs (Users, Sellers, Listings by status, Orders, GMV vs. 0% configurable commission, 6/12-month trends, popular categories, pending seller applications).
  2. **Users (`/dashboard/admin/users`):** Searches by name/email, inspects order history, **bans/unbans** users (confirmation dialog), or **promotes** a Buyer directly to Seller (writes auto-approved audit entry).
  3. **Sellers (`/dashboard/admin/sellers`):** Filters by `pending`/`approved`/`rejected`, reviews applications & private NID docs, approves/rejects, views each seller's listings/sales, **suspends** (temporary, hides listings) or **bans** (blocks login/actions).
  4. **Listings (`/dashboard/admin/listings`):** Searches/filters/sorts all listings, approves/rejects (with reason), toggles `isFeatured`, or removes inappropriate listings.
  5. **Categories (`/dashboard/admin/categories`):** Full CRUD; deletion blocked (`409`) if any listing references the category.
  6. **Orders & Refunds (`/dashboard/admin/orders`):** Searches/filters by order ID, user, status, payment status, date. Handles:
     - **Refund requests:** Approving automatically triggers **SSLCommerz Refund API**, records gateway refund ref, sets `status = refunded` & `paymentStatus = refunded`, notifies Buyer & Seller.
     - **Stalled `delivered` orders:** Performs manual override to `completed` (release escrow) or `refunded` with audit note.
  7. **Transactions (`/dashboard/admin/transactions`):** Audits all payment/refund records (ID, order, buyer, seller, BDT amount, method, status).
  8. **Reviews (`/dashboard/admin/reviews`):** Views all reviews and deletes abusive/fraudulent ones (recalculating seller trust score).
- **Decision Points:**
  - Ban vs. Suspend seller?
  - Approve vs. Reject refund request?
  - Delete category with vs. without attached listings?
- **Error & Edge Cases:**
  - Non-admin attempting `/dashboard/admin/*` or admin APIs → blocked (`403` / Unauthorized page).
  - SSLCommerz Refund API failure/timeout → do **not** mark order `refunded`; log gateway error and show retry option to Admin.
  - Deleting category with listings → HTTP `409` with message suggesting deactivation instead.
- **Final State:** Updated governance records, reconciled escrow/refunds, persistent notifications dispatched to affected users, and refreshed live analytics.

---

## Summary of Flagged Missing Rules (Non-Blocking for Design)

These small items were intentionally **not** invented; flag any you want formalized before implementation:

1. **Email verification on signup** and **Forgot Password / Reset Password** flow (Flow 1).
2. **Resubmitting a rejected listing** — edit in place vs. create a new listing (Flow 5).
3. **Saved shipping address book** vs. entering address on each checkout (Flow 6).
4. **Seller-initiated cancellation** on paid orders before shipping (Flow 8).
5. **Buyer review editing/deletion** and **Seller review replies** (Flow 10).

---

## Next Step

Please review these user flows. Whenever you're ready, let me know if you want any adjustments or if I should proceed to the **Database Schema Design & ERD**!
