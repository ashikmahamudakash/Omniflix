# AGENTS.md — Omniflix Development Guidelines

## Project Overview

Omniflix is a pre-rendered SPA for movie/TV browsing with multi-source data aggregation. Single-file server (`server.mjs`) + storage abstraction (`storage.mjs`).

## Architecture

- **server.mjs** — All HTTP handling, API routes, session management, CSP, rate limiting
- **storage.mjs** — Driver pattern: `file` (JSON in `.data/`) or `supabase` (REST)
- **pages/** — Pre-rendered HTML for SEO routes
- **public/** — Client JS, CSS, locales, static assets
- **scripts/** — Build-time checks (`audit.mjs`, `check-assets.mjs`)

## Key Invariants

1. **No secrets in code** — `.env` parsed at startup, never logged
2. **Signed cookies** — `pfx_sid` and `pfx_admin` use HMAC-SHA256 with `SESSION_SECRET`
3. **CSP report-only by default** — Set `CSP_ENFORCE=true` to enforce
4. **Admin endpoints return 501** for unimplemented features (not fake 200)
5. **Login failures return 401** with generic message (no user enumeration)
6. **Storage driver selected by `STORAGE` env** — defaults to `file`
7. **Anime proxy falls back to AniList** — `jikanGet()` always returns the Jikan response shape; when Jikan times out or returns 5xx, AniList answers and unsupported endpoints (producer/studio ids) degrade to empty instead of errors

## Development Workflow

```bash
# After any change
npm test

# Test includes:
# - node --check server.mjs  (syntax)
# - node scripts/audit.mjs   (locale parity, duplicate DOM IDs, i18n keys)
# - node scripts/check-assets.mjs (referenced assets exist)
```

## Code Conventions

- **ESM only** — `import`/`export`, no `require`
- **No new dependencies** without explicit approval
- **Minimal edits** — surgical patches, preserve mojibake characters (`â„â„...`)
- **Windows/PowerShell compatible** — no `head`, `grep`, `||` in shell commands
- **Node v26** — modern globals available (`crypto`, `fetch`, etc.)

## Session Management

```javascript
// Session creation (in handleUser/handleAdmin)
const sid = crypto.randomBytes(24).toString('hex');
sessions.set(sid, { user, expires: Date.now() + 7 * 86400 * 1000 });
setCookie(res, 'pfx_sid', sid, 7 * 86400);  // signValue() called internally

// Session verification (in parseCookies -> currentUser)
const sid = parseCookies(req).pfx_sid;  // verifyValue() called internally
const session = sessions.get(sid);
```

## Adding New API Routes

1. Add route in `handleRequest` switch or appropriate handler
2. Use `readJson(req, res)` for POST bodies
3. Use `sendJson(req, res, status, payload)` for responses
4. Check auth with `currentUser(req)` or `currentAdmin(req)`
5. Rate limit with `isRateLimited(map, ip, max, window)`
6. Return 501 for admin endpoints not yet implemented

## Storage Operations

```javascript
// Always use storage.mjs exports
import { readUsers, writeUsers, readMessages, writeMessages, readPages, writePages } from './storage.mjs';

const users = await readUsers();
await writeUsers(users);
```

## Testing Checklist

Before committing:
- [ ] `npm test` passes
- [ ] No `.env` values logged or committed
- [ ] New endpoints have 401/501/429 responses as appropriate
- [ ] CSP headers present on HTML responses
- [ ] New static assets referenced in HTML are in `public/`

## Deployment Notes

- **Render**: Uses `render.yaml`; persistent disk at `.data/` requires a paid instance (free tier is ephemeral — use `STORAGE=supabase` or Fly.io)
- **Fly.io**: Uses `fly.toml` + a volume mounted at `/app/.data`; volume is free up to 3 GB
- **Docker**: `Dockerfile` uses Node 18 Alpine, non-root user, `dumb-init`
- **Health check**: `GET /api/health` returns `{ ok, uptime, version, storage }`
- **Port**: 8080 (configured via `PORT` env)
- **Host**: set `HOST=0.0.0.0` on Render/Fly/Docker; default `127.0.0.1` is local-only

## File Reference

| File | Purpose |
|------|---------|
| `server.mjs` | Main server, all routes |
| `storage.mjs` | Storage drivers (file/Supabase) |
| `scripts/audit.mjs` | Locale parity, duplicate IDs, i18n |
| `scripts/check-assets.mjs` | Asset existence verification |
| `.env.example` | Environment template |
| `render.yaml` | Render deployment config |
| `fly.toml` | Fly.io deployment config |
| `Dockerfile` | Container build |
| `docker-entrypoint.sh` | Fixes volume ownership, then drops to non-root |
| `.dockerignore` | Docker ignore patterns |
| `README.md` | User-facing documentation |

## Common Tasks

### Add a new page
1. Create `pages/new-page.html`
2. Add to `SEO_ROUTES` in `server.mjs`
3. Run `npm test` (check-assets will verify)

### Add a new API endpoint
1. Add handler in appropriate `handle*` function
2. Use storage.mjs for data
3. Return proper status codes (401, 404, 429, 501)
4. Run `npm test`

### Switch to Supabase storage
1. Set `STORAGE=supabase`
2. Set `SUPABASE_URL` and `SUPABASE_ANON_KEY`
3. Create tables: `users`, `messages`, `pages`
4. Deploy

## Security Checklist

- [ ] `SESSION_SECRET` set in production (auto-exit if missing)
- [ ] Cookies: `HttpOnly`, `SameSite=Lax`, `Secure` in prod
- [ ] Rate limiting on auth endpoints
- [ ] Timing-safe comparison for passwords/secrets
- [ ] CSP report-only (or enforced)
- [ ] No SQL injection (parameterized or JSON file ops)
- [ ] Path traversal protection in static file serving