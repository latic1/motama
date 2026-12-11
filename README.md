# Mottama

Online shop for Mottama: clothing made from cloth handwoven by women in northern Ghana.

Built with Next.js 16 (App Router, Turbopack) and Tailwind CSS v4.

## Run it locally

```bash
npm install
npm run dev
```

Then open <http://localhost:3000>.

Other scripts:

- `npm run build`: production build
- `npm start`: serve the production build
- `npm run lint`: check the code with ESLint

## Where things live

- `app/`: pages, one folder per route (`app/products/[slug]` is the product page)
- `app/components/`: shared UI: header, footer, cart drawer, product grid, account and checkout
- `app/data/`: shop content: products, size chart, info-page copy, brand story, contact details
- `public/images/`: photos (product, story placeholders, payment icons)

## Before going live

- Cart, favourites and accounts are kept only in the shopper's browser (`localStorage`);
  there is no server, payment or real sign-in yet.
- Remove the demo items: see `public/images/demo-kilentar/README.txt`.
- Fill in `app/data/contact.ts` (email, social links) and the TODOs in `app/data/story.ts`.
- Replace the sample policies in `app/data/info-pages.ts`.
- Set the real domain in `metadataBase` in `app/layout.tsx`.
