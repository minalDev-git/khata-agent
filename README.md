# Khata Agent

**An AI-powered udhaar and customer-ledger assistant for Pakistani
shops.**

Khata Agent helps shop owners manage customer records, track credit
sales and payments, understand outstanding balances, and prepare payment
reminders using natural language. Instead of navigating forms for every
task, an owner can describe a transaction or ask a question in everyday
language, including Roman Urdu.

The AI assistant prepares transaction proposals for review. **A
transaction is not added to the ledger until the shop owner approves
it.** Payment reminders are drafts only; Khata Agent does not send
WhatsApp messages.

> **Live application:** Add your deployed website URL here.
https://khata-agent-five.vercel.app/
---

## Contents

- [Key features](#key-features)
- [How the AI assistant works](#how-the-ai-assistant-works)
- [Technology stack](#technology-stack)
- [Getting started](#getting-started)
- [Environment variables](#environment-variables)
- [Running the application locally](#running-the-application-locally)
- [Production deployment](#production-deployment)
- [Useful commands](#useful-commands)
- [Project structure](#project-structure)
- [Security and data integrity](#security-and-data-integrity)
- [Current scope](#current-scope)
- [License](#license)

## Key features

### 1. Shop account and authentication

- Owners sign in using Supabase Authentication.
- Each owner manages their shop and its customer and ledger data.
- The application uses the authenticated user's shop context when
  accessing shop data.

### 2. Customer management

- Create and update customer profiles, including names, phone numbers,
  and notes.
- Keep useful notes about customer payment habits.
- View customer balances and transaction history.
- Archive customers and restore archived records.
- Match everyday customer mentions to saved records. For example, a
  request mentioning **"Faisal bhai"** can resolve to a saved customer
  named **"Faisal Store."**
- Ask the owner to clarify when a customer name is missing, unknown,
  or ambiguous rather than silently choosing the wrong record.

### 3. Natural-language transaction preparation

Owners can describe transactions in everyday language, including English
and Roman Urdu. For example:

> "Faisal bhai ne atte ke 2 bags udhaar par liye, Rs. 4,500 ke."

The AI extraction workflow identifies the information needed for a
proposed ledger entry, such as:

- Customer
- Transaction type (credit given or payment received)
- Amount
- Description
- Transaction date, when provided

The extracted customer mention is matched against the shop's customer
directory. The proposal uses the matched customer record rather than
creating a new customer automatically.

### 4. Owner approval before ledger updates

Khata Agent follows an approval-first workflow:

1.  The owner describes a transaction.
2.  The AI extracts and validates the transaction details.
3.  The application prepares a pending proposal.
4.  The owner reviews the customer, amount, transaction type, and
    description.
5.  The ledger is updated only after the owner approves the proposal.

Rejecting a proposal prevents it from being recorded. Preparing a
proposal does not itself change the ledger.

### 5. Customer balances and payment insights

The assistant can answer questions about shop records, including:

- A specific customer's current balance and transaction history.
- Which customers still have outstanding udhaar.
- Which customers have made recorded payments.
- Whether a customer's balance is still outstanding, settled, or in
  advance.

Balances are retrieved from the application's database rather than
guessed by the language model.

### 6. Customer-aware payment reminder drafts

The assistant can prepare a payment reminder for a specific customer.

Before drafting, it retrieves the customer's saved record, current
balance, transaction history, and notes. It uses the notes to guide the
wording:

- **Good payment history:** warm, friendly, and thankful.
- **Instalments or partial payments:** lightly playful and teasing,
  while remaining respectful.
- **Repeated broken promises or long-overdue balances:** clear, firm,
  and respectful.
- **No relevant notes:** polite, gentle, and direct.

The assistant should not imply that money is owed when the customer has
a zero or negative balance. For example, a customer with an advance
balance should not receive an outstanding-payment reminder.

**Reminders are drafts only.** The shop owner reviews and sends the
message themselves. Khata Agent does not send WhatsApp messages.

### 7. Shop dashboard

The dashboard brings important shop information together, including
outstanding amounts, payment totals, recent transactions, and balance
trends.

---

## How the AI assistant works

At a high level, the application separates AI interpretation from
database operations:

1.  **Request classification:** The incoming request is classified into
    an intent, such as customer lookup, balance query, ledger entry, or
    reminder.
2.  **AI processing:** Gemini interprets the request or extracts
    transaction details. LangGraph coordinates the relevant workflow.
3.  **Customer and data lookup:** Backend tools retrieve records for the
    authenticated shop and match customer mentions against its
    directory.
4.  **Validation and response:** Transaction details are validated
    before a proposal is created. Read-only questions and reminder
    requests use database-backed tools to obtain current information.
5.  **Owner control:** Ledger proposals require explicit approval.
    Reminder text remains a draft for the owner to send.

The conversational assistant is read-only with respect to ledger
records. Transaction recording follows the separate proposal and
approval workflow.

---

## Technology stack

Area Technologies

---

Frontend React, TypeScript, Vite
UI Tailwind CSS, shadcn/ui
Backend and database Supabase, PostgreSQL
Authentication Supabase Auth
Server-side logic Supabase Edge Functions (Deno)
AI model Google Gemini
Agent orchestration LangGraph, LangChain
Validation Zod

---

## Getting started

### Prerequisites

Install or prepare the following:

- **Node.js:** 20.19+ or 22.12+ (see the [Vite
  guide](https://vite.dev/guide/)).
- **Docker:** required for the local Supabase stack.
- **Google Gemini API key:** used by the Edge Function.
- **Supabase CLI:** the commands below use `npx supabase`, which runs
  the project CLI through npm.

### 1. Clone the repository

```bash
git clone <repository-url>
cd khata-agent
```

Replace `<repository-url>` with the URL of your Git repository.

### 2. Install dependencies

```bash
npm install
```

### 3. Configure frontend environment variables

Create the local environment file:

```bash
cp .env.example .env.local
```

Set the following values in `.env.local`:

```env
VITE_SUPABASE_URL=your_supabase_project_url
VITE_SUPABASE_PUBLISHABLE_KEY=your_supabase_publishable_key
```

For local development, use the API URL and publishable/anon key printed
by `npx supabase start`.

### 4. Start the local Supabase stack

Make sure Docker is running, then execute:

```bash
npx supabase start
```

The local stack starts the Supabase services used by the project. Apply
the repository's migrations to the local database if they have not
already been applied:

```bash
npx supabase migration up
```

For more information, see the [Supabase local development
guide](https://supabase.com/docs/guides/local-development/cli/getting-started).

### 5. Configure the Gemini API key

Create `supabase/functions/.env` and add:

```env
GEMINI_API_KEY=your_gemini_api_key
```

Keep this key on the server side. Do not put it in a `VITE_` variable or
expose it in frontend code.

### 6. Serve the Edge Function

In one terminal, run:

```bash
npx supabase functions serve khata-agent
```

Keep this process running while developing locally.

### 7. Start the frontend

In another terminal, run:

```bash
npm run dev
```

Open the local URL printed by Vite. Register or sign in, then complete
the shop setup in the application.

---

## Environment variables

---

Variable Where it is used Purpose

---

`VITE_SUPABASE_URL` Frontend Supabase project/API
URL

`VITE_SUPABASE_PUBLISHABLE_KEY` Frontend Public client key used
by the Supabase client

`GEMINI_API_KEY` Edge Function only Authenticates
server-side requests to
Google Gemini

---

Do not commit `.env`, `.env.local`, `supabase/functions/.env`, or any
file containing real credentials. Keep server secrets in Supabase Edge
Function secrets for production.

---

## Production deployment

A typical deployment involves the following steps:

1.  Create or select the production Supabase project.
2.  Configure `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` in
    the frontend hosting provider.
3.  Set `GEMINI_API_KEY` as a Supabase Edge Function secret.
4.  Apply the project's database migrations to the production database.
5.  Deploy the `khata-agent` Edge Function.
6.  Build and deploy the frontend using the hosting provider.

Example Supabase CLI commands:

```bash
# Link the local project to your Supabase project
npx supabase link --project-ref YOUR_PROJECT_REF

# Apply database migrations
npx supabase db push

# Set the server-side Gemini secret
npx supabase secrets set GEMINI_API_KEY=your_gemini_api_key

# Deploy the agent function
npx supabase functions deploy khata-agent
```

Build the frontend for production with:

```bash
npm run build
```

Configure the production frontend environment variables in your hosting
provider before building or deploying. Never place the Gemini API key in
the frontend environment.

---

## Useful commands

```bash
npm run dev        # Start the Vite development server
npm run build      # Type-check and build the frontend
npm run lint       # Run ESLint

npx supabase start                         # Start local Supabase services
npx supabase status                        # Show local service URLs and keys
npx supabase functions serve khata-agent   # Serve the Edge Function locally
npx supabase migration up                   # Apply pending migrations locally
npx supabase db push                        # Apply migrations to the linked project
```

---

## Project structure

```text
khata-agent/
├── src/
│   ├── components/          # React UI components and application pages
│   ├── lib/                 # Supabase client and frontend helpers
│   └── ...                  # App entry points, styles, and other frontend code
├── supabase/
│   ├── functions/
│   │   └── khata-agent/
│   │       ├── database.ts  # Shop-scoped customer and ledger data access
│   │       ├── graph.ts     # LangGraph workflows and Gemini integration
│   │       ├── index.ts     # Edge Function request routing
│   │       ├── prompts.ts   # AI system and workflow prompts
│   │       ├── schemas.ts   # Zod input and output schemas
│   │       └── tools.ts     # Database tools exposed to the agent
│   └── migrations/          # Database schema, RLS policies, and SQL functions
├── .env.example             # Example frontend environment configuration
├── package.json
└── README.md
```

Some supporting files and directories may be omitted from this overview.

---

## Security and data integrity

Khata Agent is designed to keep shop data scoped and ledger changes
controlled:

- **Authentication:** requests to the agent run in the context of an
  authenticated user.
- **Shop isolation:** database access is scoped to the authenticated
  owner's shop.
- **Row Level Security (RLS):** database policies help restrict access
  to authorized shop data.
- **Server-side secrets:** the Gemini API key belongs in Edge Function
  secrets, not the browser.
- **Approval-first ledger workflow:** extracted transactions are
  stored as pending proposals and require owner approval before ledger
  insertion.
- **Read-only conversational tools:** the general conversational agent
  does not receive the ledger-writing tool.
- **Reminder safety:** reminders are drafts; the application does not
  send messages on the owner's behalf.

Never commit service-role keys, database passwords, access tokens, or
other secrets to the repository.

---

## Current scope

Khata Agent currently focuses on customer records, udhaar and payment
tracking, natural-language transaction preparation, database-backed
balance queries, and customer-aware reminder drafting.

It does not automatically send WhatsApp reminders, and AI-generated
transaction details are not written to the ledger without owner
approval.

---

## License

No license has been specified yet. Add a `LICENSE` file and update this
section when a license is selected.
