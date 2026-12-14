# EstiBuild

**Plan. Estimate. Build.**

![React](https://img.shields.io/badge/React-19.3.1-26382F?style=flat-square&logo=react&logoColor=F0F0EA)
![TypeScript](https://img.shields.io/badge/TypeScript-7.0.2-53675A?style=flat-square&logo=typescript&logoColor=F0F0EA)
![Vite](https://img.shields.io/badge/Vite-8.4.2-A17C52?style=flat-square&logo=vite&logoColor=FFFFFF)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4.3.5-26382F?style=flat-square&logo=tailwindcss&logoColor=F0F0EA)
![Storage](https://img.shields.io/badge/Storage-Browser_localStorage-53675A?style=flat-square)
![License](https://img.shields.io/badge/License-Unspecified-737A70?style=flat-square)

---

## Table of Contents

- [Project Overview](#project-overview)
- [Key Features](#key-features)
- [Estimation Workflow](#estimation-workflow)
- [Technology Stack](#technology-stack)
- [Project Folder Structure](#project-folder-structure)
- [Installation and Setup](#installation-and-setup)
- [Available Scripts](#available-scripts)
- [How to Use](#how-to-use)
- [Data Storage](#data-storage)
- [Calculation Methodology](#calculation-methodology)
- [Screenshots](#screenshots)
- [Future Improvements](#future-improvements)
- [Contributing](#contributing)
- [License](#license)

---

## Project Overview

**EstiBuild** is a lightweight, local-first construction cost estimation web application designed around an architectural studio aesthetic (warm ivory `#F0F0EA`, forest green `#26382F`, and muted bronze `#A17C52`, with full Light and Dark mode support).

Early construction budgeting often gets tangled in scattered spreadsheets, hidden assumed rates, or mandatory account walls. EstiBuild solves this by providing a clean, structured browser workspace where builders, engineers, architects, and homeowners can enter their own area rates, material quantities, and labour wages, review every subtotal side by side, calculate totals only when ready, save projects locally, and export clean PDF reports—with **no login, no registration, and no external database required**.

> **Zero Fabricated Data:** EstiBuild never ships pre-populated fake projects, invented market prices, or hidden quality multipliers. Every count starts at `0`, every cost defaults to `0`, and charts stay hidden until real user data is entered.

---

## Key Features

- **Dashboard (`/`)** — Live overview of total saved projects, total estimated construction value, current Material and Labour Calculator totals, recent projects with quick **Open**, **Edit**, and **PDF** actions, Quick Tools, and conditional Recharts analytics.
- **5-Step Construction Cost Estimator (`/estimator`)** — Guided workflow covering Project Details, Construction Estimator, Material Details, Labour Details, and Review & Estimate. The final **Calculate Total Estimate** button appears strictly in Step 5.
- **Project Details Management** — Captures project name, location, construction type (`Residential`, `Commercial`, `Mixed-Use`, `Institutional`, `Industrial`), plot area, built-up area, number of floors, structural system, and quality tier (`Basic`, `Standard`, `Premium`).
- **Material Cost Calculator (`/materials`)** — Dedicated calculator for **Cement**, **Sand**, **Aggregate**, **Steel**, **Bricks**, **Paint**, and **Tiles**, plus custom material rows (**Add / Remove**) inside Step 3 of the estimator.
- **Labour Cost Calculator (`/labour`)** — Dedicated calculator for **Mason**, **Helper**, **Electrician**, **Plumber**, and **Painter** with **Number of Workers**, **Daily Wage**, and **Working Days**, plus custom trade rows (**Add / Remove**) inside Step 4 of the estimator.
- **Final Estimate Generation** — Combines Construction, Material, and Labour subtotals with user-entered Taxes (`%`) and Contingency (`%`) only when **Calculate Total Estimate** is clicked in Step 5. Editing any earlier input invalidates stale totals so estimates stay accurate.
- **My Projects & Saved Estimates (`/projects`)** — Search by name, code, or location; filter by construction type and quality tier; toggle between Grid and List views; **Open**, **Edit**, **Duplicate** (independent copy with collision-free `BC-XXX` code), **Delete** (confirmation dialog), and **Download PDF**.
- **PDF Report & Print Generation (`/reports`)** — Displays detailed cost breakdown, material breakdown, labour breakdown (including workers count), optional custom BOQ line items, print layout (`window.print()`), and downloadable PDF reports powered by `jsPDF` and `jspdf-autotable`.
- **Three-Level Reset Functionality** —
  1. **Reset Current Form** (Estimator): Clears only unsaved form edits (restores last-saved version if editing an existing project). Never deletes saved projects.
  2. **Reset Current Estimate** (Estimator): Clears current estimate inputs and active Material/Labour calculators with a confirmation dialog. Never deletes saved projects.
  3. **Reset All Application Data** (Settings `/settings`): Permanently wipes all local browser data behind an explicit warning and checkbox-acknowledged confirmation dialog.
- **Currency, Units & Theme Switching** — Instant switches for `INR (₹)`, `USD ($)`, `EUR (€)`, `GBP (£)`, area units (`sq.ft` / `sq.m`), and **Light / Dark / System** themes persisted locally.

---

## Estimation Workflow

EstiBuild enforces an ordered **5-step workflow** inside `/estimator` so you verify all inputs before producing the final estimate:

```text
[1. Project Details]
        │  Name*, Location*, Built-up Area*, Floors*, Type, Plot Area
        ▼
[2. Construction Estimator]
        │  Quality (Basic / Standard / Premium), Structure,
        │  Rate per sq.ft/sq.m, Extras, Taxes (%), Contingency (%), Notes
        ▼
[3. Material Details]
        │  Cement, Sand, Aggregate, Steel, Bricks, Paint, Tiles
        │  (Quantity, Unit, Price + Add / Remove custom rows)
        ▼
[4. Labour Details]
        │  Mason, Helper, Electrician, Plumber, Painter
        │  (Workers, Daily Wage, Working Days + Add / Remove custom trades)
        ▼
[5. Review & Estimate]
        │  Review entered details, Construction / Material / Labour subtotals,
        │  jump back to edit any section, then click:
        ▼
  [ Calculate Total Estimate ]
        │
        ├── Detailed Cost Breakdown & Total Estimated Cost
        ├── Save Project / Save Changes / Save as New Copy
        └── Download PDF Report
```

All inputs are preserved automatically while navigating between steps or refreshing the browser. Overwrite protection prevents accidentally replacing another saved project, warning before discarding unsaved changes or saving under a conflicting name.

---

## Technology Stack

| Layer | Technology | Version (from `package.json`) |
| --- | --- | --- |
| UI Framework | React | `19.3.1` |
| Language | TypeScript | `7.0.2` |
| Build Tool & Dev Server | Vite | `8.4.2` |
| Styling | Tailwind CSS (`@tailwindcss/vite`) | `4.3.5` |
| Routing | React Router DOM | `7.18.7` |
| Icons | Lucide React | `1.89.0` |
| Charts | Recharts | `3.11.3` |
| PDF Generation | `jspdf` + `jspdf-autotable` | `4.2.1` / `5.0.9` |
| Typography | Inter, Instrument Serif, JetBrains Mono | Google Fonts |
| Data Persistence | Browser `localStorage` | Native Web API |

---

## Project Folder Structure

```text
Build Cost/
├── public/
│   ├── favicon.svg                      # EstiBuild architectural SVG favicon
│   └── images/
│       ├── hero-architecture.jpg        # Dashboard editorial hero visual
│       ├── project-courtyard.jpg
│       ├── project-mixed-use.jpg
│       ├── project-pavilion.jpg
│       └── project-studio.jpg
├── src/
│   ├── components/
│   │   ├── common/
│   │   │   └── BrandMark.tsx            # EstiBuild SVG logo mark
│   │   ├── home/
│   │   │   ├── DynamicAnalytics.tsx     # Conditional Recharts analytics
│   │   │   └── QuickToolsPanel.tsx      # Dashboard workbench shortcuts
│   │   ├── layout/
│   │   │   └── AppLayout.tsx            # Top navbar, unit/currency/theme controls, footer
│   │   └── ui/
│   │       ├── ConfirmDialog.tsx        # Reusable confirmation modal
│   │       └── ToastProvider.tsx        # Toast notifications
│   ├── context/
│   │   ├── AppContext.tsx               # localStorage state, CRUD, draft & reset actions
│   │   └── ThemeContext.tsx             # Light / Dark / System theme context
│   ├── data/
│   │   └── seedData.ts                  # Zero-rate default material, labour & settings schemas
│   ├── lib/
│   │   ├── calculations.ts              # Pure deterministic cost & area conversion formulas
│   │   └── pdfExport.ts                 # Dynamic jsPDF + autoTable report exporter
│   ├── pages/
│   │   ├── DashboardPage.tsx            # Overview KPIs, hero, recent projects & charts
│   │   ├── EstimationPage.tsx           # 5-step guided estimation wizard
│   │   ├── LabourRatesPage.tsx          # Standalone labour cost calculator
│   │   ├── MaterialsPage.tsx            # Standalone material cost calculator
│   │   ├── ReportsPage.tsx              # Printable breakdown, BOQ items & PDF export
│   │   ├── SavedEstimatesPage.tsx       # My Projects directory (search/filter/actions)
│   │   └── SettingsPage.tsx             # Defaults, theme, storage summary & Reset All Data
│   ├── types/
│   │   └── buildcost.ts                 # TypeScript interfaces for estimates & calculators
│   ├── App.tsx                          # Route definitions
│   ├── index.css                        # Light/dark design tokens & print rules
│   ├── main.tsx                         # React entry point
│   └── vite-env.d.ts                    # Vite client types
├── index.html                           # Document title, favicon & anti-flash theme script
├── package.json                         # Dependencies and npm scripts
├── tsconfig.json                        # TypeScript project references
├── tsconfig.app.json                    # App TypeScript compiler options
├── tsconfig.node.json                   # Node/Vite TypeScript config
├── vite.config.ts                       # Vite configuration
└── .gitignore                           # Excludes node_modules, dist, .env, local files
```

---

## Installation and Setup

### Prerequisites

- **Node.js** (LTS recommended; tested with Node `v26.13.1`)
- **npm** (bundled with Node.js)

### Local Setup

```bash
# 1. Clone your repository
git clone https://github.com/adityaingale07/EstiBuild.git

# 2. Navigate into the project directory
cd EstiBuild

# 3. Install dependencies
npm install

# 4. Start the development server
npm run dev
```

Open the local URL printed by Vite (typically `http://localhost:5173/`). No `.env` file or backend service is required to run EstiBuild.

---

## Available Scripts

Defined directly in `package.json`:

| Command | Description |
| --- | --- |
| `npm run dev` | Starts the Vite development server with hot module replacement. |
| `npm run build` | Type-checks with `tsc -b` and builds the production bundle into `dist/`. |
| `npm run preview` | Serves the production build locally from `dist/` for preview. |

---

## How to Use

1. **Launch the Dashboard (`/`)** — Review live counts, totals, and recent projects (initially `0` / `₹0` until you save data).
2. **Optional Standalone Calculators** — Use **Materials** (`/materials`) and **Labour** (`/labour`) to enter reusable local supplier prices or trade wages that can later be imported into any project.
3. **Create a Project Estimate (`/estimator`)** — Click **Create New Project**:
   - **Step 1**: Enter project name, location, construction type, built-up area, floors, and optional plot area.
   - **Step 2**: Choose quality (`Basic`, `Standard`, or `Premium`), structural system, rate per `sq.ft`/`sq.m`, optional extras, taxes (`%`), and contingency (`%`).
   - **Step 3**: Enter quantities, units, and unit prices for materials, or add/remove rows as needed.
   - **Step 4**: Enter worker count, daily wages, and working days for trades, or add/remove rows as needed.
   - **Step 5**: Review every detail and subtotal, edit any step if needed, then click **Calculate Total Estimate**.
4. **Save & Export** — After calculation, click **Save Project** (or **Save Changes** / **Save as New Copy** when editing) to store it locally in **My Projects**, and click **Download PDF** to generate a formatted report.
5. **Manage Projects (`/projects`)** — Search, filter by type/quality, switch between Grid and List views, open reports, edit, duplicate, download PDFs, or delete projects.
6. **Adjust Defaults or Reset (`/settings`)** — Update currency, area units, default tax/contingency, theme preference, or use **Reset All Application Data** when starting completely fresh.

---

## Data Storage

EstiBuild stores all user data strictly in the **current browser's `localStorage`**—there is no cloud database, authentication, or server-side tracking.

| Key | Purpose |
| --- | --- |
| `estibuild_local_workspace_v1` | Stores saved projects (`estimates`), standalone Material & Labour Calculator entries, `settings`, and the active `estimatorDraft`. |
| `estibuild_theme` | Stores the resolved theme (`light` or `dark`). |
| `estibuild_theme_pref` | Stores the selected theme preference (`light`, `dark`, or `system`). |

For non-destructive backward compatibility, initial reads fall back to legacy keys (`buildcost_local_workspace_v1`, `buildcost_theme`, `buildcost_theme_pref`) if present.

> **Important:** Because data lives in browser storage, clearing browser site data or clicking **Reset All Application Data** removes saved projects permanently. Data does not automatically sync across different browsers or devices.

---

## Calculation Methodology

All formulas live in `src/lib/calculations.ts` and operate strictly on user-entered values—**no hidden market rates or quality multipliers** are applied.

### Area Conversion

- `1 sq.m = 10.7639 sq.ft`
- Areas are internally stored in `sq.ft` and converted on display/input when `sq.m` is selected.

### Line-Item Formulas

- **Material Row Cost** = `Quantity × Unit Price`
- **Labour Row Cost** = `Workers × Working Days × Daily Wage` *(older saved entries without `workers` default to `1`)*

### 5-Step Combined Estimate Formula

- **Construction Area Cost** = `Built-up Area (sq.ft) × Entered Rate per sq.ft`
- **Construction Extras** = `Finishes & MEP Extras + Site & Structure Extras`
- **Construction Cost Subtotal** = `Construction Area Cost + Construction Extras`
- **Material Cost Subtotal** = `Σ (Material Quantity × Material Unit Price)`
- **Labour Cost Subtotal** = `Σ (Workers × Working Days × Daily Wage)`
- **Pre-Tax Combined Subtotal** = `Construction Subtotal + Material Subtotal + Labour Subtotal`
- **Tax Amount** = `Pre-Tax Combined Subtotal × (Tax % / 100)`
- **Contingency Amount** = `Pre-Tax Combined Subtotal × (Contingency % / 100)`
- **Total Estimated Cost** = `Pre-Tax Combined Subtotal + Tax Amount + Contingency Amount`
- **Effective Cost per sq.ft** = `Total Estimated Cost / Built-up Area (sq.ft)` *(or `0` if area is `0`)*

> **Avoiding Double-Counting:** When combining Step 2 area rate with itemized Materials (Step 3) and Labour (Step 4), leave the area rate at `0` if your full cost is itemized in Steps 3–4, or enter only the separate civil/base rate excluding those materials and labour.

### Assumptions

- Monetary values are formatted directly in the chosen currency (`INR`, `USD`, `EUR`, `GBP`) with **no automatic exchange-rate conversion**.
- Quality tier labels (`Basic`, `Standard`, `Premium`) categorize specifications only and do not apply hidden cost multipliers.
- Figures are user-entered estimates, not verified contractor quotations. Always verify quantities against approved architectural drawings and local supplier quotes.

---

## Screenshots

> Screenshots have not been committed yet. Add real captures below after running the application locally:

| View | Placeholder |
| --- | --- |
| **Dashboard (Light Mode)** | `<!-- Add docs/screenshots/dashboard-light.png -->` |
| **Dashboard (Dark Mode)** | `<!-- Add docs/screenshots/dashboard-dark.png -->` |
| **5-Step Estimator — Step 5 Review & Estimate** | `<!-- Add docs/screenshots/estimator-review.png -->` |
| **My Projects Library** | `<!-- Add docs/screenshots/my-projects.png -->` |
| **Estimate Report & PDF Export** | `<!-- Add docs/screenshots/reports.png -->` |

---

## Future Improvements

The following enhancements are **planned ideas only** (not currently implemented):

- JSON / CSV export and import for backing up or moving saved projects between devices.
- Optional preset quantity-takeoff templates (clearly labeled as user-editable guidelines).
- Project status tracking and comparison views across saved estimates.
- Optional multi-currency conversion rates entered explicitly by the user.
- Automated end-to-end tests covering the 5-step wizard, resets, and PDF output.

---

## Contributing

1. Fork the repository and create a feature branch (`git checkout -b feat/your-change`).
2. Keep changes focused and consistent with existing TypeScript, Tailwind CSS, and light/dark CSS variable conventions in `src/index.css`.
3. Never commit `.env` files, API keys, secrets, or fabricated sample data.
4. Run `npm run build` and verify zero TypeScript or Vite errors before opening a pull request.

---

## License

No license file is currently present in this repository. All rights are reserved by the repository owner until an explicit license (for example, MIT or Apache-2.0) is added.
