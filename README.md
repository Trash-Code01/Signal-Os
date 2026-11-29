# Devacia Lead Intelligence

An autonomous B2B lead discovery, website audit, contact enrichment, and AI SDR outreach platform built in React + TypeScript with Tailwind CSS and Vite.

## Features

- **Pipeline Analytics Dashboard**: KPI metrics (Qualified Leads, A/A+ Prospects, Active Campaigns, Average Lead Score), 7-day opportunity yield chart, and high-priority SDR targets.
- **Leads CRM Pipeline**: Multi-dimensional filtering by website presence, discovery channel, commercial score (90+, 80+, 70+), grade (A+, A, B), stage status, country, and contact availability.
- **Contact Toggle Modes**: Switch between Crawled Website Contacts and Verified Decision Maker profiles with one-click clipboard copying.
- **Lead Dossier & Technical Audit**: Lighthouse audit metrics (Mobile, Desktop, UX, Conversion scores), identified digital gaps, Groq AI SDR diagnosis, and automated tailored outreach angle.
- **AI Cold Email Generator**: Instant generation of hyper-personalized cold outreach emails based on audited website gaps, with copy-to-clipboard functionality and re-generation.
- **Campaign Creation Wizard**: 4-step wizard for Geography (Country, State, Cities), Industry/Sub-niche selection, Target yield thresholds, and Discovery channels selection.
- **Live Job Monitor**: Real-time 4-stage pipeline execution tracker (Business Discovery & Deduplication, Website Crawl & UX Audit, Contact Enrichment, AI SDR Scoring) with animated yield indicators and campaign continuation.
- **Data Exports Hub**: Native client-side exports to Excel Workbook (`.xlsx`), CSV (`.csv` with UTF-8 BOM), and JSON (`.json`) for both individual filtered leads and combined campaign bundles.
- **Trash Bin**: Soft-delete isolation with bulk restore and permanent deletion controls.
- **Role-Based Access**: Multi-role simulation (Admin, Member, Viewer) with permission controls, user invitation management, default contact lookup toggles, and live provider health monitoring.

## Getting Started

```bash
npm install
npm run dev
```

The application runs on `http://localhost:3000`.
