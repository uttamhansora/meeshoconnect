# MeeshoConnect

Month-wise Meesho profit and loss dashboard. Upload order CSVs and payment Excel files, match every sub-order, and see which products are in profit or loss.

## What you can do

- Upload multiple Meesho order CSV files
- Upload multiple Payments to Date Excel files
- See month-wise settlement, ads, cost and net profit
- Check order-wise profit and loss
- See product-wise profit vs loss
- Enter SKU cost and packaging once, then reuse every month
- Track returns, RTO, unpaid delivered orders, ads, and state-wise results
- Export order and product reports
- Upload Meesho label PDFs and add a thank-you box with the customer name, plus a review description box, at the bottom of every page

## Profit formula

Meesho **Final Settlement Amount** already includes commission, shipping, return charges, TCS and TDS. The dashboard does not subtract those again.

```
Order profit = Settlement − SKU cost − packaging
Net profit   = Order profit + ads + referral + compensation/recovery
```

Returned and RTO stock is treated as coming back by default. You can change the stock-loss percent on the SKU costs page.

## Local setup

1. Install dependencies

```bash
npm install
```

2. Create `.env.local`

```bash
MONGODB_URI=mongodb+srv://USER:PASSWORD@cluster.mongodb.net/meeshoconnect
AUTH_USERNAME=admin
AUTH_PASSWORD=change-this-password
AUTH_SECRET=replace-with-a-long-random-secret
```

3. In MongoDB Atlas, open **Network Access** and allow your IP. For Vercel, allow `0.0.0.0/0`.

4. Run the app

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Deploy on Vercel

1. Push this repo to GitHub.
2. Import the project in Vercel.
3. Add environment variables `MONGODB_URI`, `AUTH_USERNAME`, `AUTH_PASSWORD`, and `AUTH_SECRET`. Use the real Atlas connection string for `MONGODB_URI`. The sample host `cluster0.example.mongodb.net` will fail with `querySrv ENOTFOUND`.
4. Deploy.

The backend is Next.js Route Handlers on Node.js, with MongoDB as the database. No separate server is required.

## Files to upload

- Orders: `Orders_YYYY-MM-DD_YYYY-MM-DD_....csv`
- Payments: `*_PAYMENT_FILE_*.xlsx` from Supplier Panel → Payments → Download → Payments to Date
