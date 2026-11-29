# SignalOS v6 — Master Full-Stack Development Plan (Antigravity IDE + Context7 MCP + Google Stitch UI/UX)

**Prepared for:** Laraib Asjad, Founder & CEO — [Devacia (Digital Growth Partner)](https://www.google.com/search?q=https%3A%2F%2Fwww.devacia.com%2F)  
**Target Stack:** Next.js 15 (App Router) • React 19 • Tailwind CSS v4 • FastAPI • SQLAlchemy 2.0 • PostgreSQL • Celery + Redis • Playwright / Headless Chromium • Hostinger SMTP (`smtplib`) • Python `pywhatkit`  
**Build Environment:** Google Antigravity IDE + Context7 MCP + Google Stitch (UI/UX Design-to-Code) + 100% Free Discovery & Verification APIs  

## 1. Executive Migration Overview: Current SignalOS vs. New SignalOS v6

SignalOS v6 upgrades your existing lead discovery platform into a **role-separated, multi-country Revenue Operations & Automated Outreach Engine** tailored to [Devacia's services](https://www.google.com/search?q=https%3A%2F%2Fwww.devacia.com%2Fservice) and [core industries](https://www.google.com/search?q=https%3A%2F%2Fwww.devacia.com%2Findustries). Every stage—from country-specific discovery to Desktop/Mobile UI/UX screenshot auditing, 4-source contact verification, mandatory employee staging review, 10 industry campaign stacks, and 1-click Hostinger SMTP + India `pywhatkit` WhatsApp dispatch—is mapped below.

| Architectural Layer | Current State (Legacy SignalOS Base) | New Target State (SignalOS v6 Upgrade) | Exact Files Added / Modified |
| :--- | :--- | :--- | :--- |
| **1. Country & Market Engine** | Single generic discovery flow with mixed India/Global assumptions | **4 Dedicated Country Operations** (`India`, `USA`, `UK`, `Australia`) with country-priority channel routing, local phone/postcode regex validation, and automatic channel policy locks (`Email-Only` for US/UK/AUS; `Email + WhatsApp pywhatkit` for India) | `apps/api/core/discovery.py`<br>`apps/api/core/lead_quality.py` |
| **2. Multi-Channel Free Discovery** | Paid API dependencies or single-channel scraping | **100% Free Multi-Channel Discovery**: OpenStreetMap Nominatim + Overpass API + DuckDuckGo HTML Country Search + pluggable `SerpAPI` / `Serper` / `SearXNG` adapter covering LinkedIn, Instagram, IndiaMART, TradeIndia, Etsy, Yelp, BBB, Checkatrade, Yell, Hipages, TrueLocal, Justdial, Practo, and WedMeGood | `apps/api/providers/free_discovery_provider.py`<br>`apps/api/providers/multichannel_discovery.py` |
| **3. Dual Website Branch & Visual Audit** | Basic HTTP check without visual proof or conversion-flow detection | **Dual Branch Routing**:<br>• **Branch A (`no_website`)**: Verifies absence of standalone domain across marketplace/directory profiles.<br>• **Branch B (`has_website`)**: Crawls up to 15 pages, captures **Desktop (`1440×900`)** & **Mobile (`390×844`)** screenshots, queries keyless **Google PageSpeed Insights v5**, and detects missing booking/reservation/quote/RFQ systems | `apps/api/engines/website_intelligence.py`<br>`apps/api/engines/scoring.py` |
| **4. Multi-Source Contact & DNS Verifier** | Unverified scraped emails and raw phone strings | **4-Layer Contact Accuracy Engine (0–100 Score)**:<br>1. Website `mailto:` & `JSON-LD` schema<br>2. LinkedIn Owner/Founder/MD title match<br>3. Directory/Maps E.164 phone match<br>4. **Free Python `socket.getaddrinfo` DNS/MX check** + disposable domain blocker | `apps/api/core/contact_lookup.py`<br>`apps/api/engines/outreach_dispatcher.py` |
| **5. AI Offer Matcher & 4-Part Composer** | Generic outreach templates | **10 Industry Campaign Stacks** mapped to [Devacia Portfolio Proof](https://www.google.com/search?q=https%3A%2F%2Fwww.devacia.com%2Fabout) (`Obsidian`, `Almina Couture`, `Eclat`, `Fitniya`, `Yoglivya`) using free **Groq `qwen/qwen3.8-27b`** + deterministic fallback | `apps/api/providers/groq_provider.py`<br>`apps/api/engines/outreach_dispatcher.py` |
| **6. Mandatory Employee Review Staging** | Leads went straight to CRM list without structured QA gate | **Human-in-the-Loop Staging Gate (`status = staging`)**: Member 2 / Member 3 inspects screenshots, 4-source badges, and edits Email + WhatsApp copy before clicking **Verify & Approve (`status = approved`)** | `apps/web/src/app/outreach/page.tsx`<br>`apps/api/main.py` |
| **7. 1-Click Hostinger SMTP + India `pywhatkit` Dispatch** | Manual copy-paste outreach | **1-Click Stack Launch**:<br>• **All Markets**: Multi-mailbox round-robin **Hostinger SMTP (`smtp.hostinger.com:465`)** with 45–90s human jitter.<br>• **India Only**: Queues approved leads to local desktop **Python `pywhatkit`** runner (`web.whatsapp.com`) with 35–65s anti-ban intervals | `apps/api/engines/outreach_dispatcher.py`<br>`apps/api/scripts/whatsapp_pywhatkit_runner.py` |

## 2. Antigravity IDE + Context7 MCP + Search/Shadcn (`sareAN`) + Google Stitch Setup

### 2.1 Context7 MCP Configuration inside Google Antigravity

Add Context7 MCP to your Antigravity MCP settings (`.antigravity/mcp.json` or Antigravity Settings &rarr; MCP Servers) so the agent pulls exact, up-to-date documentation for Next.js 15, React 19, Tailwind v4, FastAPI, SQLAlchemy 2.0, Playwright, and `pywhatkit`:

```json
{
  "mcpServers": {
    "context7": {
      "command": "npx",
      "args": ["-y", "@upstash/context7-mcp@latest"]
    }
  }
}
```

Whenever you prompt Antigravity, append `use context7` so it resolves library documentation automatically:
* **Frontend libraries to resolve via Context7**: `next` (v15 App Router), `react` (v19), `tailwindcss` (v4), `lucide-react`, `@radix-ui/react-dialog`, `@radix-ui/react-tabs`, `shadcn/ui`.
* **Backend libraries to resolve via Context7**: `fastapi`, `sqlalchemy` (v2.0 async/sync ORM), `pydantic` (v2), `celery`, `httpx`, `beautifulsoup4`, `playwright`, `groq`.

### 2.2 Workspace Rules File (`.antigravity/rules.md` / `GEMINI.md`)

Save the following file at `.antigravity/rules.md` in your repository root so Antigravity enforces your business and technical constraints on every file edit:

```markdown
# SignalOS v6 — Antigravity Workspace Rules (Devacia)

1. **Market Channel Policy (Non-Negotiable)**:
   - International markets (`USA`, `UK`, `Australia`) MUST enforce `whatsapp_enabled = False` and `outreach_channel_policy = "email_only"`. Never generate or dispatch WhatsApp messages for US, UK, or Australia leads.
   - `India` campaigns MUST enable BOTH Hostinger SMTP Email AND Python `pywhatkit` WhatsApp (`whatsapp_enabled = True`, `outreach_channel_policy = "email_and_whatsapp"`).
2. **Mandatory Employee Staging Gate**:
   - Newly discovered and audited leads with verified contact details MUST enter `staging_status = "staging"`.
   - A lead CANNOT be dispatched by `/api/outreach/launch-stack` unless an employee has approved it (`staging_status = "approved"`).
3. **100% Free API Default + Pluggable Search (`sareAN` / SerpAPI / Serper / SearXNG)**:
   - Never require paid API keys to boot or run campaigns. Default discovery uses OpenStreetMap Nominatim + Overpass API and DuckDuckGo HTML search, with optional `.env` hooks for SerpAPI/Serper/SearXNG if configured.
4. **UI/UX Design Standard (Google Stitch + Shadcn UI)**:
   - Dark-first Linear/Attio/Vercel enterprise aesthetic (`#09090B` background, `#121215` elevated card surface, `#27272A` hairline borders, `#7C3AED` primary purple accent, `#10B981` verified emerald, `#F59E0B` staging amber, `#0EA5E9` Hostinger SMTP sky).
   - Every interactive screen must support keyboard navigation, clear status pills, skeleton loading states, and zero horizontal overflow.
```

### 2.3 Pluggable Search & UI Integration (`sareAN` — Search API / Shadcn UI)

Whether you use `sareAN` to refer to **Search/SERP APIs** (`SerpAPI`, `Serper.dev`, `SearXNG`) or **Shadcn UI** (`shadcn/ui` components paired with Google Stitch):
* **Search Provider Cascade (`apps/api/providers/multichannel_discovery.py`)**:
  1. **Primary (100% Free, Zero Key)**: OpenStreetMap Nominatim + Overpass API (geolocated businesses, phone numbers, websites) + DuckDuckGo Lite/HTML country-scoped dorks (`site:indiamart.com`, `site:etsy.com/shop`, `site:checkatrade.com`, `site:hipages.com.au`, `site:linkedin.com/in`).
  2. **Secondary (Optional Free-Tier / Self-Hosted SERP)**: `SEARXNG_INSTANCE_URL`, `SERPER_API_KEY` (2,500 free queries), or `SERPAPI_KEY` (100 free searches/month) automatically merges into the deduplication pipeline if present in `.env`.
* **UI Component Layer (`shadcn/ui` + Google Stitch)**:
  - Initialize Shadcn in `apps/web`: `npx shadcn@latest init` (Dark Zinc base, CSS variables enabled) and install `button`, `badge`, `card`, `tabs`, `dialog`, `sheet`, `table`, `textarea`, `input`, `select`, `tooltip`, `scroll-area`, and `sonner`.

## 3. Industry-Standard Professional UI/UX User Flow & Google Stitch Prompts

### 3.1 Role-Based Operational User Flow (End-to-End UX State Machine)

SignalOS v6 is structured around your **3-person Revenue Operations team** so Member 2, Member 3, and the CEO never step on each other's work:

| Step | Screen Route | Primary Role | User Action | System & API State Transition |
| :--- | :--- | :--- | :--- | :--- |
| **Step 1** | `/campaigns/new` | **Member 2 (Lead Intelligence)** or **CEO** | Selects Country (`India`, `USA`, `UK`, `Australia`), chooses Website Branch (`No Website` vs. `Has Website`), toggles priority channels, and clicks **Start Discovery Run** | `POST /api/campaigns` &rarr; spawns async Celery worker &rarr; queries OSM Overpass + Country Dorks &rarr; filters aggregator junk |
| **Step 2** | `/leads` & `/leads/[id]` | **Member 2 (Lead Intelligence)** | Inspects discovered businesses, reviews **Desktop (`1440×900`)** & **Mobile (`390×844`)** screenshots, PageSpeed scores, and detected missing booking/quote/RFQ flows | `GET /api/leads/{id}` &rarr; displays annotated visual audit + 0–100 Opportunity Score + matched Devacia Industry Stack (`01`–`10`) |
| **Step 3** | `/outreach?tab=staging` | **Member 2 / Member 3 (Staging Reviewer)** | Reviews the **4-Source Contact Accuracy Checklist** (`Website mailto:`, `LinkedIn Decision-Maker`, `Directory Phone`, `Free DNS MX Active`), edits AI-drafted Email + (India) WhatsApp copy, and clicks **Verify & Approve (`Cmd+Enter`)** | `POST /api/outreach/staging/{lead_id}/approve` &rarr; updates `staging_status` from `staging` to `approved` and assigns lead to its Industry Stack (`01`–`10`) |
| **Step 4** | `/outreach?tab=stacks` | **Member 3 (Outreach & CRM)** | Selects one of the **10 Industry Campaign Stacks**, reviews the approved lead count, and clicks **🚀 1-Click Launch Campaign** | `POST /api/outreach/launch-stack` &rarr; dispatches Hostinger SMTP emails with round-robin mailbox rotation + queues India WhatsApp jobs |
| **Step 5** | `/outreach?tab=monitor` + Local Terminal | **Member 3 (Outreach & CRM)** | Monitors live Hostinger SMTP delivery logs and runs `python3 scripts/whatsapp_pywhatkit_runner.py` on desktop for India WhatsApp Web dispatch | `GET /api/outreach/whatsapp-queue` &rarr; `pywhatkit.sendwhatmsg_instantly()` &rarr; `POST /api/outreach/whatsapp-mark-sent` |
| **Step 6** | `/pipeline` (Kanban & Replies) | **CEO (Laraib Asjad)** | Reviews positive replies, books discovery calls, shares custom 1-page visual prototypes, and closes retainers | `PATCH /api/leads/{id}/stage` &rarr; transitions lead from `replied` &rarr; `discovery_booked` &rarr; `proposal_sent` &rarr; `closed_won` |

### 3.2 Design System Tokens (For Google Stitch & Tailwind CSS v4)

Use these exact design tokens across all screens so your Stitch exports and Next.js components look like a cohesive, institutional-grade SaaS product (Linear / Attio / Clay aesthetic):

* **Color Palette (Dark Mode Enterprise)**:
  - App Canvas Background: `#09090B` (`bg-zinc-950`)
  - Primary Card / Panel Surface: `#121215` (`bg-[#121215]`)
  - Secondary / Nested Input Surface: `#18181B` (`bg-zinc-900`)
  - Hairline Border: `#27272A` (`border-zinc-800`)
  - Active Selection Border: `#8B5CF6` (`border-purple-500`)
  - Primary Brand Accent: `#7C3AED` (`bg-purple-600`, hover `#6D28D9`)
  - Verified / Approved / WhatsApp Accent: `#10B981` (`emerald-500`)
  - Staging / Human Review Gate Accent: `#F59E0B` (`amber-500`)
  - Hostinger SMTP / Website Audit Accent: `#0EA5E9` (`sky-500`)
  - Danger / Missing Flow / Bounce Accent: `#EF4444` (`rose-500`)
* **Typography**:
  - UI & Headings: `Inter` (`400`, `500`, `600`, `700`)
  - Emails, Phone Numbers, DNS MX Records, Terminal Logs & Scores: `JetBrains Mono` (`400`, `500`, `600`)
* **Layout & Spacing**:
  - Fixed Left Sidebar (`240px` wide) + Sticky Top Global Context Bar (`56px` high) + Main Content Grid (`max-w-[1600px]`, `24px` outer padding, `16px` card gaps, `12px` border radius).

### 3.3 Copy-Pasteable Google Stitch Prompts (All 6 Core Screens)

Copy and paste each prompt below directly into **Google Stitch (`stitch.withgoogle.com`)** to generate the high-fidelity UI and export clean Tailwind/React code for Antigravity:

#### Stitch Prompt 1 — Role-Based Executive Command Center (`/`)
> **Prompt for Google Stitch:**  
> Design a dark-mode B2B Revenue Operations Command Center dashboard for "SignalOS v6 by Devacia" using a Linear/Attio aesthetic (`#09090B` background, `#121215` cards, `#27272A` borders, `Inter` + `JetBrains Mono` fonts). Include a left navigation sidebar (`240px`) with links for Command Center, Country Campaign Builder, Lead Intelligence Table, Website Screenshot Inspector, Employee Review Staging (with an amber badge `28`), 10 Outreach Stacks, and Reply Pipeline. In the main view, create:  
> 1. A top **3-Role Daily Execution Bar** showing live accountability cards for **Member 2 — Lead Intelligence** (Discovered Today: 142, Audited with Screenshots: 96, Sent to Staging: 64), **Member 3 — Outreach & CRM** (Approved in Staging: 48, Hostinger SMTP Sent: 310, India WhatsApp Sent: 45, Positive Replies: 9), and **CEO — Growth & Closing** (High-Value Approvals: 7, Discovery Calls Booked: 4, Proposals Active: $14,500).  
> 2. A **4-Country Operation Split Grid** (`India`, `USA`, `UK`, `Australia`) displaying active campaigns, website branch split (`No Website` vs. `Has Website`), and enforced channel policy badge (`Email + WhatsApp pywhatkit` in emerald for India; `Hostinger Email-Only` in sky blue for USA, UK, and Australia).  
> 3. A bottom **Live Discovery & Verification Activity Stream** with monospace timestamps and status pills.

#### Stitch Prompt 2 — Country & Website Branch Campaign Builder (`/campaigns/new`)
> **Prompt for Google Stitch:**  
> Design a dark-mode multi-step Campaign Builder screen for "SignalOS v6" (`#09090B` canvas, `#121215` cards, `#7C3AED` purple accents). Organize the layout into a 12-column grid (8 columns left configuration wizard, 4 columns right sticky Live Execution Summary & Free API Cost Estimator). In the left panel include:  
> 1. **Step 1: Target Country Selector**: 4 interactive selectable cards (`🇮🇳 India — Delhi NCR, Mumbai, Bengaluru`, `🇺🇸 USA — Texas, Florida, California`, `🇬🇧 UK — London, Manchester, Birmingham`, `🇦🇺 Australia — Sydney, Melbourne, Brisbane`).  
> 2. **Step 2: Website Audit Branch Toggle**: Two prominent radio cards: **Branch A: No-Website Businesses (`no_website`)** (Finds established businesses on Etsy, IndiaMART, Practo, Justdial, or Maps with zero standalone domain) and **Branch B: Has-Website UI/UX & Conversion Audit (`has_website`)** (Crawls website, captures Desktop `1440×900` & Mobile `390×844` screenshots, runs PageSpeed v5, and detects missing booking/reservation/quote/RFQ systems).  
> 3. **Step 3: Priority Discovery Channels**: Pill toggles ordered by priority (`LinkedIn`, `Instagram`, `IndiaMART`, `TradeIndia`, `Google Maps / OSM`, `Justdial`, `Practo`, `Etsy`, `Yelp / BBB`, `Checkatrade`, `Hipages`).  
> 4. **Step 4: Target Industry Stack Selector**: Dropdown selecting 1 of the 10 Devacia Industry Stacks.  
> In the right sticky summary card, show the locked **Outreach Policy** (`India = Hostinger SMTP + Python pywhatkit WhatsApp` vs. `US/UK/AUS = Hostinger SMTP Email-Only`), estimated API cost (`$0.00 / ₹0 — 100% Free APIs`), and a primary purple button `Launch Discovery & Screenshot Audit Run`.

#### Stitch Prompt 3 — Automated Website Screenshot & UI/UX Gap Inspector (`/leads/[id]`)
> **Prompt for Google Stitch:**  
> Design a dark-mode Lead Dossier & Website UI/UX Visual Audit screen for "SignalOS v6" (`#09090B` background, `#121215` cards). Top header shows company name (`Gurugram Precision Valves Pvt Ltd`), location badge (`Gurugram, India`), matched stack badge (`Stack #01: B2B Manufacturers & Industrial RFQ`), ticket estimate (`₹1.5–₹2.8 Lakh`), and a primary emerald CTA `Send to Employee Staging Queue`. Below, create a 12-column split:  
> - **Left 7 Columns (Visual Screenshot Comparison Frame)**: Side-by-side browser device frames showing the captured **Desktop Viewport (`1440×900`)** on the left and **Mobile Viewport (`390×844`)** on the right, with numbered red annotation callout pins (`!1 Static SKU table — No B2B RFQ Cart`, `!2 No CAD/PDF Spec Sheet Download`, `!3 No Sticky Mobile Inquiry CTA`).  
> - **Right 5 Columns (Diagnostic Scorecard & Devacia Offer Match)**: Four metric gauges (`Desktop UX: 52/100`, `Mobile Speed: 44/100`, `Conversion Readiness: 28/100`, `Lead Opportunity: 91/100`), a checklist of missing conversion components (`Booking Calendar: Missing`, `Instant Quote/RFQ Flow: Missing`, `SSL/HTTPS: Active`), and a card highlighting the matched Devacia Case Study proof (`Obsidian / Almina Couture / Fitniya`).

#### Stitch Prompt 4 — Employee Review Staging & 4-Source Contact Verifier (`/outreach?tab=staging`)
> **Prompt for Google Stitch:**  
> Design a high-productivity dark-mode 3-pane Human-in-the-Loop Staging Workspace for "SignalOS v6" (`#09090B` background, `#121215` panels, `#27272A` borders). Include a top keyboard shortcut bar (`[J/K] Next/Prev Lead` • `[E] Focus Email` • `[W] Focus WhatsApp` • `[Cmd+Enter] Verify & Approve` • `[R] Reject/Re-Verify`). Below, create a 3-pane layout:  
> - **Pane 1 (Left, 3 cols — Staging Queue)**: Filterable list of leads in `staging` status with country flag, company name, industry stack badge, and `96/100` verification score pill.  
> - **Pane 2 (Center, 4 cols — 4-Source Contact Verification & Visual Evidence)**: Displays decision-maker card (`Rajesh Sharma — Managing Director`), 4 green verification badges (`✓ Website mailto: Verified`, `✓ LinkedIn MD Profile Matched`, `✓ IndiaMART Phone Cross-Checked`, `✓ Free Python DNS MX Active: mx1.hostinger.in`), thumbnail preview of Desktop/Mobile screenshot, and exact observed UI/UX gap summary.  
> - **Pane 3 (Right, 5 cols — Dual Outreach Message Editor)**: Top editor card for **Hostinger SMTP Email** (Subject input + 4-part personalized body textarea with word-count badge). Bottom editor card for **India WhatsApp (`pywhatkit`)** (editable textarea in emerald border for India leads, or a locked sky-blue banner `International Email-Only Policy Active — WhatsApp Disabled for USA/UK/AUS` for international leads). Sticky bottom action bar with `Reject / Re-Crawl` and a prominent green button `✓ Verify & Move to Launch Stack (Cmd+Enter)`.

#### Stitch Prompt 5 — 10 Industry Campaign Stacks & 1-Click Dispatch Console (`/outreach?tab=stacks`)
> **Prompt for Google Stitch:**  
> Design a dark-mode Outreach Campaign Stack & Live Dispatch Console for "SignalOS v6" (`#09090B` background, `#121215` cards). Top KPI strip shows 4 metric cards: `Total Verified Leads (240)`, `Employee Staging Queue (42)`, `Approved & Ready to Launch (118)`, and `Dispatched Today (80)`. Below, split into 12 columns:  
> - **Left 5 Columns**: Scrollable vertical list of the **10 Industry Outreach Campaign Stacks** (`01 B2B Manufacturing RFQ` through `10 Car Rental & Fleet Booking`), each showing counts for `Staging`, `Approved`, and `Sent`, plus country flags.  
> - **Right 7 Columns**: Active Stack Detail card with header action buttons `✓ Approve All Verified in Stack` and a glowing emerald primary button `🚀 1-Click Launch Campaign (18 Approved Leads)`. Below the lead list, include a dark monospace **Live Hostinger SMTP & Python `pywhatkit` Dispatch Terminal** showing real-time mailbox rotation (`[SMTP-POOL-02] outreach2@devaciagrowth.com -> Sent 250 OK`) and WhatsApp Web bridge status (`[PYWHATKIT-INDIA] +91 98112 45678 -> Delivered via web.whatsapp.com • Next jitter: 47s`).

#### Stitch Prompt 6 — Reply & Deal Closing Pipeline (`/pipeline`)
> **Prompt for Google Stitch:**  
> Design a dark-mode Kanban & Reply Triage board for the CEO of Devacia (`#09090B` background, `#121215` cards). Columns: `1. Positive Reply Received`, `2. 1-Page Prototype Sent`, `3. Discovery Call Booked`, `4. Proposal Sent`, `5. Closed Won + Retainer`. Each deal card displays company name, country flag, industry stack tag, reply channel pill (`Replied via Email` or `Replied via WhatsApp`), estimated deal value (`$3,500` or `₹1.8L`), and a 1-click button `Open Thread & Dossier`.

## 4. Database Schema Migration (Current SignalOS &rarr; SignalOS v6)

SignalOS v6 preserves all existing tables in `apps/api/core/models.py` (`Lead`, `Campaign`, `WebsiteAnalysis`, `LeadScore`, `OutreachDraft`, `ActivityLog`) and adds **4 new tables + 9 new columns** to support country website branches, 4-source contact verification, employee staging review, 10 industry stacks, Hostinger SMTP pool rotation, and the India `pywhatkit` queue.

### 4.1 SQL / Alembic Migration Script (`apps/api/migrations/v6_outreach_staging_upgrade.sql`)

```sql
-- 1. Upgrade existing `campaigns` table for 4-country & website-branch targeting
ALTER TABLE campaigns ADD COLUMN IF NOT EXISTS target_country VARCHAR(32) DEFAULT 'India';
ALTER TABLE campaigns ADD COLUMN IF NOT EXISTS website_branch VARCHAR(32) DEFAULT 'all'; -- 'no_website' | 'has_website' | 'all'
ALTER TABLE campaigns ADD COLUMN IF NOT EXISTS industry_stack_id VARCHAR(64) DEFAULT 'b2b_manufacturing';
ALTER TABLE campaigns ADD COLUMN IF NOT EXISTS outreach_channel_policy VARCHAR(32) DEFAULT 'email_and_whatsapp'; -- 'email_only' | 'email_and_whatsapp'

-- 2. Upgrade existing `leads` table for Staging Gate, 10 Stacks, and Screenshots
ALTER TABLE leads ADD COLUMN IF NOT EXISTS industry_stack_id VARCHAR(64) INDEX;
ALTER TABLE leads ADD COLUMN IF NOT EXISTS website_status VARCHAR(32) DEFAULT 'unknown'; -- 'no_website' | 'has_website'
ALTER TABLE leads ADD COLUMN IF NOT EXISTS staging_status VARCHAR(32) DEFAULT 'staging' INDEX; -- 'staging' | 'approved' | 'rejected' | 'launched'
ALTER TABLE leads ADD COLUMN IF NOT EXISTS verification_score INTEGER DEFAULT 0;
ALTER TABLE leads ADD COLUMN IF NOT EXISTS verification_badges JSONB DEFAULT '[]'::jsonb;
ALTER TABLE leads ADD COLUMN IF NOT EXISTS desktop_screenshot_url TEXT;
ALTER TABLE leads ADD COLUMN IF NOT EXISTS mobile_screenshot_url TEXT;
ALTER TABLE leads ADD COLUMN IF NOT EXISTS detected_ui_ux_gap TEXT;
ALTER TABLE leads ADD COLUMN IF NOT EXISTS recommended_offer TEXT;
ALTER TABLE leads ADD COLUMN IF NOT EXISTS estimated_ticket VARCHAR(64);
ALTER TABLE leads ADD COLUMN IF NOT EXISTS reviewed_by VARCHAR(128);
ALTER TABLE leads ADD COLUMN IF NOT EXISTS reviewed_at TIMESTAMP WITH TIME ZONE;

-- 3. Multi-Source Contact & Free DNS MX Verification Audit Table
CREATE TABLE IF NOT EXISTS contact_verification_logs (
    id SERIAL PRIMARY KEY,
    lead_id INTEGER NOT NULL REFERENCES leads(id) ON DELETE CASCADE,
    email VARCHAR(255),
    phone_e164 VARCHAR(64),
    contact_person VARCHAR(255),
    contact_role VARCHAR(128),
    linkedin_url TEXT,
    website_mailto_found BOOLEAN DEFAULT FALSE,
    json_ld_found BOOLEAN DEFAULT FALSE,
    linkedin_corroborated BOOLEAN DEFAULT FALSE,
    directory_phone_matched BOOLEAN DEFAULT FALSE,
    dns_mx_valid BOOLEAN DEFAULT FALSE,
    dns_resolved_ip VARCHAR(64),
    disposable_domain BOOLEAN DEFAULT FALSE,
    total_accuracy_score INTEGER DEFAULT 0,
    verified_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 4. Outreach Campaign Queue & Dispatch Log (Hostinger SMTP + India pywhatkit)
CREATE TABLE IF NOT EXISTS outreach_dispatch_queue (
    id SERIAL PRIMARY KEY,
    lead_id INTEGER NOT NULL REFERENCES leads(id) ON DELETE CASCADE,
    stack_id VARCHAR(64) NOT NULL,
    country VARCHAR(32) NOT NULL,
    email_to VARCHAR(255),
    email_subject TEXT NOT NULL,
    email_body TEXT NOT NULL,
    email_status VARCHAR(32) DEFAULT 'pending', -- 'pending' | 'sent' | 'failed'
    smtp_mailbox_used VARCHAR(255),
    email_sent_at TIMESTAMP WITH TIME ZONE,
    whatsapp_enabled BOOLEAN DEFAULT FALSE,
    whatsapp_phone VARCHAR(64),
    whatsapp_body TEXT,
    whatsapp_status VARCHAR(32) DEFAULT 'disabled', -- 'disabled' | 'queued_for_pywhatkit' | 'sent' | 'failed'
    whatsapp_sent_at TIMESTAMP WITH TIME ZONE,
    error_message TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
```

## 5. Complete API Architecture: Internal REST Endpoints & 100% Free External APIs

### 5.1 External Free APIs & Protocols Used by SignalOS v6

| Capability | Provider / Protocol | Endpoint / Python Module | Cost & Rate Limit | Fallback Strategy |
| :--- | :--- | :--- | :--- | :--- |
| **Geolocated Business & Website Discovery** | OpenStreetMap Nominatim + Overpass API | `https://nominatim.openstreetmap.org/search`<br>`https://overpass-api.de/api/interpreter` | **100% Free (₹0 / $0)** — 1 req/sec with custom `User-Agent` | Automatically falls back to secondary Overpass mirror (`overpass.kumi.systems`) |
| **Country-Specific Marketplace & Directory Search** | DuckDuckGo HTML Country Search + Optional `SerpAPI` / `Serper` / `SearXNG` | `https://html.duckduckgo.com/html/` (`kl=in-en`, `us-en`, `uk-en`, `au-en`) | **100% Free (₹0 / $0)** — 2.5s polite jitter between queries | Pluggable `SERPER_API_KEY` or `SEARXNG_INSTANCE_URL` if configured in `.env` |
| **Desktop & Mobile Website Screenshot Capture** | Playwright Headless Chromium + WordPress mShots | Local Playwright (`1440×900` & `390×844`) or `https://s0.wordpress.com/mshots/v1/{url}?w=1280` | **100% Free (₹0 / $0)** — Keyless & unlimited | Uses local Chromium in Docker; falls back to keyless mShots URL if headless browser is disabled |
| **Mobile UX, Core Web Vitals & Speed Audit** | Google PageSpeed Insights REST API v5 | `https://www.googleapis.com/pagespeedonline/v5/runPagespeed?url={url}&strategy=mobile` | **100% Free (₹0 / $0)** — Keyless up to 500/day; 25,000/day with free GCP key | Deterministic HTML DOM & asset weight scorer in `website_intelligence.py` |
| **Email Domain & DNS Verification** | Python Standard Library `socket` + `urllib.parse` | `socket.getaddrinfo(domain, None)` + 40+ disposable domain blocklist | **100% Free (₹0 / $0)** — Local OS resolver, unlimited | Instant syntax + TLD + role-account scoring |
| **AI Industry Classification & 4-Part Personalization** | Groq Cloud Free API (`qwen/qwen3.8-27b` / `llama-3.3-70b-versatile`) | `https://api.groq.com/openai/v1/chat/completions` | **100% Free Tier** — 30 RPM / 14,400 RPD | Deterministic 4-part template composer in `outreach_dispatcher.py` |
| **All-Markets Email Dispatch** | Hostinger SMTP (`smtplib` SSL / STARTTLS) | `smtp.hostinger.com:465` (SSL) or `587` (STARTTLS) | **₹0 Extra** (Uses your existing Hostinger Business/Shared Webmail) | Supports comma-separated multi-mailbox pool + free Brevo/Resend SMTP |
| **India-Only WhatsApp Dispatch** | Python `pywhatkit` + `pyautogui` Desktop Bridge | `pywhatkit.sendwhatmsg_instantly(phone_no, message, wait_time=15, tab_close=True)` | **100% Free (₹0 / $0)** — Uses local Chrome logged into `web.whatsapp.com` | Generates clickable `https://wa.me/{phone}?text={encoded}` links in UI if desktop runner is offline |

### 5.2 FastAPI Internal REST API Specification (`apps/api/main.py`)

#### 1. `GET /api/outreach/stacks`
* **Purpose**: Returns all 10 Industry Outreach Campaign Stacks with live lead counts (`staging`, `approved`, `launched`) filtered by `country` (`all`, `India`, `USA`, `UK`, `Australia`) and `website_status` (`all`, `no_website`, `has_website`).
* **Query Params**: `?country=India&website_status=has_website`
* **Response (`200 OK`)**:
```json
{
  "country_filter": "India",
  "website_filter": "has_website",
  "kpis": {
    "total_leads": 142,
    "staging_queue": 38,
    "approved_ready": 64,
    "launched_sent": 40
  },
  "stacks": [
    {
      "stack_id": "b2b_manufacturing",
      "stack_number": 1,
      "name": "B2B Manufacturers & Industrial RFQ",
      "devacia_offer": "B2B Interactive Product Catalogue + Structured RFQ System",
      "counts": { "staging": 12, "approved": 19, "launched": 8 }
    }
  ]
}
```

#### 2. `POST /api/outreach/stage-lead`
* **Purpose**: Runs the 4-layer contact verifier, classifies the lead into 1 of the 10 Industry Stacks, drafts the 4-part personalized Email + (if `country == "India"`) WhatsApp message, and places the lead into the Employee Review Staging queue (`staging_status = "staging"`).
* **Request Body**:
```json
{
  "lead_id": 101,
  "name": "Gurugram Precision Valves Pvt Ltd",
  "country": "India",
  "city": "Gurugram",
  "category": "industrial valve manufacturer",
  "website_url": "https://gurugramvalves-ind.in",
  "website_status": "has_website",
  "email": "rajesh.sharma@gurugramvalves-ind.in",
  "phone": "+91 98112 45678",
  "contact_name": "Rajesh Sharma",
  "linkedin_url": "https://www.linkedin.com/in/rajesh-sharma-valves",
  "website_signals": {
    "has_booking_flow": false,
    "has_quote_flow": false,
    "ux_score": 52,
    "speed_score": 44
  }
}
```

#### 3. `POST /api/outreach/staging/{lead_id}/approve`
* **Purpose**: Called when an employee verifies the screenshot, contact accuracy badges, and message copy in the Staging Area and clicks **Verify & Approve**.
* **Request Body**:
```json
{
  "reviewer_name": "Member 2 - Lead Intelligence",
  "email_subject": "quick idea for Gurugram Precision Valves's B2B RFQ enquiry flow",
  "email_body": "Hi Rajesh,\n\nI was reviewing Gurugram Precision Valves...",
  "whatsapp_body": "Hi Rajesh ji 👋 — Laraib here from Devacia..."
}
```
* **Response (`200 OK`)**: Transitions `staging_status` to `"approved"` and locks the verified copy into `outreach_dispatch_queue`.

#### 4. `POST /api/outreach/launch-stack`
* **Purpose**: 1-Click Campaign Launch for all `"approved"` leads inside a chosen Industry Stack (`01`–`10`). Enforces International Email-Only (`USA`, `UK`, `Australia`) and India Dual-Channel (`Hostinger SMTP` + `pywhatkit` queue).
* **Request Body**:
```json
{
  "stack_id": "b2b_manufacturing",
  "country_filter": "India",
  "batch_limit": 50
}
```
* **Response (`200 OK`)**:
```json
{
  "stack_id": "b2b_manufacturing",
  "total_approved_processed": 19,
  "emails_dispatched_via_hostinger": 19,
  "whatsapp_queued_for_pywhatkit": 19,
  "international_whatsapp_blocked": 0,
  "smtp_mailboxes_rotated": 4
}
```

#### 5. `GET /api/outreach/whatsapp-queue` & `POST /api/outreach/whatsapp-mark-sent`
* **Purpose**: Consumed by `apps/api/scripts/whatsapp_pywhatkit_runner.py` running on your operator's desktop PC to pull approved India WhatsApp messages, send them through `web.whatsapp.com`, and mark each lead `sent` in PostgreSQL.

## 6. Step-by-Step Antigravity Build Prompts (Sprints 1 to 6)

Open your project in **Google Antigravity IDE** (you can start directly from the `signal-os-v6-outreach-campaign-engine.zip` codebase we generated) and run these 6 sequential prompts in the Antigravity Agent pane:

### Sprint 1 Prompt — Database Schema & Country Discovery Engine
> **Copy-Paste into Antigravity Agent:**  
> `use context7` Inspect `apps/api/core/models.py`, `apps/api/core/discovery.py`, and `apps/api/providers/free_discovery_provider.py`. Apply the SignalOS v6 database schema migration (`v6_outreach_staging_upgrade.sql`) so `Campaign` and `Lead` support `target_country` (`India`, `USA`, `UK`, `Australia`), `website_branch` (`no_website`, `has_website`, `all`), `industry_stack_id` (10 stacks), `staging_status` (`staging`, `approved`, `rejected`, `launched`), `verification_score`, `verification_badges`, `desktop_screenshot_url`, and `mobile_screenshot_url`. Verify that `COUNTRY_PROFILES` in `apps/api/core/discovery.py` locks `USA`, `UK`, and `Australia` to `email_only` and `India` to `email_and_whatsapp`. Run `pytest` or a Python schema check to confirm all tables initialize cleanly.

### Sprint 2 Prompt — Website Screenshot Capture & UI/UX Conversion Gap Detector
> **Copy-Paste into Antigravity Agent:**  
> `use context7` Inspect `apps/api/engines/website_intelligence.py`. Ensure that when `website_status == "has_website"`, the engine:  
> 1. Captures or resolves both a **Desktop (`1440×900`)** and **Mobile (`390×844`)** screenshot URL (using Playwright Chromium if installed, with automatic fallback to keyless WordPress mShots `https://s0.wordpress.com/mshots/v1/{url}?w=1440`).  
> 2. Queries the keyless Google PageSpeed Insights v5 API (`strategy=mobile`) and parses `ux_score` and `speed_score`.  
> 3. Scans the DOM across up to 15 internal pages (`/contact`, `/book`, `/appointment`, `/quote`, `/rfq`, `/products`, `/services`) to set boolean flags `has_booking_flow`, `has_quote_flow`, `has_catalogue_flow`, and generates a human-readable `detected_ui_ux_gap` sentence explaining what is missing on the site.

### Sprint 3 Prompt — 4-Source Contact Verifier & 10 Industry Stack Composer
> **Copy-Paste into Antigravity Agent:**  
> `use context7` Inspect `apps/api/engines/outreach_dispatcher.py` and `apps/api/core/contact_lookup.py`. Wire `verify_lead_contact_accuracy()` into the post-discovery worker pipeline so every lead receives a 0–100 `verification_score` based on: (1) Official website `mailto:` / `JSON-LD` email match, (2) LinkedIn decision-maker (`Owner`, `Founder`, `Managing Director`, `Partner`) snippet match, (3) Country-valid E.164 phone number (`+91`, `+1`, `+44`, `+61`), and (4) Free Python `socket.getaddrinfo` DNS/MX domain verification. Then classify the lead into 1 of the 10 `OUTREACH_CAMPAIGN_STACKS` and generate the 4-part personalized Email + (India-only) WhatsApp draft. Set `staging_status = "staging"`.

### Sprint 4 Prompt — FastAPI Outreach, Staging & Hostinger SMTP + `pywhatkit` Endpoints
> **Copy-Paste into Antigravity Agent:**  
> `use context7` Inspect `apps/api/main.py`, `apps/api/engines/outreach_dispatcher.py`, and `apps/api/scripts/whatsapp_pywhatkit_runner.py`. Verify and test the REST endpoints:  
> - `GET /api/outreach/stacks`  
> - `POST /api/outreach/stage-lead`  
> - `POST /api/outreach/staging/{lead_id}/approve`  
> - `POST /api/outreach/launch-stack`  
> - `GET /api/outreach/whatsapp-queue`  
> - `POST /api/outreach/whatsapp-mark-sent`  
> Ensure `HostingerSMTPDispatcher` supports comma-separated multi-mailbox rotation via `HOSTINGER_SMTP_USER` and `HOSTINGER_SMTP_PASSWORD` on `smtp.hostinger.com:465` (SSL) / `587` (STARTTLS), and never dispatches a lead unless `staging_status == "approved"`.

### Sprint 5 Prompt — Next.js 15 + Tailwind v4 + Google Stitch UI Implementation
> **Copy-Paste into Antigravity Agent:**  
> `use context7` Update the Next.js 15 frontend in `apps/web/src/app/`:  
> 1. In `apps/web/src/app/campaigns/new/page.tsx`, implement Screen 1 (4-Country Selector + `No Website` vs. `Has Website` Branch Toggle + Priority Channel Pills + Outreach Policy Lock Banner).  
> 2. In `apps/web/src/app/leads/[id]/page.tsx`, implement Screen 2 (Side-by-side Desktop `1440×900` & Mobile `390×844` Screenshot Inspector with red UI/UX gap callout badges and PageSpeed gauges).  
> 3. In `apps/web/src/app/outreach/page.tsx`, implement Screen 3 (3-Pane Employee Review Staging Area with 4-Source Contact Verification badges, editable Hostinger Email + India `pywhatkit` WhatsApp composer, and `Cmd+Enter` approval) and Screen 4 (10 Industry Campaign Stacks + 1-Click Launch button + Live SMTP/WhatsApp Dispatch Terminal).

### Sprint 6 Prompt — End-to-End QA & High-Volume Deliverability Safety Verification
> **Copy-Paste into Antigravity Agent:**  
> Run an end-to-end verification test across two test campaigns:  
> 1. **USA Has-Website Campaign (`country="USA"`, `website_branch="has_website"`)**: Confirm leads enter `staging`, display Desktop/Mobile screenshots and missing quote/booking gap, transition to `approved` upon employee review, and dispatch **Email-Only** via Hostinger SMTP (`whatsapp_sent == False`).  
> 2. **India No-Website & Has-Website Campaign (`country="India"`)**: Confirm leads enter `staging` with `+91` phone and DNS verification, generate both Email and WhatsApp copy, transition to `approved`, dispatch Email via Hostinger SMTP, and appear in `/api/outreach/whatsapp-queue` for `whatsapp_pywhatkit_runner.py`.

## 7. Production `.env.example` Template (Copy-Paste Ready)

```ini
# ============================================================================
# SIGNALOS V6 — PRODUCTION ENVIRONMENT CONFIGURATION (100% FREE API STACK)
# ============================================================================

# --- 1. Database & Async Task Queue ---
DATABASE_URL=postgresql://signalos:signalos@localhost:5432/signalos_v6
REDIS_URL=redis://localhost:6379/0

# --- 2. 100% Free Discovery & Website Audit APIs ---
OSM_USER_AGENT=SignalOS-Devacia-GrowthEngine/6.0 (https://www.devacia.com; hello@devacia.com)
GOOGLE_PAGESPEED_API_KEY=                  # Optional: works keyless; add free GCP key for 25,000 req/day
SCREENSHOT_PROVIDER=mshots                 # 'playwright' (local Chromium) or 'mshots' (keyless WordPress mShots)

# --- 3. Optional Pluggable Search / SERP Providers (sareAN) ---
SEARXNG_INSTANCE_URL=                      # Optional self-hosted SearXNG URL
SERPER_API_KEY=                            # Optional serper.dev free tier (2,500 free queries)
SERPAPI_KEY=                               # Optional serpapi.com free tier (100/mo free)

# --- 4. Free AI Personalization Engine (Groq Cloud Free Tier) ---
GROQ_API_KEY=gsk_your_free_groq_key_here
GROQ_MODEL=qwen/qwen3.8-27b

# --- 5. Hostinger SMTP Multi-Mailbox Pool (All Markets Email Outreach) ---
# Tip: Add multiple Hostinger mailboxes separated by commas to scale to 10,000+ emails/month safely (300-400/day per mailbox)
HOSTINGER_SMTP_HOST=smtp.hostinger.com
HOSTINGER_SMTP_PORT=465
HOSTINGER_SMTP_USE_SSL=true
HOSTINGER_SMTP_USER=hello@devacia.com,outreach1@devaciagrowth.com,outreach2@devaciagrowth.com
HOSTINGER_SMTP_PASSWORD=your_hostinger_email_password
HOSTINGER_FROM_NAME=Laraib Asjad | Devacia
SMTP_MIN_DELAY_SEC=45
SMTP_MAX_DELAY_SEC=90

# --- 6. India WhatsApp Desktop Bridge (Python pywhatkit) ---
SIGNALOS_API_URL=http://localhost:8000
PYWHATKIT_WAIT_TIME=15
PYWHATKIT_MIN_DELAY_SEC=35
PYWHATKIT_MAX_DELAY_SEC=65
PYWHATKIT_DAILY_CAP_PER_NUMBER=50
```
