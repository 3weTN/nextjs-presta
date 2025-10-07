# Next.js PrestaShop Storefront

A fully server-rendered Next.js 15 storefront that talks directly to the PrestaShop Webservice API. The site exposes category navigation, product browsing, cart management, and a basic checkout flow that creates orders inside your PrestaShop instance.

## Features
- Server components fetch live catalog data (categories, products, product details)
- Cookie-backed cart that syncs quantities and removals with PrestaShop
- Server actions for add/update/remove cart items and checkout
- Configurable checkout form that generates PrestaShop orders
- Tailwind v4 styling with responsive layout and reusable components

## Prerequisites
- Node.js 20+
- A PrestaShop instance with the Webservice API enabled
  - Enable JSON output (`output_format=JSON`)
  - Generate a Webservice key with access to `categories`, `products`, `images`, `carts`, `addresses`, and `orders`
  - Make sure the API user has permissions to POST/PUT carts, addresses, and orders

## Getting Started
1. **Install dependencies**
   ```bash
   npm install
   ```

2. **Configure environment variables**
   ```bash
   cp .env.example .env.local
   ```
   Fill in the `.env.local` file with values from your PrestaShop installation:
   - `PRESTASHOP_API_URL`: Base URL (e.g. `https://example.com`)
   - `PRESTASHOP_API_KEY`: Webservice key
   - `PRESTASHOP_DEFAULT_*`: IDs used to create carts/orders (language, currency, country, customer, carrier, shop)
   - `PRESTASHOP_DEFAULT_PAYMENT_MODULE`: Module name configured in PrestaShop (e.g. `ps_checkpayment`, `bankwire`)
   - `NEXT_PUBLIC_CURRENCY_CODE`: ISO currency used for formatting (e.g. `EUR`)
   - `NEXT_PUBLIC_LOCALE`: Locale identifier used for consistent currency formatting (e.g. `en-US`)

3. **Run the development server**
   ```bash
   npm run dev
   ```
   Visit [http://localhost:3000](http://localhost:3000) and start browsing the live data from your PrestaShop store.

## Project Structure Highlights
- `src/lib/prestashop/`: HTTP client, mappers, and helpers for PrestaShop entities
- `src/actions/`: Server actions for cart mutations and checkout
- `src/app/`: App Router routes for storefront pages and API endpoints
- `src/components/`: UI building blocks for catalog, cart, and checkout experiences
- `src/hooks/use-cart.ts`: Client hook that keeps the cart in sync with the server

## Cart & Checkout Behaviour
- The first add-to-cart action creates a PrestaShop cart and stores its ID in a signed cookie (`ps_cart_id`)
- Quantity updates and removals optimistically update the UI and sync via server actions
- Checkout collects shipping/billing addresses, creates PrestaShop address records, and posts a new order tied to the cart
- On successful checkout the cart cookie is cleared and the `/cart` page revalidates

## Troubleshooting
- If you see authentication errors, double-check `PRESTASHOP_API_KEY` and that the key has proper permissions
- PrestaShop writes require valid IDs (customer, carrier, shop). Make sure the defaults map to entities in your store
- For debugging API responses, temporarily enable logging in `src/lib/prestashop/client.ts`

## Scripts
- `npm run dev` – start Next.js in development mode
- `npm run build` – build production output
- `npm run start` – run the production build
- `npm run lint` – lint the project with ESLint



