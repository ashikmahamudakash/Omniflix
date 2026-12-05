# Omniflix

Pre-rendered SPA for movie/TV browsing with multi-source data aggregation.

## Features

- **Multi-source data**: TMDB (primary), OMDb (fallback), Watchmode (Live TV), Jikan/AniList (anime)
- **Pre-rendered SEO pages**: Fast initial load, search engine friendly
- **Internationalization**: 7 languages (EN, ES, HI, BN, JA, KO, plus Bengali font support)
- **Signed cookies**: HMAC-SHA256 session management
- **CSP headers**: Content Security Policy (report-only by default)
- **Rate limiting**: Per-IP limits on auth and API endpoints
- **Admin panel**: Basic user/message/page management (501 for unimplemented)

## Quick Start

```bash
# Install dependencies (none required - zero-dependency runtime)
npm install

# Copy environment template and configure
cp .env.example .env
# Edit .env with your API keys

# Start development server
npm run dev
```

## Environment Variables

| Variable | Required | Description |
|----------|----------|-------------|
| `TMDB_API_KEY` | Recommended | Primary movie/TV data source |
| `OMDB_API_KEY` | Fallback | Used when TMDB key not configured |
| `WATCHMODE_API_KEY` | Live TV | Required for live TV channels |
| `ANILIST_CLIENT_ID` | Anime | AniList OAuth for anime fallback |
| `ANILIST_CLIENT_SECRET` | Anime | AniList OAuth secret |
| `SUPABASE_URL` | Optional | Supabase project URL for persistence |
| `SUPABASE_ANON_KEY` | Optional | Supabase anon key |
| `ADMIN_EMAIL` | Admin | Admin panel email |
| `ADMIN_PASSWORD` | Admin | Admin panel password |
| `SESSION_SECRET` | Production | Cookie signing secret (auto-generated in dev) |
| `PORT` | Optional | Server port (default: 8080) |
| `HOST` | Optional | Server host (default: 127.0.0.1, use 0.0.0.0 for prod) |
| `NODE_ENV` | Optional | Environment (development/production) |
| `STORAGE` | Optional | Storage driver: `file` or `supabase` (default: file) |
| `CSP_ENFORCE` | Optional | Set to `true` to enforce CSP (default: report-only) |

## Deployment

### Render (Free Tier)

1. Connect GitHub repo to Render
2. Create new Web Service
3. Build command: `npm ci`
4. Start command: `npm start`
5. Add environment variables from `.env.example`
6. **Important**: Free tier has no persistent disk - use `STORAGE=supabase` or deploy to Fly.io

### Fly.io (Free Persistent Volume)

```bash
fly auth login
fly launch --no-deploy
fly volumes create omniflix_data --size 1 --region iad
fly secrets set TMDB_API_KEY=... OMDB_API_KEY=... WATCHMODE_API_KEY=... \
  ADMIN_EMAIL=... ADMIN_PASSWORD=... ANILIST_CLIENT_ID=... ANILIST_CLIENT_SECRET=... \
  SESSION_SECRET=$(node -e "console.log(require('crypto').randomBytes(24).toString('hex'))")
fly deploy
```

### Docker

```bash
docker build -t omniflix .
docker run -d \
  -p 8080:8080 \
  -e TMDB_API_KEY=... \
  -e OMDB_API_KEY=... \
  -e HOST=0.0.0.0 \
  -v omniflix_data:/app/.data \
  omniflix
```

## API Endpoints

- `GET /api/health` - Health check
- `GET /api/trending` - Trending movies, TV, anime
- `GET /api/tmdb` - TMDB proxy
- `GET /api/omdb` - OMDb proxy
- `GET /api/jikan` - Jikan/AniList anime proxy
- `GET /api/watchmode` - Watchmode Live TV proxy
- `GET /api/studios` - Studio listings
- `POST /api/contact` - Contact form
- `POST /api/user/register` - User registration
- `POST /api/user/login` - User login
- `POST /api/user/logout` - User logout
- `GET /api/user/me` - Current user
- `POST /api/admin/login` - Admin login
- `GET /api/admin/messages` - Admin: messages
- `GET /api/admin/pages` - Admin: pages

## Project Structure

```
├── server.mjs           # Main server (all routes)
├── storage.mjs          # Storage abstraction (file/Supabase)
├── pages/               # Pre-rendered HTML for SEO
├── public/              # Client assets (JS, CSS, locales)
├── scripts/
│   ├── audit.mjs        # Locale parity, duplicate IDs, i18n
│   └── check-assets.mjs # Asset existence verification
├── .dockerignore
├── .env.example
├── .gitignore
├── AGENTS.md
├── docker-entrypoint.sh
├── Dockerfile
├── fly.toml
├── generate-sitemap.mjs
├── index.html
├── manifest.webmanifest
├── package.json
├── package-lock.json
├── README.md
├── render.yaml
├── server.mjs
├── storage.mjs
├── sw.js
└── vite.svg
```

## Development

```bash
# Run tests
npm test

# Generate sitemap
npm run sitemap
```

## License

MIT