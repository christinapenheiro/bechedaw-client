# Bechedaw.com — Client

**Project:** Bechedaw.com — Community Buy & Sell Marketplace for Pre-Owned Goods

## Purpose

Bechedaw.com is a community marketplace where people in Bangladesh can buy and sell pre-owned products safely. The platform supports three roles — **Buyer**, **Seller**, and **Admin** — with verified seller onboarding, moderated listings, secure BDT payments through SSLCommerz, escrow-based order fulfillment, reviews, notifications, analytics dashboards, and an AI shopping assistant.

This repository contains the **Next.js frontend** for Bechedaw.com.

## Live URLs

- **Live Web App:** https://bechedaw-client-lime.vercel.app
- **Live API:** https://bechedaw-server-omega-ten.vercel.app
- **API Health Check:** https://bechedaw-server-omega-ten.vercel.app/health
- **Client Repository:** https://github.com/christinapenheiro/bechedaw-client
- **Server Repository:** https://github.com/christinapenheiro/bechedaw-server

## Test Credentials

All three test accounts use the password **`Bechedaw123`** and are active on the deployed application.

| Role | Email | Password | Notes |
| :--- | :--- | :--- | :--- |
| **Buyer (User)** | `buyer.test@bechedaw.com` | `Bechedaw123` | Can browse, use wishlist, checkout, place orders, request refunds, and leave reviews. |
| **Seller** | `seller.test@bechedaw.com` | `Bechedaw123` | Approved seller account; can manage listings and sales/delivery. |
| **Admin** | `admin.test@bechedaw.com` | `Bechedaw123` | Full admin access: moderation, users/sellers, orders, transactions, reviews, and analytics. |

> These accounts are for assignment/demo evaluation only.

## Key Features

- **Authentication & RBAC:** Better Auth email/password authentication with JWT sessions, role-based routing, and protected dashboards for Buyer, Seller, and Admin.
- **Seller Onboarding & Verification:** Seller applications with business details and private NID document upload; admin approval/rejection workflow.
- **Listing Management & Moderation:** Approved sellers can create, edit, pause, relist, mark sold, and soft-delete listings. Admin moderation controls approval, rejection, featuring, and removal.
- **Public Storefront & Discovery:** Dynamic home page with hero, featured listings, categories, testimonials, and marketplace highlights. Browse page supports backend-driven keyword search, category/price/condition/city filters, sorting, and pagination.
- **Listing Details, Views & Wishlist:** Image gallery, seller trust score, condition/location/price details, view counter, and persistent wishlist for buyers and sellers.
- **Checkout & SSLCommerz Payments:** Server-priced BDT checkout, 15-minute listing reservation lock, SSLCommerz hosted payment redirect, and verified success/fail/cancel result pages.
- **Orders, Escrow & Refunds:** Buyer and seller order views, shipping/tracking updates, dual delivery confirmation, escrow status display, refund request flow, and admin override/refund decisions.
- **Reviews & Trust Scores:** Buyers can review completed orders once; ratings update seller trust scores; admin can moderate reviews.
- **Persistent In-App Notifications:** Navbar notification bell with unread counts, mark-as-read actions, deep links, and persisted notifications for order, moderation, refund, and account events.
- **Buyer, Seller & Admin Dashboards:** Role-specific KPIs, recent activity, order/sales management, and Recharts visualizations powered by backend MongoDB aggregation APIs.
- **Bechedaw Assistant (AI):** Floating AI shopping assistant with grounded recommendations from real approved/active listings, session history, error handling, and rate limiting.
- **Responsive, Accessible UI:** Mobile-first layouts (375px–1440px), loading skeletons, empty states, error recovery, confirmation panels, and reduced-motion support.

## Tech Stack & npm Packages Used

**Framework:** Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4

### Runtime Dependencies

| Package | Version | Purpose |
| :--- | :--- | :--- |
| `@hookform/resolvers` | `^7.0.24` | Zod validation resolver for React Hook Form forms |
| `better-auth` | `^1.7.31` | Authentication client and session management |
| `clsx` | `^2.1.1` | Conditional class name utility |
| `framer-motion` | `^15.0.3` | UI animations, hero transitions, and scroll reveals |
| `lucide-react` | `^1.94.0` | Icon library |
| `next` | `16.5.3` | Next.js App Router framework |
| `react` | `19.3.1` | React UI library |
| `react-dom` | `19.3.1` | React DOM renderer |
| `react-hook-form` | `^7.94.0` | Form state and validation handling |
| `recharts` | `^3.11.3` | Dashboard charts and analytics visualizations |
| `sonner` | `^2.0.8` | Toast notifications |
| `tailwind-merge` | `^3.7.3` | Tailwind class merging utility |
| `zod` | `^4.6.7` | Client-side schema validation |

### Development Dependencies

| Package | Version | Purpose |
| :--- | :--- | :--- |
| `@tailwindcss/turbopack` | `4.3.3` | Tailwind CSS integration for Turbopack |
| `@types/node` | `^20` | Node.js TypeScript types |
| `@types/react` | `^19` | React TypeScript types |
| `@types/react-dom` | `^19` | React DOM TypeScript types |
| `babel-plugin-react-compiler` | `1.0.0` | React Compiler Babel plugin |
| `eslint` | `^10` | JavaScript/TypeScript linting |
| `eslint-config-next` | `16.5.3` | Next.js ESLint configuration |
| `tailwindcss` | `4.3.3` | Tailwind CSS framework |
| `typescript` | `^5` | TypeScript compiler |

## Environment Variables

Create `.env` from `.env.example`:

```env
NEXT_PUBLIC_API_URL=http://localhost:5000
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

For the deployed frontend, these point to the production API and app URLs. Only public, non-secret values use the `NEXT_PUBLIC_` prefix.

## Scripts

```bash
npm install
npm run dev      # Start development server (http://localhost:3000)
npm run lint     # Run ESLint
npm run build    # Production build
npm run start    # Start production server
```
