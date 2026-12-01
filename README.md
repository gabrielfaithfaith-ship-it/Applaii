# Applaii

Applaii is an account-free AI career tool. A first-time visitor can upload a CV, receive a grounded analysis, ask follow-up questions, compare a job description, generate a cover letter and get career guidance. Every result has a visible copy action, and reports and letters can be downloaded as text.

There is no login, dashboard, checkout, saved profile or “contact us to unlock” gate. There are no sample reports, simulated scores or fallback answers: without a configured AI provider the tools fail visibly instead of inventing output.

## Configuration boundary

`OPENAI_API_KEY` is required for every AI tool. The key is read only in server-side route handlers and is never exposed to the browser. Without it, the API returns `503 unconfigured` and no document is stored.

Temporary state uses a filesystem store outside `public/`:

- Random session token in an HttpOnly cookie; only its SHA-256 hash is stored.
- Session data expires after six hours and is deleted on expiry or reset.
- Uploaded files are written outside the public site with restrictive permissions and are never served directly.
- Per-session usage limits and idempotent request IDs are enforced server-side.
- Cross-origin mutation checks and strict input/output validation are applied to every AI endpoint.

The filesystem adapter is suitable for a single application instance. A multi-instance deployment needs a shared private store with the same TTL and isolation guarantees.

## Local setup

Requirements: Node.js 20+ and npm.

```bash
cd applaii
npm install
cp .env.example .env.local
# Add OPENAI_API_KEY to .env.local
npm run dev
```

Then open `http://localhost:3000/free`.

### Environment

| Variable | Required | Purpose |
| --- | --- | --- |
| `OPENAI_API_KEY` | Yes | Server-side calls to the AI provider. |
| `OPENAI_MODEL` | No | Model override; defaults to `gpt-4o-mini`. |
| `APPLAII_DATA_DIR` | No | Private directory for session state and uploads. Defaults to OS temp. |
| `NEXT_PUBLIC_SITE_URL` | No | Public origin for metadata and sitemap URLs. |
| `NEXT_PUBLIC_CONTACT_EMAIL` | No | Enables the optional contact-page email action; free tools need no contact. |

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
- `src/lib/anonymous/` — session cookies, filesystem storage, usage limits and shared types.
- `src/lib/ai/` — provider client, prompts, strict schemas, grounding checks and SSE framing.
- `src/lib/resume/text.ts` — PDF/DOCX validation and text extraction.
- `src/lib/result-text.ts` — plain-text formatting for copy and download.
- `src/lib/site.ts` — marketing and navigation copy.

Verification results and current limitations are recorded in `BUILD_STATUS.md`.
