# kitob.

A responsive book discovery and sale experience built with React, TypeScript, and Vite. Its catalog is fetched live from Open Library and Google Books. If both services are unavailable, it shows a small, clearly labelled demo catalogue.

## Run locally

```sh
npm install
npm run dev
```

Create a `.env` file from `.env.example` to configure the catalog endpoints. The public Open Library and Google Books endpoints are used by default. `VITE_BOOK_API_KEY` is optional.

```sh
npm run build
npm test
```

## Features

- Uzbek, English, and Russian interface; light and dark themes persist between visits.
- Debounced catalog search and browser Web Speech API voice search.
- Book details, sale prices, favorites, cart, local demo checkout, and reader reviews.
- Open Library / Google Books normalization, five-minute response caching, request time limits, retry handling, and request cancellation.
- Local demonstration accounts with salted PBKDF2-SHA-256 password digests. Account, cart, favorites, orders, and reviews are stored in this browser only. This is not a production identity or payment backend; connect the account and checkout flows to a trusted server before accepting real customer credentials or payments.

## Data and pricing

Book titles and catalog metadata come from the external book APIs. Cover images resolve from the catalog when available, with a generated cover fallback for missing/unavailable artwork. Prices and stock are generated deterministically for records without a reliable retail price; Google Books retail prices are converted to Uzbekistani soʻm using a fixed display conversion and are not live exchange-rate quotes.
