# MongoDB Database Design & Schema Specification: Bechedaw.com

**Project:** Bechedaw.com — Community Buy & Sell Marketplace for Pre-Owned Goods  
**Version:** 1.0 (Pre-Implementation Review Draft)  
**Database Engine:** MongoDB (Atlas replica set recommended for multi-document transactions)  
**Source Inputs:** `Assignment-10_CAT_0004`, Approved `Discovery v2`, `SRS v1.1`, `System Architecture v1.0`  
**Prepared By:** Senior Database Architect (MongoDB)  

> [!IMPORTANT]
> **Origin Legend (Strict Separation)**
> - **[Brief]:** Explicitly required by `Assignment-10_CAT_0004`.
> - **[Client]:** Explicitly decided by the client during Discovery/SRS review.
> - **[Rec]:** Senior Database Architect recommendation for integrity, security, or performance.
> - **No application code** is included in this document.

---

## 1. Review of Proposed Collections & Missing / Redundant Items

The assignment states *"8 MongoDB collections"* but names 7 (`users`, `categories`, `listings`, `orders`, `payments`, `reviews`, and skips `#7` to `8. sellerApplications`).

| Collection | Status | Notes |
| :--- | :--- | :--- |
| **`users`** | **[Brief]** | Keep. Align with Better Auth `user` collection via `additionalFields` (Better Auth manages passwords in `account`, **not** as a plaintext/duplicate `password` field on `users`). |
| **`categories`** | **[Brief]** | Keep. Add unique normalized constraint to prevent duplicate category names. |
| **`listings`** | **[Brief]** | Keep. Split status into **`approvalStatus`** (admin) and **`status`** (seller) per **[Client]**. Add soft-delete, reservation lock, `quantity`, `currency`, and optional Phase 2 `isPromoted`. |
| **`orders`** | **[Brief]** | Keep. Created **only after verified payment** per **[Client]**. Add immutable item snapshot, dual delivery confirmations, escrow tracking, refund request fields, and `paymentId` link. |
| **`payments`** | **[Brief]** | Keep. Doubles as pre-payment **intent record** (`status: pending`) prior to SSLCommerz redirect and immutable verified transaction record (`paid`/`failed`/`refunded`). |
| **`reviews`** | **[Brief]** | Keep. Unique `orderId` enforces strictly one review per `completed` order. |
| **`notifications`** | **[Rec / Missing #7]** | **Missing from brief!** Fills the omitted Collection #7 slot and satisfies mandatory persistent in-app notifications (**[Client]**). |
| **`sellerApplications`** | **[Brief]** | Keep. Add `rejectionReason`, `applicationType` (application vs. direct admin promotion audit), and partial unique index preventing duplicate `pending` applications per user. |
| *Better Auth Managed:* `session`, `account`, `verification`, `jwks` | **[Rec / Auth Stack]** | Automatically created and managed by **Better Auth** (MongoDB adapter + JWT plugin). Do **not** manually mutate these outside Better Auth APIs. |

### Identified Redundant / Missing Items
- **Unnecessary field on `users`:** `password` **[Brief]** — **Remove from `users`** when using Better Auth, which securely stores password hashes in its managed `account` collection.
- **No separate `refundRequests` or `escrowLedger` collection needed for MVP:** Embedding refund-request state and escrow fields directly on `orders` keeps transactions atomic and matches the 8-collection assignment boundary. *(Can be split out in Phase 2 if partial/multi-item refunds are introduced.)*
- **No separate `wishlist` collection needed for MVP:** Keeping `wishlist` as an array of `ObjectId` refs on `users` **[Brief]** is fast and simple for typical per-user bookmark counts (<500 items).
- **Optional Future Collection:** `auditLogs` (Phase 2) if compliance requires immutable admin action logs beyond `reviewedBy`/`reviewedAt` and order override notes.

---

## 2. Entity-Relationship Diagram (ERD)

```mermaid
erDiagram
  USERS ||--o{ LISTINGS : "sells (sellerId)"
  USERS ||--o{ ORDERS : "buys (buyerId)"
  USERS ||--o{ ORDERS : "fulfills (sellerId)"
  USERS ||--o{ PAYMENTS : "initiates (buyerId)"
  USERS ||--o{ REVIEWS : "writes (reviewerId)"
  USERS ||--o{ REVIEWS : "receives (sellerId)"
  USERS ||--o{ SELLER_APPLICATIONS : "submits (userId)"
  USERS ||--o{ SELLER_APPLICATIONS : "reviews (reviewedBy)"
  USERS ||--o{ NOTIFICATIONS : "receives (recipientId)"
  USERS }o--o{ LISTINGS : "wishlists (wishlist[])"
  CATEGORIES ||--o{ LISTINGS : "classifies (categoryId)"
  LISTINGS ||--o{ ORDERS : "ordered in (listingId)"
  LISTINGS ||--o{ PAYMENTS : "intent for (listingId)"
  LISTINGS ||--o{ REVIEWS : "reviewed for (listingId)"
  PAYMENTS ||--o| ORDERS : "creates on paid (paymentId)"
  ORDERS ||--o| REVIEWS : "receives at most 1 (orderId)"
```

---

## 3. Collection Schemas

*(Common convention: `_id` is MongoDB `ObjectId`, timestamps are UTC `Date`.)*

### 3.1 `users` (Core + Better Auth `user` Model)

| Field | Type | Req / Opt | Origin | Description / Constraints |
| :--- | :--- | :---: | :---: | :--- |
| `_id` | `ObjectId` | Req | [Brief] | Primary key. (Better Auth references this ID.) |
| `name` | `String` | Req | [Brief] | Full display name. |
| `email` | `String` | Req | [Brief] | **Unique**, lowercase trimmed. |
| `emailVerified` | `Boolean` | Req | [Rec] | Managed by Better Auth (default `false`). |
| `image` / `profileImage` | `String` | Opt | [Brief] | Public avatar URL. *(Map Better Auth `image` cleanly.)* |
| `phone` | `String` | Opt | [Brief] | Contact / shipping phone number. |
| `address` | `String` | Opt | [Brief] | General user address. |
| `role` | `String` | Req | [Brief] | Enum: `admin \| user \| seller` (default `user`). |
| `sellerStatus` | `String` | Opt | [Brief] | Enum: `pending \| approved \| rejected` (used when `role = seller`). |
| `businessName` | `String` | Opt | [Brief] | Seller shop/business display name. |
| `businessDescription` | `String` | Opt | [Brief] | Seller storefront description. |
| `isBanned` | `Boolean` | Req | [Brief] | Default `false`. Blocks login & actions immediately. |
| `isSuspended` | `Boolean` | Req | [Rec] | Default `false`. Temporary seller restriction; hides live listings. |
| `ratingAverage` | `Number` | Req | [Rec] | Cached mean seller rating (`0.0–5.0`, default `0`). |
| `ratingCount` | `Number` | Req | [Rec] | Cached total active review count (default `0`). |
| `wishlist` | `Array<ObjectId>` | Req | [Brief] | Default `[]`. Refs `listings._id`. |
| `createdAt` | `Date` | Req | [Brief] | Creation timestamp. |
| `updatedAt` | `Date` | Req | [Brief] | Last updated timestamp. |

> *Note:* `password` from the brief is intentionally omitted here because Better Auth stores hashed credentials in its managed `account` collection.

### 3.2 `categories`

| Field | Type | Req / Opt | Origin | Description / Constraints |
| :--- | :--- | :---: | :---: | :--- |
| `_id` | `ObjectId` | Req | [Brief] | Primary key. |
| `name` | `String` | Req | [Brief] | **Unique**, trimmed display name (e.g., `Electronics`). |
| `slug` | `String` | Req | [Rec] | **Unique**, URL-safe lowercase identifier (e.g., `electronics`). |
| `description` | `String` | Req | [Brief] | Category summary. |
| `image` | `String` | Req | [Brief] | Public category image URL. |
| `isActive` | `Boolean` | Req | [Brief] | Default `true`. Controls visibility in dropdowns/public browse. |
| `createdAt` | `Date` | Req | [Brief] | Creation timestamp. |
| `updatedAt` | `Date` | Req | [Rec] | Last updated timestamp. |

### 3.3 `listings`

| Field | Type | Req / Opt | Origin | Description / Constraints |
| :--- | :--- | :---: | :---: | :--- |
| `_id` | `ObjectId` | Req | [Brief] | Primary key. |
| `title` | `String` | Req | [Brief] | Listing title. |
| `description` | `String` | Req | [Brief] | Full item description. |
| `images` | `Array<String>` | Req | [Brief] | 1–5 public image URLs (JPEG/PNG/WebP, max 5 MB each). |
| `price` | `Number` | Req | [Brief] | Positive integer/number in **BDT** (`> 0`). |
| `currency` | `String` | Req | [Client] | Fixed default `"BDT"`. |
| `categoryId` | `ObjectId` | Req | [Brief] | Ref `categories._id`. |
| `condition` | `String` | Req | [Brief] | Enum: `new \| like-new \| used \| refurbished` (`new` allowed **[Client]**). |
| `location` | `Object` | Req | [Rec] | `{ city: String, area?: String }` (structured for filtering like Dhaka; replaces free-text string **[Brief]**). |
| `sellerId` | `ObjectId` | Req | [Brief] | Ref `users._id`. Immutable owner reference. |
| `approvalStatus` | `String` | Req | [Client] | Admin moderation enum: `pending \| approved \| rejected` (default `pending`). |
| `status` | `String` | Req | [Client] | Seller availability enum: `active \| pending \| sold` (default `active`). |
| `rejectionReason` | `String` | Opt | [Rec] | Required when `approvalStatus = rejected`. |
| `quantity` | `Number` | Req | [Rec] | Integer `>= 0` (default `1` for pre-owned single-item listings). |
| `reservedBy` | `ObjectId` | Opt | [Rec] | Ref `users._id` holding temporary 15-min checkout lock. |
| `reservedUntil` | `Date` | Opt | [Rec] | Expiration timestamp of checkout reservation lock. |
| `isFeatured` | `Boolean` | Req | [Brief] | Default `false`. Admin homepage curation flag. |
| `isPromoted` | `Boolean` | Req | [Client] | Default `false`. Separate optional seller promotion flag (**Phase 2**). |
| `promotionExpiresAt` | `Date` | Opt | [Rec] | Optional expiry timestamp for Phase 2 paid promotion. |
| `views` | `Number` | Req | [Brief] | Default `0`. Incremented once per session (excluding owner). |
| `isDeleted` | `Boolean` | Req | [Rec] | Default `false`. Soft-delete flag preserving order history. |
| `deletedAt` | `Date` | Opt | [Rec] | Timestamp when archived/removed. |
| `createdAt` | `Date` | Req | [Brief] | Creation timestamp. |
| `updatedAt` | `Date` | Req | [Brief] | Last updated timestamp. |

> **Public Visibility Rule:** `approvalStatus === "approved" && status === "active" && isDeleted === false` (plus joined seller has `isSuspended === false && isBanned === false`).

### 3.4 `payments` (Intent + Verified Ledger)

| Field | Type | Req / Opt | Origin | Description / Constraints |
| :--- | :--- | :---: | :---: | :--- |
| `_id` | `ObjectId` | Req | [Brief] | Primary key. |
| `transactionId` | `String` | Req | [Brief] | **Unique** app-generated ID (`tran_id` sent to SSLCommerz). |
| `orderId` | `ObjectId` | Opt | [Brief] | Ref `orders._id` (populated immediately once order is created on verified payment **[Client]**). |
| `listingId` | `ObjectId` | Req | [Rec] | Ref `listings._id` (links pre-payment intent to target item). |
| `buyerId` | `ObjectId` | Req | [Rec] | Ref `users._id` who initiated checkout. |
| `sellerId` | `ObjectId` | Req | [Rec] | Ref `users._id` owning the listing. |
| `amount` | `Number` | Req | [Brief] | Authoritative DB-sourced amount in **BDT** (`> 0`). |
| `currency` | `String` | Req | [Client] | Default `"BDT"`. |
| `method` | `String` | Req | [Brief] | Default `"sslcommerz"` (sub-method e.g. `bkash`/`visa` updated from gateway response). |
| `status` | `String` | Req | [Brief] | Enum: `pending \| paid \| failed \| cancelled \| refunded`. |
| `shippingSnapshot` | `Object` | Req | [Rec] | `{ recipientName, phone, address, city }` saved before redirect so order creation needs zero frontend resubmission. |
| `gatewayValId` | `String` | Opt | [Rec] | SSLCommerz `val_id` used for server-side validation. |
| `gatewayBankTranId` | `String` | Opt | [Rec] | SSLCommerz `bank_tran_id` **required for automatic Refund API**. |
| `gatewayResponse` | `Object` | Opt | [Brief] | Sanitized raw validation payload from SSLCommerz. |
| `refundRefId` | `String` | Opt | [Rec] | Returned by SSLCommerz Refund API on approved refund. |
| `refundedAt` | `Date` | Opt | [Rec] | Timestamp of verified refund completion. |
| `createdAt` | `Date` | Req | [Brief] | Intent creation timestamp. |
| `updatedAt` | `Date` | Req | [Rec] | Last status update timestamp. |

### 3.5 `orders`

*(Created **only** after SSLCommerz server-side payment verification succeeds — **[Client]** Decision C3 / Page 2 Step 6.)*

| Field | Type | Req / Opt | Origin | Description / Constraints |
| :--- | :--- | :---: | :---: | :--- |
| `_id` | `ObjectId` | Req | [Brief] | Primary key. |
| `orderNumber` | `String` | Req | [Rec] | **Unique** human-readable code (e.g., `BCH-2026-000142`). |
| `paymentId` | `ObjectId` | Req | [Rec] | **Unique** ref `payments._id` (hard guarantee: 1 payment = max 1 order). |
| `buyerId` | `ObjectId` | Req | [Brief] | Ref `users._id`. |
| `sellerId` | `ObjectId` | Req | [Brief] | Ref `users._id`. |
| `listingId` | `ObjectId` | Req | [Brief] | Ref `listings._id`. |
| `itemSnapshot` | `Object` | Req | [Rec] | Immutable snapshot `{ title, image, condition, unitPrice, quantity, categoryName }` protecting order history from later edits/deletes. |
| `amount` | `Number` | Req | [Brief] | Total order amount in **BDT**. |
| `commissionRate` | `Number` | Req | [Client] | Configurable MVP default `0` (`0.00`). |
| `commissionAmount` | `Number` | Req | [Rec] | Platform fee in BDT (`amount * commissionRate`). |
| `sellerPayoutAmount` | `Number` | Req | [Rec] | Net amount owed to seller (`amount - commissionAmount`). |
| `currency` | `String` | Req | [Client] | Default `"BDT"`. |
| `status` | `String` | Req | [Client] | Enum: `confirmed \| shipped \| delivered \| completed \| cancelled \| refunded` (created as `confirmed`). |
| `paymentStatus` | `String` | Req | [Brief] | Enum: `paid \| refunded` (kept synchronized with `payments.status`). |
| `escrowStatus` | `String` | Req | [Client] | Enum: `held \| released \| refunded` (starts `held`; transitions to `released` when **both** confirm delivery). |
| `escrowReleasedAt` | `Date` | Opt | [Rec] | Timestamp when escrow hold ended. |
| `sellerConfirmedDelivery` | `Boolean` | Req | [Client] | Default `false`. Set `true` via Seller *"Shipped and Delivered"*. |
| `sellerDeliveredAt` | `Date` | Opt | [Rec] | Timestamp of Seller confirmation. |
| `buyerConfirmedDelivery` | `Boolean` | Req | [Client] | Default `false`. Set `true` via Buyer *"Received / Delivered"*. |
| `buyerDeliveredAt` | `Date` | Opt | [Rec] | Timestamp of Buyer confirmation. |
| `shippingAddress` | `Object` | Req | [Brief] | `{ recipientName, phone, address, city }`. |
| `courierName` | `String` | Opt | [Rec] | Optional courier entered by Seller when shipping. |
| `trackingNumber` | `String` | Opt | [Rec] | Optional tracking ID entered by Seller. |
| `refundRequest` | `Object` | Opt | [Rec] | `{ status: "none" \| "pending" \| "approved" \| "rejected", reason, requestedAt, resolvedBy?, resolvedAt?, adminNote? }`. |
| `adminOverride` | `Object` | Opt | [Client] | Audit info if Admin manually overrides stalled `delivered` order: `{ action, adminId, reason, overriddenAt }`. |
| `createdAt` | `Date` | Req | [Brief] | Order creation timestamp (post-payment). |
| `updatedAt` | `Date` | Req | [Brief] | Last update timestamp. |

### 3.6 `reviews`

| Field | Type | Req / Opt | Origin | Description / Constraints |
| :--- | :--- | :---: | :---: | :--- |
| `_id` | `ObjectId` | Req | [Brief] | Primary key. |
| `orderId` | `ObjectId` | Req | [Brief] | **Unique** ref `orders._id` (strictly 1 review per `completed` order). |
| `reviewerId` | `ObjectId` | Req | [Brief] | Ref `users._id` (must match `order.buyerId`). |
| `sellerId` | `ObjectId` | Req | [Brief] | Ref `users._id` (must match `order.sellerId`). |
| `listingId` | `ObjectId` | Req | [Brief] | Ref `listings._id`. |
| `rating` | `Number` | Req | [Brief] | Integer `1` to `5`. |
| `comment` | `String` | Req | [Brief] | Non-empty review text. |
| `createdAt` | `Date` | Req | [Brief] | Submission timestamp. |

### 3.7 `notifications` *(Fills Missing Collection #7)*

| Field | Type | Req / Opt | Origin | Description / Constraints |
| :--- | :--- | :---: | :---: | :--- |
| `_id` | `ObjectId` | Req | [Rec] | Primary key. |
| `recipientId` | `ObjectId` | Req | [Rec] | Ref `users._id`. |
| `type` | `String` | Req | [Rec] | Enum: `seller_application \| listing_moderation \| order_placed \| payment_success \| order_shipped \| delivery_confirmed \| order_completed \| refund_update \| admin_action`. |
| `title` | `String` | Req | [Rec] | Short heading (e.g., `"New Order Received"`). |
| `message` | `String` | Req | [Rec] | Human-readable summary. |
| `entityType` | `String` | Opt | [Rec] | Enum: `order \| listing \| sellerApplication \| payment`. |
| `entityId` | `ObjectId` | Opt | [Rec] | Target document ID for deep linking. |
| `isRead` | `Boolean` | Req | [Rec] | Default `false`. |
| `readAt` | `Date` | Opt | [Rec] | Timestamp when marked read. |
| `createdAt` | `Date` | Req | [Rec] | Creation timestamp. |

### 3.8 `sellerApplications`

| Field | Type | Req / Opt | Origin | Description / Constraints |
| :--- | :--- | :---: | :---: | :--- |
| `_id` | `ObjectId` | Req | [Brief] | Primary key. |
| `userId` | `ObjectId` | Req | [Brief] | Ref `users._id`. |
| `applicationType` | `String` | Req | [Rec] | Enum: `self_applied \| admin_promoted` (keeps direct promotions auditable). |
| `businessName` | `String` | Req | [Brief] | Proposed shop/business name. |
| `businessDescription` | `String` | Req | [Brief] | Description of goods/store. |
| `nidOrDocument` | `Object` | Req | [Brief+Rec] | Private storage metadata `{ storageKey, mimeType, sizeBytes }` (**never** a public URL). |
| `status` | `String` | Req | [Brief] | Enum: `pending \| approved \| rejected`. |
| `rejectionReason` | `String` | Opt | [Rec] | Shown to applicant on rejection. |
| `reviewedBy` | `ObjectId` | Opt | [Brief] | Ref `users._id` (Admin who decided). |
| `reviewedAt` | `Date` | Opt | [Brief] | Decision timestamp. |
| `createdAt` | `Date` | Req | [Brief] | Submission timestamp. |

---

## 4. Unique Constraints & Index Recommendations

### 4.1 Critical Unique Constraints
| Collection | Index Definition | Purpose |
| :--- | :--- | :--- |
| `users` | `{ email: 1 }` (**unique**) | Prevents duplicate accounts. |
| `categories` | `{ name: 1 }` (**unique**), `{ slug: 1 }` (**unique**) | Prevents duplicate category entries. |
| `payments` | `{ transactionId: 1 }` (**unique**) | Prevents duplicate SSLCommerz transaction records / callback replays. |
| `orders` | `{ paymentId: 1 }` (**unique**), `{ orderNumber: 1 }` (**unique**) | Hard DB guarantee: one verified payment can create **at most one order**. |
| `reviews` | `{ orderId: 1 }` (**unique**) | Hard DB guarantee: **at most one review per order**. |
| `sellerApplications` | `{ userId: 1 }` (**partial unique** where `status: "pending"`) | Prevents a user from submitting multiple simultaneous pending applications while allowing reapplication after rejection. |

### 4.2 Query & Aggregation Performance Indexes
| Collection | Recommended Index | Primary Query / Feature Served |
| :--- | :--- | :--- |
| `listings` | `{ approvalStatus: 1, status: 1, isDeleted: 1, createdAt: -1 }` | Default public Browse & newest sort. |
| `listings` | `{ approvalStatus: 1, status: 1, isDeleted: 1, price: 1 }` | Public price range filtering & price sorting. |
| `listings` | `{ approvalStatus: 1, status: 1, isDeleted: 1, views: -1 }` | Popularity sort. |
| `listings` | `{ categoryId: 1, condition: 1, "location.city": 1, price: 1 }` | Challenge 2 compound filtering. |
| `listings` | `{ title: "text", description: "text" }` | Challenge 2 keyword search (and AI retrieval). |
| `listings` | `{ sellerId: 1, isDeleted: 1, createdAt: -1 }` | Seller Dashboard — My Listings. |
| `listings` | `{ isFeatured: 1, approvalStatus: 1, status: 1 }` | Home Page Featured Listings. |
| `orders` | `{ buyerId: 1, createdAt: -1 }` | Buyer My Orders / Seller My Purchases. |
| `orders` | `{ sellerId: 1, status: 1, createdAt: -1 }` | Seller My Sales & pending shipments. |
| `orders` | `{ status: 1, escrowStatus: 1, createdAt: -1 }` | Admin orders, escrow & monthly trend aggregations. |
| `payments` | `{ buyerId: 1, createdAt: -1 }`, `{ status: 1, createdAt: -1 }` | Transaction history & revenue aggregations. |
| `reviews` | `{ sellerId: 1, createdAt: -1 }` | Seller profile reviews & trust score recalculation. |
| `notifications` | `{ recipientId: 1, isRead: 1, createdAt: -1 }` | Notification feed & unread badge count. |
| `sellerApplications` | `{ status: 1, createdAt: -1 }` | Admin pending seller queue & approval trends. |

---

## 5. Sample Documents (Realistic BDT Examples)

### `listings` (Approved, Active, Pre-Owned)
```json
{
  "_id": "ObjectId('67a1f001...')",
  "title": "iPhone 13 128GB - Midnight (Slightly Used)",
  "description": "Purchased 10 months ago, battery health 91%, original box included.",
  "images": ["https://res.cloudinary.com/demo/image/upload/iphone13-1.webp"],
  "price": 28500,
  "currency": "BDT",
  "categoryId": "ObjectId('67a1c010...')",
  "condition": "used",
  "location": { "city": "Dhaka", "area": "Dhanmondi" },
  "sellerId": "ObjectId('67a1u002...')",
  "approvalStatus": "approved",
  "status": "active",
  "quantity": 1,
  "isFeatured": true,
  "isPromoted": false,
  "views": 142,
  "isDeleted": false,
  "createdAt": "2026-12-18T08:00:00Z",
  "updatedAt": "2026-12-18T09:15:00Z"
}
```

### `orders` (One Party Confirmed → `delivered`, Escrow Still Held)
```json
{
  "_id": "ObjectId('67a2o101...')",
  "orderNumber": "BCH-2026-000142",
  "paymentId": "ObjectId('67a2p101...')",
  "buyerId": "ObjectId('67a1u009...')",
  "sellerId": "ObjectId('67a1u002...')",
  "listingId": "ObjectId('67a1f001...')",
  "itemSnapshot": {
    "title": "iPhone 13 128GB - Midnight (Slightly Used)",
    "image": "https://res.cloudinary.com/demo/image/upload/iphone13-1.webp",
    "condition": "used",
    "unitPrice": 28500,
    "quantity": 1,
    "categoryName": "Electronics"
  },
  "amount": 28500,
  "commissionRate": 0,
  "commissionAmount": 0,
  "sellerPayoutAmount": 28500,
  "currency": "BDT",
  "status": "delivered",
  "paymentStatus": "paid",
  "escrowStatus": "held",
  "sellerConfirmedDelivery": true,
  "sellerDeliveredAt": "2026-12-20T06:30:00Z",
  "buyerConfirmedDelivery": false,
  "shippingAddress": {
    "recipientName": "Tariqul Islam",
    "phone": "01700000000",
    "address": "House 12, Road 5, Mirpur DOHS",
    "city": "Dhaka"
  },
  "courierName": "Pathao Courier",
  "trackingNumber": "PTH-998811",
  "refundRequest": { "status": "none" },
  "createdAt": "2026-12-19T11:22:00Z",
  "updatedAt": "2026-12-20T06:30:00Z"
}
```

### `notifications`
```json
{
  "_id": "ObjectId('67a3n050...')",
  "recipientId": "ObjectId('67a1u009...')",
  "type": "delivery_confirmed",
  "title": "Seller Marked Order Delivered",
  "message": "Order BCH-2026-000142 was marked Shipped and Delivered. Please confirm receipt to complete the order.",
  "entityType": "order",
  "entityId": "ObjectId('67a2o101...')",
  "isRead": false,
  "createdAt": "2026-12-20T06:30:05Z"
}
```

---

## 6. Key Design Decisions & Data Integrity Safeguards

| Focus Area | Risk | How This Schema Prevents It |
| :--- | :--- | :--- |
| **Duplicate Payments** | Buyer refreshes callback or SSLCommerz sends duplicate IPN. | Unique `payments.transactionId` + unique `orders.paymentId` + check status before finalizing inside a MongoDB transaction. |
| **Duplicate Reviews** | Double-click or API replay creates multiple reviews for one order. | Unique `reviews.orderId` index + backend check requiring `order.status === "completed"` and `reviewerId === order.buyerId`. |
| **Concurrent Single-Item Purchase** | Two buyers click "Buy Now" simultaneously on a qty-1 pre-owned item. | Atomic conditional update acquires `reservedBy`/`reservedUntil` (15 min) only if unlocked or expired and `quantity > 0`. |
| **Payment & Order Status Consistency** | Payment shows `paid` with no order, or refund fails leaving order marked `refunded`. | Both updates run inside a MongoDB transaction during callback verification; refunds transition to `refunded` **only after** SSLCommerz Refund API confirms success. |
| **Seller Approval Desync** | Pending/rejected seller tries to submit listings or spoof `sellerStatus`. | RBAC checks live `users.role`, `sellerStatus`, `isBanned`, and `isSuspended`; partial unique index prevents duplicate pending `sellerApplications`. |
| **Listing Ownership Spoofing** | Seller A tries to edit/delete Seller B's listing. | `sellerId` is set strictly from verified JWT identity on create and is immutable on update; mutations filter by `{ _id, sellerId }`. |
| **Order History Corruption** | Seller edits price/title or deletes a listing after someone buys it. | `orders.itemSnapshot` freezes title, image, price, condition, and category at purchase time; listings use **soft delete** (`isDeleted: true`). |
| **Listing Availability Clarity** | Mixing admin approval with seller active/sold flags causes wrong visibility. | Strictly split into **`approvalStatus`** (admin) and **`status`** (seller). |
| **NID Document Privacy** | Storing public Cloudinary URL exposes government IDs. | `nidOrDocument` stores private `storageKey` + metadata only, served through Admin/owner-authenticated access. |

---

## 7. Deletion & Historical Record Handling

- **Listings:** **Never hard-delete** if any `orders` or `payments` document references the listing—set `isDeleted = true` and `deletedAt = now`. (Listings with zero orders/intents may be soft-deleted identically for audit consistency.)
- **Categories:** Hard-delete **blocked** (`409 Conflict`) if any listing (active, sold, or soft-deleted) references `categoryId`. Admin should set `isActive = false` to retire a category cleanly.
- **Users / Sellers:** **Never hard-delete** accounts with historical orders, payments, or reviews—use `isBanned = true` or `isSuspended = true` so financial ledgers, order references, and reviews remain intact.
- **Orders & Payments:** Strictly **immutable audit records** (never deleted). Corrections occur solely through status transitions (`refunded` / `adminOverride`).
- **Reviews:** Admin deletion removes abusive reviews and atomically recalculates `users.ratingAverage` and `users.ratingCount` for the affected seller.

---

## Next Step

Please review and approve this **MongoDB Database Design & Schema Specification**. Once approved, we can move to the **REST API Contract Design** (all endpoints, request/response shapes, status codes, and role protections) before writing any code!
