# Next.js PrestaShop Storefront

A server-rendered storefront built on **Next.js 15** that talks directly to the PrestaShop Webservice API. The app implements an MVC-style layering with light dependency injection to keep models, controllers, and views decoupled while still exposing a clean API for pages, server actions, and React components.

---

## Table of Contents
- [Feature Overview](#feature-overview)
- [Architecture](#architecture)
  - [Layer Directory Map](#layer-directory-map)
  - [Dependency Injection](#dependency-injection)
- [PrestaShop Integration](#prestashop-integration)
- [Environment Setup](#environment-setup)
- [Local Development](#local-development)
- [Testing](#testing)
- [Primary Scripts](#primary-scripts)
- [Operational Notes](#operational-notes)
- [Troubleshooting](#troubleshooting)
- [Extending the Storefront](#extending-the-storefront)

---

## Feature Overview
- Category browsing and product listing pages backed by live PrestaShop data.
- Product detail views with image gallery, variant selection, and add-to-cart.
- Cookie-backed shopping cart that mirrors the PrestaShop cart (create, add, quantity update, remove).
- Checkout workflow that creates delivery/invoice addresses and posts an order to PrestaShop.
- Tailwind CSS v4 styling with reusable UI components and responsive layouts.
- Server actions for all cart and checkout mutations.
- Test harness using Node's native test runner with TypeScript support.

---

## Architecture
The project is structured around a lightweight MVC-inspired pattern, augmented with explicit interfaces and dependency injection for future growth.

### Layer Directory Map
- `src/domain/` – Shared TypeScript interfaces that describe repositories/services (e.g. `cart-repository.ts`, `checkout-service.ts`).
- `src/models/` – Concrete data and integration logic that talks to PrestaShop (e.g. `models/cart/cart-model.ts` for raw API handling).
- `src/controllers/` – Orchestrators that encapsulate use-cases and coordinate between repositories and session abstractions (e.g. `CartController`).
- `src/services/` – Cross-cutting implementations such as cookie-backed cart sessions.
- `src/container/` – Factory helpers that build default controller/service instances (acts as a very small DI container with the ability to override for tests).
- `src/views/` – Client components that render the UI (e.g. `views/cart/cart-view.tsx`).
- `src/actions/` – Server actions that the UI invokes (add to cart, checkout, etc.).
- `src/app/` – App Router routes, layouts, and Next.js API endpoints.
- `src/lib/` – Shared utilities, configuration, formatting helpers, and thin facades that expose controller behaviour for legacy imports (`lib/prestashop/*` simply delegates to the controllers).
- `tests/` – Node test runner specs plus stubs used during testing (`tests/stubs/next-headers.ts` provides a minimal `next/headers` replacement).
- `tools/` – Infrastructure utilities such as the custom TypeScript loader used for tests (`tools/ts-test-loader.mjs`).

### Dependency Injection
- Controllers never import models directly. Instead they depend on interfaces defined in `src/domain`.
- Default PrestaShop-backed implementations live in `src/models/*/prestashop-*.ts`.
- Each controller/service is produced via `src/container/*.ts`. Call `setXController` (or `setCheckoutService`) in tests to override the default implementation with doubles.
- Import `@/lib/prestashop/...` for backwards compatibility; these modules now delegate to the container-managed controllers/services.

---

## PrestaShop Integration
- Uses the Webservice API with JSON output (`output_format=JSON`).
- Requires a Webservice key with permissions to read products, categories, images, and to create/update carts, addresses, and orders.
- Cart operations call `/api/carts` with XML payloads to ensure compatibility with PrestaShop's schema.
- Checkout turns form submissions into PrestaShop addresses and orders, reusing the existing cart.
- All configuration (API base URL, default IDs, payment module, etc.) is provided via environment variables.

---

## Environment Setup
1. **Install dependencies**
   ```bash
   npm install
   ```

2. **Create a local environment file**
   ```bash
   cp .env.example .env.local
   ```

3. **Populate `.env.local`** (values depend on your store):
   - `PRESTASHOP_API_URL` – Base URL, including protocol (e.g. `https://store.example.com`).
   - `PRESTASHOP_API_KEY` – Webservice key with CRUD permissions on required resources.
   - `PRESTASHOP_DEFAULT_LANGUAGE_ID`, `PRESTASHOP_DEFAULT_CURRENCY_ID`, `PRESTASHOP_DEFAULT_COUNTRY_ID`, `PRESTASHOP_DEFAULT_CARRIER_ID`, `PRESTASHOP_DEFAULT_CUSTOMER_ID`, `PRESTASHOP_DEFAULT_SHOP_ID`, `PRESTASHOP_DEFAULT_SHOP_GROUP_ID`, `PRESTASHOP_DEFAULT_GUEST_ID` - Defaults used when creating carts and orders.
   - `PRESTASHOP_DEFAULT_PAYMENT_MODULE` - Module identifier, e.g. `bankwire`.
   - `PRESTASHOP_DEFAULT_ORDER_STATE_ID` - ID of the order state to assign when validating orders (defaults to `1`).
   - `NEXT_PUBLIC_CURRENCY_CODE` - ISO currency code for formatting (e.g. `EUR`).
   - `NEXT_PUBLIC_LOCALE` – Locale string (e.g. `en-US`).

> **Tip:** Validate each ID in the PrestaShop back office before running the app; missing IDs typically lead to 400/404 responses from the API.

---

## Local Development
Start the Next.js development server:
```bash
npm run dev
```
The storefront runs at [http://localhost:3000](http://localhost:3000) with live data from PrestaShop.

---

## Testing
The project uses Node's built-in test runner with a custom loader so TypeScript specs can run without a compile step.

```bash
npm test
```

Behind the scenes:
- `tools/ts-test-loader.mjs` transpiles `.ts`/`.tsx` on the fly and resolves the `@/*` alias.
- The loader stubs `next/headers` with `tests/stubs/next-headers.ts` so tests can run outside Next's runtime.
- Tests live under `tests/` and can override controllers/services via the container helpers.

Add additional specs in `tests/` and they will run automatically when targeted by `npm test`.

---

## Primary Scripts
- `npm run dev` – Next.js dev server.
- `npm run build` – Production build.
- `npm run start` – Serve the production build.
- `npm run lint` – ESLint using Next's recommended config.
- `npm test` – Node test runner with the custom TypeScript loader.

---

## Operational Notes
- **Cart lifecycle**: Adding the first item creates a cart in PrestaShop and stores the cart ID in a cookie (`ps_cart_id`). Server actions keep the cookie and remote cart in sync.
- **Optimistic UI**: Cart updates optimistically update state via `useCart` and rollback on errors.
- **Checkout**: Requires valid customer and carrier IDs. New addresses are always created; PrestaShop does not reuse existing ones by default in this flow.
- **Logging**: The PrestaShop client (`src/lib/prestashop/client.ts`) logs request URLs and payload parsing errors. Remove or adjust `console.log` statements for production hardening.
- **Type checking**: `npx tsc --noEmit` can surface Next-generated typing issues (`.next/types`). These are informational and do not block builds.

---

## Troubleshooting
- **401/403 from PrestaShop** – Verify the API key, IP restrictions, and permissions granted to the Webservice key.
- **404 after cart updates** – Ensure the default customer/shop IDs exist; stale cart IDs are automatically cleared, but the defaults must be valid.
- **Checkout failures** – Confirm address and carrier IDs. PrestaShop will reject orders if required fields are missing or incompatible.
- **TypeScript test errors** – Ensure new tests import from `@/*`, and `npm test` is executed (the loader handles alias resolution).
- **Windows path issues** – Always run scripts from the project root; the custom loader resolves paths using the project directory.

---

## Extending the Storefront
1. **Add a new service or repository**
   - Define an interface under `src/domain`.
   - Create a PrestaShop-backed implementation in `src/models`.
   - Expose a controller in `src/controllers`.
   - Register a factory/helper in `src/container`.

2. **Override dependencies in tests**
   ```ts
   import { setCartController, createCartController } from "@/container/cart";

   setCartController(createCartController(customRepository, customSession));
   // run assertions
   setCartController(null); // reset
   ```

3. **Expose the functionality**
   - Server actions should call into controllers or services, not models directly.
   - Client components should use actions/hooks to keep data fetching and mutations consistent.

4. **Document the change**
   - Update this README if you add new environment variables, scripts, or architectural decisions.

---

This document is intended to capture every important detail about the application. Keep it up to date as new features or architectural changes are introduced. If you notice missing information, please add it in the relevant section. Happy building!
