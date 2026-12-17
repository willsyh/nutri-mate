# NutriMate

Your personal nutrition assistant: scan or search a food product, see its nutrition (from [Open Food Facts](https://world.openfoodfacts.org)), get a plain-language analysis for your goal, log it to today's meals, and track calories, macros and weight against personalized targets.

## Run

```bash
npm install
npm run dev        # http://localhost:3000
npm run build      # production build (also type-checks)
npm run lint
```

No API keys are needed. Open Food Facts is a public API.

## Stack

Next.js 16 (App Router, Cache Components), TypeScript, Tailwind CSS v4, shadcn/ui (Base UI), Lucide icons, ZXing for barcode scanning.

## How it's organized

```
src/
  app/                  pages (thin server entries + colocated *Client.tsx)
    api/products/       proxy routes to Open Food Facts (normalize, validate, cache)
    api/assistant/      assistant endpoint (mock provider for now)
  services/
    openFoodFacts.ts    server-only: OFF requests, normalizeProduct(), caching, dev fallback
    productApi.ts       client: calls /api/products, localStorage cache, request de-dupe
    assistant/          AssistantProvider interface + mock implementation
  lib/
    nutrition.ts        BMI, BMR (Mifflin-St Jeor / Katch-McArdle), TDEE, targets, portion scaling
    analysis.ts         product analysis (UK FSA traffic-light thresholds) + goal-aware notes
    recommendations.ts  home screen suggestion
    store.ts            app state (useSyncExternalStore) persisted via storage.ts
    storage.ts          StorageAdapter; swap localStorage for a database here
  components/           UI components (CalorieProgress, ProductNutrition, BarcodeScanner, AIChat, …)
  hooks/                useProduct, useProductSearch (debounced), useTodayNutrition
  types/ utils/ data/
```

### Open Food Facts

- Product: `GET https://world.openfoodfacts.org/api/v2/product/{barcode}.json?fields=…`
- Search: `GET https://search.openfoodfacts.org/search?q=…` (Search-a-licious; the legacy `cgi/search.pl` now requires login)
- Calls run server-side with a custom User-Agent, as OFF asks. Results are cached in memory on the server and in localStorage in the browser. Search is debounced (450 ms) and stale requests are aborted.
- Every field is optional; missing values display as "N/A", never `undefined`/`NaN`.
- **Mock data** (`src/data/mockProducts.ts`) is only used when `NODE_ENV=development` *and* OFF can't be reached, and the UI labels it as sample data.

### Adding a real AI model

Implement `AssistantProvider` (see `src/services/assistant/types.ts`) in a new file, read its key from `process.env` on the server, and return it from `getAssistantProvider()` when `ASSISTANT_PROVIDER` matches. The UI doesn't change.

## Data & privacy

Profile, meals, goals, weigh-ins and recent items live in the browser's localStorage (`nutrimate:v1:*`). Users can delete everything from Profile.

NutriMate provides general nutrition information for educational purposes and should not replace advice from a qualified healthcare or nutrition professional.
