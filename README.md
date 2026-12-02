# Applaii

Applaii is an account-free AI career tool. A first-time visitor can upload a CV, receive a grounded analysis, ask follow-up questions, compare a job description, generate a cover letter and get career guidance. Every result has a visible copy action, and reports and letters can be downloaded as text.

There is no login, dashboard, checkout, saved profile or “contact us to unlock” gate. There are no sample reports, simulated scores or fallback answers: without a configured AI provider the tools fail visibly instead of inventing output.

## Configuration boundary

`OPENAI_API_KEY`, `GEMINI_API_KEY` or `GROQ_API_KEY` is required for every AI tool. Keys are read only in server-side route handlers and are never exposed to the browser. Without one, the API returns `503 unconfigured` and no document is stored.

The provider layer speaks the OpenAI Chat Completions format. OpenAI is the default; a Gemini key alone selects Google's OpenAI-compatible endpoint and `gemini-3.5-flash-lite`; a Cloudflare token plus account ID selects Workers AI and `@cf/openai/gpt-oss-120b` on its free daily allocation; a Groq key alone selects Groq's free-tier endpoint and `openai/gpt-oss-120b`. `AI_API_KEY`, `AI_BASE_URL` and `AI_MODEL` can point the same code at another compatible provider. If a provider rejects strict JSON schemas, the client steps down to JSON mode and then to schema-in-prompt mode, and still validates the result with Zod.

Free tiers have different data policies. Google states that content sent to its free Gemini tier may be used to improve its products, while its paid tier is not. Review the provider's terms before sending personal documents.

Temporary state uses a private store outside `public/`:

- Random session token in an HttpOnly cookie; only its SHA-256 hash is stored.
- Session data expires after six hours and is deleted on expiry or reset.
- Only extracted CV text is retained; the uploaded file bytes are never stored.
- Per-session usage limits and idempotent request IDs are enforced server-side.
- Cross-origin mutation checks and strict input/output validation are applied to every AI endpoint.

Local development uses the filesystem adapter. Serverless platforms get a fresh, isolated filesystem per request, so they use a shared Redis store instead. Without Redis on Vercel every tool fails visibly with `503 unconfigured` rather than pretending to work.

## Local setup

Requirements: Node.js 20+ and npm.

```bash
cd applaii
npm install
cp .env.example .env.local
# Add OPENAI_API_KEY, GEMINI_API_KEY or GROQ_API_KEY to .env.local
npm run dev
```

Then open `http://localhost:3000/free`.

### Environment

| Variable | Required | Purpose |
| --- | --- | --- |
| `OPENAI_API_KEY` | One key | OpenAI key; uses `gpt-4o-mini` by default. |
| `GEMINI_API_KEY` | One key | Google AI Studio key; uses `gemini-3.5-flash-lite` on the free tier by default. |
| `CLOUDFLARE_API_TOKEN` + `CLOUDFLARE_ACCOUNT_ID` | One pair | Workers AI free tier; uses `@cf/openai/gpt-oss-120b` with zero data retention. |
| `GROQ_API_KEY` | One key | Groq free-tier key; uses `openai/gpt-oss-120b` automatically. |
| `AI_MODEL` / `OPENAI_MODEL` | No | Model override for the selected provider. |
| `AI_API_KEY` / `AI_BASE_URL` | No | Another OpenAI-compatible provider. |
| `APPLAII_DATA_DIR` | No | Private directory for session state when running on one machine. Defaults to OS temp. |
| `UPSTASH_REDIS_REST_URL` | Serverless | Shared session store. Injected by the Upstash Redis integration. |
| `UPSTASH_REDIS_REST_TOKEN` | Serverless | Shared session store credential. Injected by the Upstash Redis integration. |
| `KV_REST_API_URL` / `KV_REST_API_TOKEN` | Serverless | Alternative names accepted for the same shared store. |
| `NEXT_PUBLIC_SITE_URL` | No | Public origin for metadata and sitemap URLs. Set to `https://applaii.vercel.app` in production. |
| `NEXT_PUBLIC_CONTACT_EMAIL` | No | Enables the optional contact-page email action; free tools need no contact. |

## Deployment

Vercel gives every request an isolated, temporary filesystem, so a shared session store is required there.

1. Import this repository into Vercel and leave the root directory blank.
2. Add `OPENAI_API_KEY`, `GEMINI_API_KEY`, `CLOUDFLARE_API_TOKEN` + `CLOUDFLARE_ACCOUNT_ID`, or `GROQ_API_KEY`, plus `NEXT_PUBLIC_SITE_URL`, in the project's environment variables.
3. Open the project's Marketplace or Storage tab, add **Upstash Redis**, and connect it to the project. The integration injects `KV_REST_API_URL` and `KV_REST_API_TOKEN` (versions of this integration also inject `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN`); the app accepts either pair.
4. Redeploy, then open `/api/anon/state` once. It should return `200` with an empty session instead of `503 unconfigured`.

Without step 3 the site still loads, but the tools return a clear `503 unconfigured` storage error instead of losing sessions silently.


## Scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Development server |
| `npm run lint` | ESLint |
| `npm run typecheck` | TypeScript check |
| `npm test` | Unit tests |
| `npm run build` | Production build |

## Architecture

- `src/app/free/page.tsx` and `src/components/workspace/` — the visitor-facing tool workspace.
- `src/app/api/anon/` — server-only analysis, chat, reset and state endpoints.
- `src/lib/anonymous/` — session cookies, filesystem and Redis storage adapters, usage limits and shared types.
- `src/lib/ai/` — provider client, prompts, strict schemas, grounding checks and SSE framing.
- `src/lib/resume/text.ts` — PDF/DOCX validation and text extraction.
- `src/lib/result-text.ts` — plain-text formatting for copy and download.
- `src/lib/site.ts` — marketing and navigation copy.

Verification results and current limitations are recorded in `BUILD_STATUS.md`.
