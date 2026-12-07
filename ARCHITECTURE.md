# Architecture

- Next.js (App Router) + TypeScript on Vercel.
- Supabase Postgres for leads, tasks, reports, approvals, messages, settings.
- Agents are functions: (task) -> { result, report }. Task queue table + worker (cron).
- WhatsApp behind adapter interface; LLM behind provider interface (Gemini default).
- DRY_RUN defaults true; STOP ALL switch halts everything.

See README for setup.
