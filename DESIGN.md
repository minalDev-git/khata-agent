---
version: alpha
name: Khata Agent
description: Trustworthy Pakistani small-business digital bookkeeping and udhaar ledger SaaS design system.
colors:
  primary: "#005F49"
  primary-container: "#0D7A5F"
  primary-foreground: "#FFFFFF"
  primary-fixed: "#98F4D3"
  on-primary-fixed: "#002117"
  secondary: "#59605E"
  secondary-container: "#DAE1DE"
  on-secondary-container: "#5D6462"
  secondary-foreground: "#1E3A32"
  tertiary: "#873D33"
  tertiary-container: "#A55449"
  surface: "#FFFFFF"
  surface-bright: "#F6FAF6"
  surface-container-lowest: "#FFFFFF"
  surface-container-low: "#F0F5F0"
  surface-container: "#EBEFEB"
  surface-container-high: "#E5E9E5"
  surface-container-highest: "#DFE4DF"
  background: "#F8FAF9"
  on-surface: "#181D1A"
  on-surface-variant: "#3E4944"
  muted: "#EFF3F1"
  muted-foreground: "#5A6B65"
  border: "#DCE3E0"
  outline: "#6E7A74"
  outline-variant: "#BDC9C2"
  udhaar-receivable: "#B45309"
  udhaar-surface: "#FFFBEB"
  udhaar-border: "#FDE68A"
  payment-settled: "#047857"
  payment-surface: "#ECFDF5"
  payment-border: "#A7F3D0"
  error: "#B91C1C"
  error-surface: "#FEF2F2"
  error-border: "#FECACA"
  info: "#0369A1"
  info-surface: "#F0F9FF"
typography:
  headline-lg:
    fontFamily: Geist Variable
    fontSize: 24px
    fontWeight: 600
    lineHeight: 1.25
    letterSpacing: -0.02em
  headline-md:
    fontFamily: Geist Variable
    fontSize: 20px
    fontWeight: 600
    lineHeight: 1.3
    letterSpacing: -0.015em
  title-card:
    fontFamily: Geist Variable
    fontSize: 16px
    fontWeight: 600
    lineHeight: 1.25
    letterSpacing: -0.01em
  kpi-figure:
    fontFamily: Geist Variable
    fontSize: 24px
    fontWeight: 600
    lineHeight: 1.2
    letterSpacing: -0.02em
    fontFeature: '"tnum" 1'
  ledger-amount:
    fontFamily: Geist Variable
    fontSize: 14px
    fontWeight: 600
    lineHeight: 1.4
    fontFeature: '"tnum" 1'
  body-md:
    fontFamily: Geist Variable
    fontSize: 14px
    fontWeight: 400
    lineHeight: 1.5
  body-sm:
    fontFamily: Geist Variable
    fontSize: 13px
    fontWeight: 400
    lineHeight: 1.5
  label-md:
    fontFamily: Geist Variable
    fontSize: 12px
    fontWeight: 500
    lineHeight: 1.3
    letterSpacing: 0.02em
  label-caps:
    fontFamily: Geist Variable
    fontSize: 11px
    fontWeight: 500
    lineHeight: 1.2
    letterSpacing: 0.06em
rounded:
  none: 0px
  sm: 6px
  md: 8px
  lg: 10px
  xl: 12px
  full: 9999px
spacing:
  xs: 4px
  sm: 8px
  md: 16px
  lg: 24px
  xl: 32px
  card-padding: 20px
  sidebar-width: 256px
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.primary-foreground}"
    rounded: "{rounded.md}"
    padding: 14px
    height: 36px
  button-outline:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.on-surface}"
    rounded: "{rounded.md}"
    padding: 14px
    height: 36px
  button-secondary:
    backgroundColor: "{colors.secondary-container}"
    textColor: "{colors.secondary-foreground}"
    rounded: "{rounded.md}"
    padding: 14px
    height: 36px
  button-destructive-soft:
    backgroundColor: "{colors.error-surface}"
    textColor: "{colors.error}"
    rounded: "{rounded.md}"
    padding: 12px
    height: 32px
  card-surface:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.on-surface}"
    rounded: "{rounded.xl}"
    padding: 20px
  badge-udhaar:
    backgroundColor: "{colors.udhaar-surface}"
    textColor: "{colors.udhaar-receivable}"
    rounded: "{rounded.full}"
    padding: 10px
  badge-payment:
    backgroundColor: "{colors.payment-surface}"
    textColor: "{colors.payment-settled}"
    rounded: "{rounded.full}"
    padding: 10px
  badge-rejected:
    backgroundColor: "{colors.error-surface}"
    textColor: "{colors.error}"
    rounded: "{rounded.full}"
    padding: 10px
  badge-muted:
    backgroundColor: "{colors.muted}"
    textColor: "{colors.muted-foreground}"
    rounded: "{rounded.full}"
    padding: 10px
  alert-info:
    backgroundColor: "{colors.info-surface}"
    textColor: "{colors.info}"
    rounded: "{rounded.xl}"
    padding: 14px
  input-field:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.on-surface}"
    rounded: "{rounded.md}"
    padding: 12px
    height: 36px
---

## Overview

**Khata Agent** is a digital bookkeeping and *udhaar* (credit) ledger SaaS designed for Pakistani small and medium retail/wholesale shopkeepers. It replaces paper *bahis* (ledger notebooks) with an approachable, trustworthy financial workspace where owners can track customer receivables, log payments, and review AI-prepared ledger proposals in English or Roman Urdu.

- **Brand Personality**: Trustworthy, grounded, crisp, and practical. Avoids flashy dark-mode neon or generic admin clutter in favor of clean ledger-paper clarity.
- **Target Audience**: Shop owners and munshis managing daily credit sales, cash recoveries, and customer balances in PKR (`Rs.` / `PKR`).
- **Core UX Principle — Human-in-the-Loop Safety**: AI-extracted transactions never write directly to `ledger_entries`. Every AI interpretation is staged in `ledger_proposals` with clear visual review states (`Pending`, `Approved`, `Rejected`) before committing to the books.

## Colors

The palette pairs a warm off-white ledger canvas with pure white elevated cards and a deep emerald primary accent inspired by Pakistani currency and traditional bookkeeping confidence. All semantic tokens map directly to the CSS custom properties in `src/index.css`.

### Core & Surface Tokens

| Semantic Role | CSS Variable (`src/index.css`) | Token / Value | Usage |
|---|---|---|---|
| **Primary** | `--primary` | `oklch(0.45 0.115 165)` / `#0D7A5F` | Primary CTAs (`New Khata Entry`, `Approve & Record`, `Add Customer`), active sidebar link indicator, brand icon container |
| **Primary Foreground** | `--primary-foreground` | `oklch(0.99 0.005 165)` | Text and icons on primary emerald buttons |
| **Canvas Background** | `--background` | `oklch(0.985 0.003 160)` / `#F8FAF9` | Main application shell background |
| **Card Surface** | `--card` | `oklch(1 0 0)` / `#FFFFFF` | KPI cards, charts, tables, proposal cards, sidebar, dialogs |
| **On-Surface Ink** | `--foreground` | `oklch(0.165 0.015 160)` / `#15221E` | Primary headings, customer names, body text |
| **Muted Surface** | `--muted` | `oklch(0.96 0.006 160)` | Table hover rows, shop profile card fill, inactive tab pill counters |
| **Muted Text** | `--muted-foreground` | `oklch(0.48 0.018 160)` | Subtitles, phone numbers, timestamps, table column headers |
| **Border / Hairline** | `--border` / `--input` | `oklch(0.91 0.008 160)` | Card outlines, table row dividers, input borders |

### Financial & AI Workflow Semantic Colors

- **Udhaar Given / Receivable (`#B45309` / Amber `50`/`200`/`700`)**: Used for `credit_given` ledger badges (`Udhaar`), outstanding balance pills, pending proposal banners, and credit bars in cashflow charts. Signals money owed to the shop without implying an error.
- **Payment Received / Settled (`#047857` / Emerald `50`/`200`/`700`)**: Used for `payment_received` ledger badges (`Payment`), recovery rate subtext, approved proposal badges, payment bars in charts, and `Advance` / `Settled` status indicators.
- **Rejected / Destructive (`--destructive` / `#DC2626` / Rose `50`/`200`/`700`)**: Used for `Reject` proposal actions, `Archive` customer buttons, rejected proposal badges, and error alerts.
- **AI & Info States (`#0369A1` / Sky `50`/`200`/`900`)**: Used for conversational `Khata Agent` answers (such as customer balance lookups) and total customer count KPI icon accents.
- **Auth Branding Panel**: Deep forest emerald (`bg-emerald-950` with `emerald-400` checkmarks) on desktop login/signup screens to establish immediate financial trust.

## Typography

All UI copy and numerical data use **Geist Variable** (`@fontsource-variable/geist`), configured as `--font-sans` in `src/index.css`.

- **Page Headings (`headline-lg` / `headline-md`)**: `20px–24px`, weight `600`, tight tracking (`-0.015em` to `-0.02em`), used in the sticky top header and Auth hero.
- **Card Titles (`title-card`)**: `16px`, weight `600`, paired with `14px` muted descriptions.
- **KPI Figures (`kpi-figure`)**: `24px`, weight `600`, with `.tabular-nums` (`font-variant-numeric: tabular-nums`) so multi-digit `PKR` totals align cleanly.
- **Currency & Ledger Amounts (`ledger-amount`)**: `14px`, weight `600`, `.tabular-nums`, formatted via `formatPKR()` (`PKR 12,500`, prefixed with `+` for credit given and `-` for payments received).
- **Table Headers & KPI Labels (`label-caps`)**: `11px–12px`, weight `500`, uppercase with `0.02em–0.06em` letter spacing in `--muted-foreground`.

## Layout

The application uses a responsive **Sidebar + Sticky Header + Max-Width Canvas** shell (`src/layouts/AppShell.tsx`):

- **Desktop Sidebar (`lg:w-64`, `256px`)**: Fixed-height (`lg:h-screen`) left rail containing the `Khata Agent` brand mark, active `ShopRecord` card (`shop.name` and owner/email), primary navigation links (`Dashboard`, `Khata Agent` with live pending proposal count badge, `Customers`), a `JWT + RLS Protected Ledger` security indicator, and user sign-out footer.
- **Mobile Drawer (`< lg`)**: Triggered from the header `Menu` button as a `w-72 max-w-[85vw]` slide-over drawer with backdrop blur.
- **Sticky Top Header**: Displays current route title/subtitle, a quick `New Khata Entry` primary button (when not on `/agent`), and `Sign out` button.
- **Content Grid**: Centered within `max-w-7xl` with `p-4 sm:p-6` outer padding and `space-y-6` vertical rhythm.
  - **KPI Row**: `grid-cols-1 sm:grid-cols-2 xl:grid-cols-4` with `16px` (`gap-4`) gutters.
  - **Charts Row**: 5-column desktop split (`lg:col-span-3` for Daily Credit vs. Payments Activity, `lg:col-span-2` for Top Udhaar Concentration).
  - **Tables Row**: 5-column desktop split (`xl:col-span-2` for Outstanding Udhaar list, `xl:col-span-3` for Recent Ledger Transactions).

## Elevation & Depth

Depth relies on **tonal surface separation and crisp 1px borders** rather than heavy drop shadows:

- **Base Canvas**: `--background` (`#F8FAF9`) separates page whitespace from `--card` (`#FFFFFF`) containers.
- **Cards**: `1px` solid `--border` with `shadow-2xs` at rest and `shadow-sm` on hover for interactive summary cards.
- **Sticky Header**: `bg-card/90` with `backdrop-blur-md` and bottom `1px` border.
- **Modals & Drawers**: `bg-black/45 backdrop-blur-[2px]` scrim beneath `shadow-xl` dialog containers (`src/components/ui/dialog.tsx`).

## Shapes

- **Base Radius (`--radius`)**: `10px` (`0.625rem`).
- **Cards, Alerts & Dialogs**: `rounded-xl` (`12px`).
- **Buttons, Inputs, Textareas & Icon Badges**: `rounded-lg` (`8px`–`10px`).
- **Status Badges, Sample Prompt Chips & Avatars**: `rounded-full` (`9999px`).

## Components

All components reuse primitives from `src/components/ui/` and icons from `lucide-react`:

- **KPI Summary Cards (`src/components/dashboard/KpiCards.tsx`)**:
  - Four cards: `Total Customers` (`Users`), `Outstanding Udhaar` (`Wallet`, amber value when `> 0`), `Payments Received` (`ArrowDownLeft`, emerald value with recovery % subtext), and `Total Credit Given` (`ArrowUpRight`).
  - Each card features an uppercase label, top-right `size-8` tinted icon container, `24px` tabular PKR figure, and contextual subtext.
- **Financial Charts & Recent Ledger Tables (`LedgerCharts.tsx`, `OutstandingBalancesCard.tsx`, `RecentTransactionsCard.tsx`)**:
  - Grouped daily bar chart comparing `credit_given` (amber) vs. `payment_received` (emerald) with hover tooltips showing exact `PKR` values.
  - Horizontal progress bars for top 5 customers with outstanding balances.
  - Recent transactions table (`Table`, `TableHeader`, `TableRow`, `TableCell`) with `Udhaar` (`warning` badge) and `Payment` (`success` badge) indicators and right-aligned tabular amounts.
- **Khata Agent Input & Proposal Review (`src/pages/AgentPage.tsx`)**:
  - Prominent `Card` with `border-primary/20`, `Sparkles` icon, `Approval-First Workflow` badge, 3-row `Textarea` supporting Roman Urdu/English, clickable quick-sample chips, and `Send to Agent` submit button with `Loader2` spinner.
  - Filterable Proposal Queue (`Pending`, `Approved`, `Rejected`, `All` pill buttons with counts).
  - Pending proposal cards highlight with `border-amber-200 bg-amber-50/30`, quote the original `source_input`, list each resolved customer entry with direction icon and PKR amount, and present `Approve & Record` (primary) and `Reject` (`destructive-soft`) buttons.
- **Customer Management (`src/pages/CustomersPage.tsx`)**:
  - Search `Input` with leading `Search` icon, `Active` / `Archived` filter tabs with counts, and `Add Customer` primary CTA.
  - Customer rows display initials avatar, name, live PKR balance badge (`Udhaar`, `Advance`, or `Settled`), formatted `92XXXXXXXXXX` phone (`Phone` icon), creation date, and `Edit` / `Archive` / `Restore` actions.
  - Add/Edit and Archive Confirmation workflows use accessible `Dialog` modals rather than browser `window.confirm` prompts.
- **Loading, Empty & Error States**:
  - **Loading**: `Skeleton` placeholders matching card, chart, and list row dimensions (`KpiCards`, `AgentPage`, `CustomersPage`).
  - **Empty**: Dashed-border containers (`border-dashed`) with centered `size-8` muted Lucide icons, clear explanation, and next-step CTA where applicable.
  - **Errors**: `Alert` (`variant="destructive"`) with `AlertCircle` icon, concise error message, and `Retry` button on dashboard fetch failures; transient action feedback via `sonner` toasts.

## Do's and Don'ts

- **Do** format every currency figure with `formatPKR()` and `.tabular-nums` so `PKR` columns align vertically.
- **Do** keep `Approve & Record` and `Reject` actions visually distinct and require explicit user confirmation on pending proposals before writing to `ledger_entries`.
- **Do** preserve `92XXXXXXXXXX` phone formatting and soft-archive semantics (`archived_at`) so customer ledger history is never lost.
- **Don't** replace real Supabase / Edge Function data with mock statistics or bypass JWT/RLS checks.
- **Don't** mix sharp corners with `rounded-xl` cards or introduce heavy drop shadows that clutter dense financial tables.
- **Don't** use red (`--destructive`) for outstanding *udhaar* receivables; reserve red for rejections, archives, and errors, and use amber for receivable balances.
