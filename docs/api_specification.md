# REST API Specification: Bechedaw.com

**Project:** Bechedaw.com — Community Buy & Sell Marketplace for Pre-Owned Goods  
**Version:** 1.0 (Pre-Implementation Review Draft)  
**Base URL:** `/api/v1` *(Better Auth mounted separately at `/api/auth/*`)*  
**Currency Standard:** All monetary amounts are in **BDT** (Bangladeshi Taka)  
**Source Inputs:** Approved `SRS v1.1`, `System Architecture v1.0`, `Database Design v1.0`  
**Prepared By:** Senior Backend Engineer & API Architect  

> [!IMPORTANT]
> - **No implementation code** is included.
> - Every protected `/api/v1/*` endpoint verifies **Better Auth JWT** via JWKS (`jose`) and checks live account state (`isBanned`, `isSuspended`, `role`, `sellerStatus`) on mutation/privileged routes.
> - Operations requiring **MongoDB transactions (`TX`)** or **idempotency (`IDEM`)** are explicitly flagged.

---

## Global Response & Pagination Standards

### Success Envelope (`2xx`)
- `{ "success": true, "message": "string", "data": <object | array>, "meta"?: { "page": 1, "limit": 12, "total": 45, "totalPages": 4 } }`

### Error Envelope (`4xx` / `5xx`)
- `{ "success": false, "error": { "code": "ERROR_CODE", "message": "Safe human-readable message", "details"?: [{ "field": "price", "message": "Must be greater than 0" }] } }`

### Standard HTTP Status Codes
`200 OK` | `201 Created` | `400 Bad Request` | `401 Unauthorized` | `403 Forbidden` | `404 Not Found` | `409 Conflict` | `422 Unprocessable Entity` | `429 Too Many Requests` | `500 Internal Error` | `502 Upstream Gateway Error`

---

## 1. Authentication (Better Auth Mounted Routes)

| Method | Path | Purpose | Auth | Allowed Roles | Ownership | Params / Body | Validation Rules | Success Response | Error Responses | DB Operations |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/sign-up/email` | Register `Buy` (`user`) or `Sell` (`seller`, `pending`) account. | Public | Guest | N/A | Body: `name`, `email`, `password`, `image?`, `role` (`user\|seller`) | Unique lowercase email; min 8 chars + upper + lower + number; server blocks `role="admin"` & forces `sellerStatus="pending"` for sellers. | `201`: `{ user, session }` (HTTP-only cookie set). | `400` weak/invalid input; `409` duplicate email; `422` disallowed role. | Insert `users` + `account` + `session` (**TX** managed by Better Auth). |
| `POST` | `/api/auth/sign-in/email` | Authenticate with email/password. | Public | Guest | N/A | Body: `email`, `password` | Non-empty email/password; check `isBanned=false`. | `200`: `{ user, session }`. | `401` invalid credentials; `403` banned account; `429` rate limit. | Read `users`/`account`; insert `session`. |
| `POST` | `/api/auth/sign-out` | End active session. | Session | All | Own session | None | Valid active session. | `200`: `{ success: true }`. | `401` unauthenticated. | Delete `session`. |
| `GET` | `/api/auth/get-session` | Retrieve current session on reload/SSR. | Session | All | Own session | None | Reads HTTP-only session cookie. | `200`: `{ user, session }` (or `null`). | `500` server error. | Read `session` + `users`. |
| `GET` | `/api/auth/token` | Issue signed JWT for Express API calls. | Session | All | Own session | None | Valid active session. | `200`: `{ token }`. | `401` no session. | Sign JWT using active key in `jwks`. |
| `GET` | `/api/auth/jwks` | Public JWKS endpoint for `jose` verification. | Public | System | N/A | None | None. | `200`: `{ keys: [...] }`. | `500` server error. | Read public keys from `jwks`. |
| `GET/POST` | `/api/auth/callback/google` *(Optional)* | Optional Google OAuth callback. | Public | Guest | N/A | OAuth query/state | Valid OAuth state; new users default to `role="user"`. | `302` redirect with session cookie. | `401` OAuth failure. | Upsert `users`/`account`/`session`. |

---

## 2. Users

| Method | Path | Purpose | Auth | Allowed Roles | Ownership | Params / Body | Validation Rules | Success Response | Error Responses | DB Operations |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/users/me` | Fetch own profile summary. | JWT | User, Seller, Admin | Own (`req.user.id`) | None | Valid JWT. | `200`: `{ data: { user profile } }`. | `401`, `403` banned. | Read `users` (exclude sensitive internals). |
| `PATCH` | `/api/v1/users/me` | Update own profile & (sellers) business info. | JWT | User, Seller, Admin | Own only | Body: `name?`, `phone?`, `address?`, `profileImage?`, `businessName?`, `businessDescription?` | Non-empty name; strip/reject `role`, `sellerStatus`, `isBanned`, `isSuspended`. | `200`: `{ data: updatedUser }`. | `400`, `401`, `403`. | Update `users` by `_id`. |
| `GET` | `/api/v1/users/me/wishlist` | List wishlisted items (paginated). | JWT | User, Seller | Own only | Query: `page=1`, `limit=12` | Positive ints; max `limit=50`. | `200`: `{ data: Listing[], meta }`. | `401`, `403`. | Read `users.wishlist` + lookup public `listings`. |
| `POST` | `/api/v1/users/me/wishlist/:listingId` | Add listing to wishlist. | JWT | User, Seller | Own only | Param: `listingId` | Valid ObjectId; listing exists & not deleted. | `200`: `{ data: { wishlistCount } }`. | `400`, `401`, `404`. | `$addToSet` on `users.wishlist` (**IDEM**). |
| `DELETE` | `/api/v1/users/me/wishlist/:listingId` | Remove listing from wishlist. | JWT | User, Seller | Own only | Param: `listingId` | Valid ObjectId. | `200`: `{ data: { wishlistCount } }`. | `400`, `401`. | `$pull` on `users.wishlist` (**IDEM**). |
| `GET` | `/api/v1/admin/users` | List/search user accounts (Admin). | JWT | Admin | All | Query: `search?`, `isBanned?`, `page=1`, `limit=20` | Sanitized search (name/email); pagination caps. | `200`: `{ data: User[], meta }`. | `401`, `403`. | Query `users` (`role="user"`) with pagination. |
| `GET` | `/api/v1/admin/users/:id` | View user details & orders (Admin). | JWT | Admin | All | Param: `id` | Valid ObjectId. | `200`: `{ data: { user, orders } }`. | `401`, `403`, `404`. | Read `users` + `orders` by `buyerId`. |
| `PATCH` | `/api/v1/admin/users/:id/ban` | Ban or unban a user (Admin). | JWT | Admin | Cannot ban self | Param: `id`; Body: `isBanned: boolean`, `reason?` | Valid boolean; target not admin self. | `200`: `{ data: { _id, isBanned } }`. | `400`, `401`, `403`, `404`. | Update `users.isBanned`; notify if unbanned (**TX** optional). |
| `POST` | `/api/v1/admin/users/:id/promote-seller` | Directly promote Buyer to approved Seller. | JWT | Admin | All | Param: `id`; Body: `businessName?`, `businessDescription?` | Target must currently have `role="user"`. | `200`: `{ data: { user, application } }`. | `400`, `401`, `403`, `404`, `409`. | Update `users` (`role="seller"`, `sellerStatus="approved"`) + insert auto-approved `sellerApplications` (`applicationType="admin_promoted"`) + insert `notifications` (**TX**). |

---

## 3. Seller Applications

| Method | Path | Purpose | Auth | Allowed Roles | Ownership | Params / Body | Validation Rules | Success Response | Error Responses | DB Operations |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `POST` | `/api/v1/seller-applications` | Submit Become a Seller / pending seller verification docs. | JWT | User, Pending/Rejected Seller | Own (`userId`) | Body: `businessName`, `businessDescription`, `nidOrDocument` (`storageKey`, `mimeType`, `sizeBytes`) | Required fields; JPEG/PNG/PDF; `sizeBytes <= 5 MB`; no existing `pending` application. | `201`: `{ data: application }`. | `400`, `401`, `403` banned, `409` pending exists. | Insert `sellerApplications` (`status="pending"`) + notify Admin (**TX**). |
| `GET` | `/api/v1/seller-applications/me` | Get own latest application status & history. | JWT | User, Seller | Own only | None | Valid JWT. | `200`: `{ data: { current, history[] } }`. | `401`, `403`. | Read `sellerApplications` by `userId` sorted desc. |
| `GET` | `/api/v1/admin/sellers` | List all seller accounts & filter by status. | JWT | Admin | All | Query: `sellerStatus?`, `search?`, `isSuspended?`, `page=1`, `limit=20` | Valid enum filters. | `200`: `{ data: Seller[], meta }`. | `401`, `403`. | Query `users` (`role="seller"`) + counts. |
| `GET` | `/api/v1/admin/seller-applications` | List seller applications queue. | JWT | Admin | All | Query: `status?`, `page=1`, `limit=20` | Enum: `pending\|approved\|rejected`. | `200`: `{ data: Application[], meta }`. | `401`, `403`. | Query `sellerApplications` with `$lookup` on `users`. |
| `GET` | `/api/v1/admin/seller-applications/:id/document` | Get short-lived signed URL for private NID document. | JWT | Admin (or owning User) | Own or Admin | Param: `id` | Valid ObjectId. | `200`: `{ data: { signedUrl, expiresIn } }`. | `401`, `403`, `404`. | Read `sellerApplications.nidOrDocument.storageKey`; sign private URL. |
| `PATCH` | `/api/v1/admin/seller-applications/:id/review` | Approve or reject a pending seller application. | JWT | Admin | All | Param: `id`; Body: `decision` (`approved\|rejected`), `rejectionReason?` | Reason required when `rejected`; app must be `pending`. | `200`: `{ data: updatedApplication }`. | `400`, `401`, `403`, `404`, `409`. | Update `sellerApplications` + update `users` (`role`, `sellerStatus`, `businessName/Desc`) + insert `notifications` (**TX**). |
| `PATCH` | `/api/v1/admin/sellers/:id/suspend` | Temporarily suspend/unsuspend approved seller. | JWT | Admin | All | Param: `id`; Body: `isSuspended: boolean`, `reason?` | Target must be `seller`. | `200`: `{ data: { _id, isSuspended } }`. | `400`, `401`, `403`, `404`. | Update `users.isSuspended` + insert `notifications`. |
| `GET` | `/api/v1/admin/sellers/:id/overview` | View seller's listings and sales summary. | JWT | Admin | All | Param: `id` | Valid ObjectId. | `200`: `{ data: { seller, listings, sales } }`. | `401`, `403`, `404`. | Read `users`, `listings`, `orders` by `sellerId`. |

---

## 4. Categories

| Method | Path | Purpose | Auth | Allowed Roles | Ownership | Params / Body | Validation Rules | Success Response | Error Responses | DB Operations |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/categories` | List active categories (public dropdown/home). | Public | All | N/A | Query: `includeInactive?` (Admin only) | Boolean. | `200`: `{ data: Category[] }`. | `500`. | Read `categories` (`isActive=true` for public). |
| `GET` | `/api/v1/categories/:slug` | Get category details by slug. | Public | All | N/A | Param: `slug` | Non-empty string. | `200`: `{ data: Category }`. | `404`. | Read `categories` by `slug`. |
| `POST` | `/api/v1/admin/categories` | Create new category. | JWT | Admin | N/A | Body: `name`, `description`, `image`, `isActive=true` | Unique name & generated slug; valid image URL. | `201`: `{ data: Category }`. | `400`, `401`, `403`, `409` duplicate. | Insert `categories`. |
| `PATCH` | `/api/v1/admin/categories/:id` | Update category. | JWT | Admin | N/A | Param: `id`; Body: `name?`, `description?`, `image?`, `isActive?` | Valid ObjectId; unique name if changed. | `200`: `{ data: Category }`. | `400`, `401`, `403`, `404`, `409`. | Update `categories`. |
| `DELETE` | `/api/v1/admin/categories/:id` | Delete category if no listings attached. | JWT | Admin | N/A | Param: `id` | Block if any listing (incl. sold/soft-deleted) references `categoryId`. | `200`: `{ data: { deletedId } }`. | `401`, `403`, `404`, `409` in use. | Count `listings` by `categoryId`; delete `categories` if count=0. |

---

## 5. Listings

| Method | Path | Purpose | Auth | Allowed Roles | Ownership | Params / Body | Validation Rules | Success Response | Error Responses | DB Operations |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/listings` | Public search, filter, sort & paginate (**Challenge 2**). | Public | All | N/A | Query: `q?`, `category?`, `minPrice?`, `maxPrice?`, `condition?`, `city?`, `sort?` (`newest\|price_asc\|price_desc\|popular`), `page=1`, `limit=12` | `minPrice <= maxPrice`; valid enums; `limit <= 48`. | `200`: `{ data: Listing[], meta }`. | `400`. | Indexed query on `listings` (`approvalStatus="approved"`, `status="active"`, `isDeleted=false`, active seller). |
| `GET` | `/api/v1/listings/featured` | Fetch homepage featured listings. | Public | All | N/A | Query: `limit=8` | Max `limit=20`. | `200`: `{ data: Listing[] }`. | `500`. | Query `listings` (`isFeatured=true`, public visibility). |
| `GET` | `/api/v1/listings/:id` | Fetch listing detail + seller trust score. | Public / Opt JWT | All | N/A | Param: `id` | Valid ObjectId; non-public listings visible only to owner/Admin. | `200`: `{ data: { listing, seller, category } }`. | `400`, `404`. | Read `listings` + `$lookup` seller (`ratingAverage`, `ratingCount`) & category. |
| `POST` | `/api/v1/listings/:id/view` | Increment view counter once per session (excl. owner). | Public / Opt JWT | All | Non-owner | Param: `id` | Valid ObjectId; session deduplication token/header. | `200`: `{ data: { views } }`. | `404`. | Atomic `$inc` `listings.views` (**IDEM** per session). |
| `GET` | `/api/v1/seller/listings` | List own listings (all statuses, excl. deleted). | JWT | Approved Seller | Own (`sellerId`) | Query: `approvalStatus?`, `status?`, `page=1`, `limit=20` | Seller must be approved & not banned. | `200`: `{ data: Listing[], meta }`. | `401`, `403`. | Query `listings` by `sellerId` (`isDeleted=false`). |
| `POST` | `/api/v1/seller/listings` | Create listing (`approvalStatus="pending"`, `status="active"`). | JWT | Approved Seller | Own (`sellerId`) | Body: `title`, `description`, `images[]`, `price`, `categoryId`, `condition`, `location` (`city`, `area?`), `quantity=1` | `price > 0` BDT; 1–5 images; active category; valid condition; `quantity >= 1`. | `201`: `{ data: Listing }`. | `400`, `401`, `403` pending/suspended. | Insert `listings` (`currency="BDT"`, `isPromoted=false`) + notify Admin. |
| `PATCH` | `/api/v1/seller/listings/:id` | Edit own listing (material edit resets `approvalStatus="pending"`). | JWT | Approved Seller | Own (`sellerId`) | Param: `id`; Body: editable fields | Cannot alter `sellerId`, `approvalStatus`, `isFeatured`, `isPromoted`. | `200`: `{ data: Listing }`. | `400`, `401`, `403`, `404`. | Update `listings` by `{ _id, sellerId }` (conditional reset to `pending`). |
| `PATCH` | `/api/v1/seller/listings/:id/status` | Seller toggles availability (`active\|pending\|sold`). | JWT | Approved Seller | Own (`sellerId`) | Param: `id`; Body: `status` (`active\|pending\|sold`) | Valid enum; cannot re-activate if locked or qty=0 without restock. | `200`: `{ data: { _id, status } }`. | `400`, `401`, `403`, `404`, `409`. | Update `listings.status`. |
| `DELETE` | `/api/v1/seller/listings/:id` | Soft-delete own listing (preserves order history). | JWT | Approved Seller | Own (`sellerId`) | Param: `id` | Valid ObjectId. | `200`: `{ data: { _id, isDeleted: true } }`. | `401`, `403`, `404`. | Soft delete `listings` (`isDeleted=true`, `deletedAt=now`). |
| `GET` | `/api/v1/admin/listings` | Search/filter/sort all platform listings (Admin). | JWT | Admin | All | Query: `q?`, `approvalStatus?`, `status?`, `isFeatured?`, `page=1`, `limit=20` | Valid enums. | `200`: `{ data: Listing[], meta }`. | `401`, `403`. | Query `listings` (`isDeleted=false` by default). |
| `PATCH` | `/api/v1/admin/listings/:id/moderate` | Approve or reject listing. | JWT | Admin | All | Param: `id`; Body: `approvalStatus` (`approved\|rejected`), `rejectionReason?` | Reason required on `rejected`. | `200`: `{ data: Listing }`. | `400`, `401`, `403`, `404`. | Update `listings.approvalStatus` + insert `notifications` (**TX**). |
| `PATCH` | `/api/v1/admin/listings/:id/feature` | Toggle Admin `isFeatured` flag (separate from `isPromoted`). | JWT | Admin | All | Param: `id`; Body: `isFeatured: boolean` | Boolean; approved listing only for featuring. | `200`: `{ data: { _id, isFeatured } }`. | `400`, `401`, `403`, `404`. | Update `listings.isFeatured`. |
| `DELETE` | `/api/v1/admin/listings/:id` | Remove inappropriate listing (soft delete). | JWT | Admin | All | Param: `id`; Body: `reason?` | Valid ObjectId. | `200`: `{ data: { _id, isDeleted: true } }`. | `401`, `403`, `404`. | Soft delete `listings` + notify Seller. |

---

## 6. Orders

*(Orders are created strictly inside verified payment callback processing — see Section 7.)*

| Method | Path | Purpose | Auth | Allowed Roles | Ownership | Params / Body | Validation Rules | Success Response | Error Responses | DB Operations |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/orders/my-purchases` | List orders placed by current user (Buyer / Seller as buyer). | JWT | User, Seller | Own (`buyerId`) | Query: `status?`, `page=1`, `limit=20` | Valid enum. | `200`: `{ data: Order[], meta }`. | `401`, `403`. | Query `orders` by `buyerId`. |
| `GET` | `/api/v1/orders/my-sales` | List incoming orders for current Seller. | JWT | Approved Seller | Own (`sellerId`) | Query: `status?`, `page=1`, `limit=20` | Valid enum. | `200`: `{ data: Order[], meta }`. | `401`, `403`. | Query `orders` by `sellerId`. |
| `GET` | `/api/v1/orders/:id` | View order details, timeline, escrow & payment link. | JWT | User, Seller, Admin | Buyer, Seller, or Admin | Param: `id` | Valid ObjectId; IDOR check. | `200`: `{ data: Order }`. | `401`, `403`, `404`. | Read `orders` + `payments` summary. |
| `PATCH` | `/api/v1/orders/:id/ship` | Seller marks `confirmed` order as `shipped`. | JWT | Approved Seller | Own (`sellerId`) | Param: `id`; Body: `courierName?`, `trackingNumber?` | Order must be `confirmed`. | `200`: `{ data: Order }`. | `400`, `401`, `403`, `404`, `409`. | Update `orders.status="shipped"` + notify Buyer. |
| `PATCH` | `/api/v1/orders/:id/seller-deliver` | Seller clicks *"Shipped and Delivered"*. | JWT | Approved Seller | Own (`sellerId`) | Param: `id` | Status in (`confirmed`, `shipped`, `delivered`). | `200`: `{ data: Order }`. | `400`, `401`, `403`, `404`, `409`. | Set `sellerConfirmedDelivery=true`; if buyer also confirmed → `status="completed"`, `escrowStatus="released"`, notify both (**TX**, **IDEM**). |
| `PATCH` | `/api/v1/orders/:id/buyer-deliver` | Buyer clicks *"Received / Delivered"*. | JWT | User, Seller (as buyer) | Own (`buyerId`) | Param: `id` | Status in (`confirmed`, `shipped`, `delivered`). | `200`: `{ data: Order }`. | `400`, `401`, `403`, `404`, `409`. | Set `buyerConfirmedDelivery=true`; if seller also confirmed → `status="completed"`, `escrowStatus="released"`, notify both (**TX**, **IDEM**). |
| `POST` | `/api/v1/orders/:id/refund-request` | Buyer requests cancellation/refund pre-completion. | JWT | User, Seller (as buyer) | Own (`buyerId`) | Param: `id`; Body: `reason` | Non-empty reason; status in (`confirmed`, `shipped`, `delivered`); no pending request. | `200`: `{ data: Order }`. | `400`, `401`, `403`, `404`, `409`. | Update `orders.refundRequest` (`status="pending"`) + notify Admin. |
| `GET` | `/api/v1/admin/orders` | List/search/filter all platform orders. | JWT | Admin | All | Query: `search?`, `status?`, `paymentStatus?`, `escrowStatus?`, `from?`, `to?`, `page=1`, `limit=20` | Valid dates/enums. | `200`: `{ data: Order[], meta }`. | `401`, `403`. | Query `orders` with filters + pagination. |
| `PATCH` | `/api/v1/admin/orders/:id/override` | Admin manual override on stalled `delivered` order. | JWT | Admin | All | Param: `id`; Body: `action` (`complete\|refund`), `reason` | Order must be `delivered` (single-party); reason required; `refund` triggers SSLCommerz Refund API. | `200`: `{ data: Order }`. | `400`, `401`, `403`, `404`, `409`, `502`. | Update `orders` (`adminOverride`, `status`, `escrowStatus`) + notify both (**TX**). |
| `PATCH` | `/api/v1/admin/orders/:id/refund-decision` | Approve/reject buyer refund request (approval calls SSLCommerz Refund API automatically). | JWT | Admin | All | Param: `id`; Body: `decision` (`approved\|rejected`), `adminNote?` | Must have `refundRequest.status="pending"`. | `200`: `{ data: { order, payment } }`. | `400`, `401`, `403`, `404`, `409`, `502` gateway failure. | Call SSLCommerz Refund API first; only on verified success update `payments` & `orders` to `refunded` + notify both (**TX**, **IDEM**). |

---

## 7. Payments (SSLCommerz Primary, BDT)

| Method | Path | Purpose | Auth | Allowed Roles | Ownership | Params / Body | Validation Rules | Success Response | Error Responses | DB Operations |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `POST` | `/api/v1/payments/checkout/initiate` | Lock item 15 min, create pending intent, init SSLCommerz session. | JWT | User, Seller (not own item) | Non-owner buyer | Body: `listingId`, `shippingAddress` (`recipientName`, `phone`, `address`, `city`) | Publicly visible listing; `quantity >= 1`; not own listing; not locked by another buyer; **price read from DB**. | `201`: `{ data: { paymentUrl, transactionId, amount, currency: "BDT", expiresAt } }`. | `400`, `401`, `403`, `404`, `409` reserved/sold, `502`. | Atomic lock on `listings` + insert `payments` (`status="pending"`) (**TX**). |
| `POST` | `/api/v1/payments/sslcommerz/success` | Gateway success redirect callback. | Gateway | System | Verified via SSLCommerz API | Body: `tran_id`, `val_id`, `status`, `amount` | Verify `val_id` & exact BDT amount with SSLCommerz server-side API. | `302` redirect to frontend success/order page. | `302` redirect to failure page if tampered/invalid. | Check idempotency; mark `payments="paid"`; **create `orders` (`confirmed`, `paid`, `escrow="held"`)**; decrement qty/mark `sold`; clear lock; notify Buyer & Seller (**TX**, **IDEM**). |
| `POST` | `/api/v1/payments/sslcommerz/fail` | Gateway failure callback. | Gateway | System | Valid `tran_id` | Body: `tran_id`, `error?` | Match existing `pending` payment. | `302` redirect to failure/retry page. | `404` unknown `tran_id`. | Mark `payments="failed"`; release lock (**IDEM**). |
| `POST` | `/api/v1/payments/sslcommerz/cancel` | Gateway cancel callback. | Gateway | System | Valid `tran_id` | Body: `tran_id` | Match existing `pending` payment. | `302` redirect to cancelled/retry page. | `404` unknown `tran_id`. | Mark `payments="cancelled"`; release lock (**IDEM**). |
| `POST` | `/api/v1/payments/sslcommerz/ipn` | Server-to-server SSLCommerz IPN webhook. | Gateway | System | Verified via SSLCommerz API | Body: `tran_id`, `val_id`, `status`, `amount` | Same server-side verification as `/success`. | `200`: `{ received: true }`. | `400` invalid. | Same idempotent finalization as `/success` (**TX**, **IDEM**). |
| `GET` | `/api/v1/payments/my-history` | Current user's payment ledger (buyer or seller). | JWT | User, Seller | Own (`buyerId` or `sellerId`) | Query: `role=buyer\|seller`, `page=1`, `limit=20` | Valid enum. | `200`: `{ data: Payment[], meta }`. | `401`, `403`. | Query `payments` scoped to caller. |
| `GET` | `/api/v1/admin/transactions` | Platform-wide transaction ledger (Admin). | JWT | Admin | All | Query: `status?`, `search?`, `from?`, `to?`, `page=1`, `limit=20` | Valid filters. | `200`: `{ data: Payment[], meta }`. | `401`, `403`. | Query `payments` with order/user lookup. |

---

## 8. Reviews

| Method | Path | Purpose | Auth | Allowed Roles | Ownership | Params / Body | Validation Rules | Success Response | Error Responses | DB Operations |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `POST` | `/api/v1/reviews` | Submit 1 verified review per `completed` order. | JWT | User, Seller (as buyer) | Order's `buyerId` | Body: `orderId`, `rating` (1–5), `comment` | Integer `1–5`; non-empty comment; `order.status === "completed"`; no prior review. | `201`: `{ data: Review }`. | `400`, `401`, `403`, `404`, `409` duplicate. | Insert `reviews` (unique `orderId`) + recalc `users.ratingAverage/Count` (**TX**). |
| `GET` | `/api/v1/reviews/my-reviews` | List reviews written by current Buyer. | JWT | User, Seller | Own (`reviewerId`) | Query: `page=1`, `limit=20` | Pagination caps. | `200`: `{ data: Review[], meta }`. | `401`, `403`. | Query `reviews` by `reviewerId`. |
| `GET` | `/api/v1/reviews/seller/:sellerId` | Public reviews for a seller. | Public | All | N/A | Param: `sellerId`; Query: `page=1`, `limit=10` | Valid ObjectId. | `200`: `{ data: Review[], meta }`. | `400`, `404`. | Query `reviews` by `sellerId`. |
| `GET` | `/api/v1/reviews/testimonials` | Dynamic homepage testimonials (4–5 star reviews). | Public | All | N/A | Query: `limit=6` | Max `limit=12`. | `200`: `{ data: Review[] }`. | `500`. | Query `reviews` (`rating >= 4`, sorted desc). |
| `GET` | `/api/v1/admin/reviews` | List all reviews for moderation. | JWT | Admin | All | Query: `sellerId?`, `rating?`, `page=1`, `limit=20` | Valid filters. | `200`: `{ data: Review[], meta }`. | `401`, `403`. | Query `reviews` with user/listing lookup. |
| `DELETE` | `/api/v1/admin/reviews/:id` | Delete abusive/fraudulent review & update seller rating. | JWT | Admin | All | Param: `id` | Valid ObjectId. | `200`: `{ data: { deletedId } }`. | `401`, `403`, `404`. | Delete `reviews` + recalc `users.ratingAverage/Count` (**TX**). |

---

## 9. AI Assistant (*Bechedaw Assistant* — Challenge 1)

| Method | Path | Purpose | Auth | Allowed Roles | Ownership | Params / Body | Validation Rules | Success Response | Error Responses | DB Operations |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `POST` | `/api/v1/ai/assistant` | Natural-language shopping advice grounded strictly in live DB listings. | Public / Opt JWT | All | N/A | Body: `message`, `history?` (session messages, capped) | Non-empty `message` (max chars); rate limit (e.g., 20 req/min/IP or user). | `200`: `{ data: { reply: string, recommendedListings: SafeListingCard[] } }`. | `400`, `429` rate limit, `502` AI outage fallback. | Read-only MongoDB query on public `listings` & `categories` (zero private data passed to Gemini). |

---

## 10. Analytics & Dashboards (Challenge 4 — MongoDB Aggregations)

| Method | Path | Purpose | Auth | Allowed Roles | Ownership | Params / Body | Validation Rules | Success Response | Error Responses | DB Operations |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/analytics/buyer` | Buyer Dashboard overview KPIs. | JWT | User, Seller | Own | None | Valid JWT. | `200`: `{ data: { totalOrders, totalSpent, wishlistCount, recentOrders[], recentReviews[] } }`. | `401`, `403`. | Aggregation on `orders` + read `users.wishlist` + `reviews`. |
| `GET` | `/api/v1/analytics/seller` | Seller Dashboard overview & monthly revenue trend. | JWT | Approved Seller | Own (`sellerId`) | Query: `months=6\|12` | Enum `6\|12`. | `200`: `{ data: { listingCounts, totalOrders, revenueHeldEscrow, revenueReleased, pendingShipments, monthlyRevenue[], recentOrders[] } }`. | `401`, `403`. | Aggregations (`$match`, `$group`, `$sort`, `$project`) on `listings` & `orders`. |
| `GET` | `/api/v1/admin/analytics/overview` | Platform-wide Admin stats & monthly trends. | JWT | Admin | All | Query: `months=6\|12` | Enum `6\|12`. | `200`: `{ data: { totalUsers, totalSellers, listingStatusDist, totalOrders, gmv, commissionRevenue, monthlyOrders[], monthlyListings[], monthlyRevenue[], popularCategories[], pendingSellerApps, approvalTrends[] } }`. | `401`, `403`. | MongoDB aggregation pipelines (`$match`, `$group`, `$lookup`, `$project`, `$sort`) across `users`, `listings`, `orders`, `categories`, `sellerApplications`. |

---

## 11. Supporting Mandatory Endpoints (Notifications, Contact Us, Uploads)

| Method | Path | Purpose | Auth | Allowed Roles | Ownership | Params / Body | Validation Rules | Success Response | Error Responses | DB Operations |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/notifications` | Fetch persistent in-app notifications + unread count. | JWT | User, Seller, Admin | Own (`recipientId`) | Query: `isRead?`, `page=1`, `limit=20` | Pagination caps. | `200`: `{ data: { items[], unreadCount }, meta }`. | `401`, `403`. | Read `notifications` by `recipientId`. |
| `PATCH` | `/api/v1/notifications/:id/read` | Mark notification as read. | JWT | User, Seller, Admin | Own (`recipientId`) | Param: `id` | Valid ObjectId. | `200`: `{ data: { _id, isRead: true } }`. | `401`, `403`, `404`. | Update `notifications` (**IDEM**). |
| `PATCH` | `/api/v1/notifications/read-all` | Mark all own notifications as read. | JWT | User, Seller, Admin | Own (`recipientId`) | None | Valid JWT. | `200`: `{ data: { updatedCount } }`. | `401`, `403`. | `updateMany` on `notifications`. |
| `POST` | `/api/v1/contact` | Send Contact Us inquiry **via email** (`FR-005`). | Public | All | N/A | Body: `name`, `email`, `subject`, `message` | Valid email, non-empty text, rate limit. | `200`: `{ data: { sent: true } }`. | `400`, `429`, `502` mail error. | None (email dispatch). |
| `POST` | `/api/v1/uploads/image` | Upload public listing/profile image. | JWT | User, Seller, Admin | Own | Multipart file | JPEG/PNG/WebP, max 5 MB. | `201`: `{ data: { url, publicId } }`. | `400`, `401`, `413`, `502`. | None (external object storage). |
| `POST` | `/api/v1/uploads/nid` | Upload **private** seller NID document. | JWT | User, Pending/Rejected Seller | Own | Multipart file | JPEG/PNG/PDF, **max 5 MB**. | `201`: `{ data: { storageKey, mimeType, sizeBytes } }`. | `400`, `401`, `413`, `502`. | None (private storage bucket). |

---

## Transactions (`TX`) & Idempotency (`IDEM`) Summary

| Operation | Mechanism | Guarantee |
| :--- | :--- | :--- |
| Checkout Initiate (`POST /payments/checkout/initiate`) | **TX** + Conditional lock | Prevents two buyers from locking the same single-item listing. |
| SSLCommerz Success / IPN Callback | **TX** + **IDEM** + unique `transactionId` & `paymentId` | Prevents duplicate orders, duplicate payments, and half-written states. |
| Dual Delivery Confirmation (`seller-deliver` / `buyer-deliver`) | **TX** + **IDEM** | Transitions to `completed` and releases escrow exactly once when both confirm. |
| Approved Refund (`refund-decision`) | Gateway-first + **TX** + **IDEM** | Marks `refunded` only after SSLCommerz Refund API succeeds. |
| Review Create / Admin Review Delete | **TX** + unique `orderId` | Blocks duplicate reviews and keeps seller trust score consistent. |
| Seller Application Review & Admin Promotion | **TX** + partial unique index | Keeps `sellerApplications`, `users.role/sellerStatus`, and notifications synchronized. |

---

## Flagged Unresolved Minor Business Rules

These minor non-blocking items remain intentionally uninvented (carried forward from User Flows):
1. **Signup Email Verification & Forgot/Reset Password** endpoints (not requested in brief/SRS).
2. **Seller-Initiated Cancellation** endpoint for paid orders before shipping.
3. **Buyer Review Editing / Deleting** and **Seller Reply to Reviews** endpoints.
4. **Saved Shipping Address Book** endpoints (checkout currently accepts shipping info per order).
5. **Phase 2 Paid Listing Promotion** (`isPromoted`) checkout endpoint (deferred per Client decision `FR-026`).

---

## Next Step

All **planning & architecture artifacts** are now complete (Discovery v2 → SRS v1.1 → Scope & Roadmap → User Flows → System Architecture → MongoDB Database Design → REST API Specification)!

Please review and approve this **REST API Specification** — then let me know when you're ready to start scaffolding **`bechedaw-server`** and **`bechedaw-client`** following **Milestone M0**!
