This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

## Product customization

The product's customization mode controls the storefront: QUICK collects personalization,
FULL also requires a WhatsApp consultation contact, and NONE is ready to purchase without
customization. Product and category types remain separate classifications. Cart and checkout
validate against current product requirements; customers may need to remove and re-add an
item if its requirements change. Existing order snapshots are not modified.

## Checkout delivery addresses

Checkout selects the default saved address, or the first available address if there is
no default. New addresses must be saved before use. Payment creation verifies that the
cart's delivery and contact details still match an address belonging to the customer;
incomplete or changed addresses must be updated or selected again before payment.

## Product reviews

Signed-in customers can rate any product once, with optional review text, then edit or
delete their review from My Reviews. No purchase is required. Administrators can hide, unhide or delete reviews;
hidden reviews remain visible to their author but are excluded from public lists and ratings.
Customer-deleted reviews can be resubmitted. Admin deletion removes the rating and text and
retains a marker that prevents that customer from reviewing the product again. Apply the
review migrations as part of the normal deployment process before enabling this feature.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
