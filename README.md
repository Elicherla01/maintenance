# Gated Community Maintenance Corpus Calculator

A Vercel-ready Next.js application that calculates the personal investment corpus required to pay your gated community's monthly maintenance forever using yearly investment returns.

## Formula

- **Monthly Maintenance** = `(Built-up Area in sq.ft. × Maintenance Rate per sq.ft.) + Fixed Extras (+ 18% GST if enabled and > ₹7,500/mo)`
- **Annual Maintenance** = `Monthly Maintenance × 12`
- **Required Personal Corpus (Perpetual)** = `Annual Maintenance ÷ Yearly Return Rate`

### Example
- Area: `1,500 sq.ft.`
- Maintenance Rate: `₹5 / sq.ft. / month`
- Monthly Maintenance: `₹7,500` (`₹90,000 / year`)
- Yearly Return: `8%`
- **Required Corpus**: `₹90,000 ÷ 0.08 = ₹11,25,000` (`₹11.25 Lakhs`)

## Features

- Instant calculation with synchronized numeric inputs & sliders
- Quick community presets (2 BHK, 3 BHK, Luxury High-Rise, Gated Villa)
- **Hidden Cost per sq.ft.** indicator (effective extra capital locked per sq.ft.)
- Real-world adjustments: 18% Indian RWA GST toggle (> ₹7,500/month), post-tax return adjustment, annual maintenance escalation (inflation), and customizable horizon
- Interactive SVG Corpus Longevity Chart comparing base corpus vs. inflation-adjusted corpus
- Investment strategy comparison table (FD, Debt, Balanced SWP, Hybrid, Equity)
- Shareable URL parameters & one-click summary copy

## Local Development

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Deploy to Vercel

Option 1 — Vercel CLI:
```bash
npx vercel
```

Option 2 — GitHub + Vercel Dashboard:
Push this repository to GitHub and import it at [vercel.com/new](https://vercel.com/new). Vercel automatically detects Next.js with zero configuration.
