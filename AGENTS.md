# Coding guidelines

Follow these conventions when writing or editing Python in this repo:

- You treat **code as a liability**: **less is more.**
- Follow the PEP8 style guide.
- Use f-strings for formatting instead of `%`-formatting, `.format()`, or string concatenation.
- No unnecessary abstractions. Write direct, readable, and maintenable code. Don't add layers, wrappers, or indirection unless it genuinely reduces duplication or complexity.
- Follow the codebase's style, Match the existing writing and architecture style of the surrounding code (module layout, naming, docstring style, error handling, etc). When in doubt, mirror how nearby modules are written.
- Always write type hints and a concise (ideally one-line) docstring when defining a function.
- When writing code, **leave a concise comment if and only if it describes the code block's high level idea**. Avoid unnecessary comments. 
- **Avoid huge functions**. Instead break them into smaller, more maintenable functions, but be careful to not overdo it. 
- Variable and function names should be verbose and ideally contain a verb (e.g. get, ceate, is, etc).
- **No Redundancy**. Check if there is a similar function/class/constant somewhere in the codebase (e.g. in lib/) before writting a new one. 

# Codebase Structure

```
backend/
├── Dockerfile                # python 3.13 + uv; PYTHONPATH=/home/backend/src
├── src/                      # import root; all importable code lives here
│   ├── api.py                # FastAPI app: the analysis endpoints
│   ├── sync.py               # /storage -> database import script
│   └── lib/
│       ├── config.py         # env-backed constants: HERO_<SITE> map, log timezone/path
│       ├── logger.py         # Logger class: coloured console output, optional rotating file
│       ├── models/
│       │   ├── api_models.py    # request/response models of the HTTP API
│       │   └── parse_models.py  # pydantic models of the Open Hand History spec
│       ├── sqlite_helper.py   # SQLiteHelper: schema, views, queries, writes, API reads
│       └── hand_parsers/
│           ├── __init__.py           # SITE_TO_PARSER_MAP: site -> parser class registry
│           ├── parent_hand_parser.py # abstract parent; shared parsing flow and helpers
│           └── pokerstars.py         # PokerStars site constants + split_hands
└── tests/
    └── samples/              # sample hand histories from other sites (no tests yet)
frontend/                     # web UI: React 19 + TypeScript + Vite + Tailwind v4
├── src/
│   ├── api/                  # types.ts (API shapes), client.ts (fetch), useApi.ts (hook)
│   ├── lib/                  # format.ts (all display formatting), filters.ts (URL filters)
│   ├── components/
│   │   ├── ui/               # reusable primitives: Card, DataTable, MoneyText, fields...
│   │   ├── layout/           # Layout (the only place with page colours) + NavBar
│   │   ├── hands/            # dashboard + hands panels and their views
│   │   ├── players/          # player page panels (stats, graph, sessions, leaks) + list
│   │   └── sites/            # SitePicker: the /sites-backed dropdown used by filters
│   ├── pages/                # one file per route; layout + the page's own summary fetch
│   ├── App.tsx               # <Routes>
│   └── main.tsx              # createRoot + BrowserRouter
├── Dockerfile                # node build stage -> nginx static stage
├── nginx.conf                # SPA fallback + /api proxy to backend:8000
└── package-lock.json         # committed: npm ci needs it
storage/                      # git-ignored; mounted at /storage
├── <site>/                   # raw hand history files, one folder per site
├── poker.sqlite              # database, created at runtime
└── logs/app.log              # rotating log file, created when SAVE_LOGS=1
docker-compose.yaml           # backend + frontend services; "dev" profile for hot reload
pyproject.toml                # dependencies + pytest config
uv.lock                       # locked dependency versions, keep in sync with pyproject.toml
.env / .env.example           # HERO_<SITE>, SAVE_LOGS, LOG_TIMEZONE; read by config.py
README.md
AGENTS.md                     # this file
```

- `parse_models.py` mirrors https://hh-specs.handhistory.org (version in `SPEC_VERSION`). Change it only together with that spec.
- A player is addressed by `(site, name)` in the API, not by the database id. The hero is the `HERO_<SITE>` player: `GET /hero/{site}` resolves them, and `PlayerSummary.is_hero` marks them.
- **All SQL lives in `sqlite_helper.py`.** `api.py` holds only HTTP concerns (routes, 404s, query validation); `SQLiteHelper` holds the connection, the schema, the writes and, under its `# ----- API -----` marker, every read the endpoints use. Never write SQL in a route: add a method to the class and call it.
- `hand_player_streets` and `hand_player_stats` are views, rebuilt on every `SQLiteHelper()` start: they turn action rows into per player numbers, so every endpoint filters the same way. The API opens its connections with `create_schema=False`; only the app lifespan and `sync.py` build the schema.
- Money is derived, never stored: `invested` comes from the action amounts (a `Raise` records the total it raises to, and the uncalled part of the biggest contribution is returned), `net` is `player_wins` minus `invested`. Anything that touches this belongs in the view, with a check that the streets still add up to `pots.amount`.
- One parser per site in `backend/src/lib/hand_parsers/`: a `ParentHandParser` subclass that provides the site's regexes/constants and `split_hands`; register it in `hand_parsers/__init__.py`'s `SITE_TO_PARSER_MAP` under the same key as its `HERO_<SITE>` env var and `storage/` folder. Site specific text handling stays in that module, anything shared goes to `parent_hand_parser.py` or `parse_models.py`.
- `storage/` holds real hand histories (git-ignored) and is mounted at `/storage`, where `SQLiteHelper` keeps `poker.sqlite` and `Logger` keeps its rotating file at `/storage/logs/app.log`.
- Use `pysqlite3` (`import pysqlite3 as sqlite3`), not the stdlib `sqlite3`.

# Timezones

Two separate things; never share a constant between them:

- **Hand history times belong to the site, not the player.** Sites print the time on *their* server clock. PokerStars shows the player's local clock first, then the real server time in brackets: `2026/11/15 13:16:47 EET [2026/11/15 6:16:47 ET]`. Always parse the bracketed `server_time` (never `local_time`) and convert it with the site's own `SERVER_TIMEZONE` class constant, defined in that site's parser module (PokerStars uses `America/New_York`, and `ZoneInfo` handles its DST). Never import an app-level timezone into a parser: that would silently shift every hand's `start_date_utc`.
- **Log times are display only.** `Logger` writes them in `config.LOG_TIMEZONE`, which defaults to `UTC` and can be overridden with the `LOG_TIMEZONE` env var. Storage/DB timestamps stay UTC (`start_date_utc`, SQLite `CURRENT_TIMESTAMP`).

# Logging

- Import `Logger` from `lib.logger` and call `.info()`, `.warning()` or `.error()`; it sets up coloured console output and, when `SAVE_LOGS=1`, a rotating file at `LOGS_FILEPATH`.
- Use it as:
`
from lib.logger import Logger

LOGGER = Logger(__name__)
`

# Running code

- **Always run Python in the container**, never with `.venv/bin/python` on the host:
  `docker compose up -d` then `docker compose exec backend python ...`
  (imports work there because the image sets `PYTHONPATH=/home/backend/src`).

# Running the API

`docker compose up -d` then `docker compose exec backend python -m uvicorn api:app --host 0.0.0.0 --port 8000`.
Port 8000 is published by `docker-compose.yaml`; `/docs` serves the generated OpenAPI UI.

# Running the frontend

- `docker compose up -d --build` builds the UI into nginx and serves it at http://localhost:3000; `/api` is proxied to `backend:8000`.
- Hot reload: `docker compose --profile dev up frontend-dev` serves it at http://localhost:5173 (Vite proxies `/api` to the backend).
- `npm run build` runs inside the image; never build on the host.

# Frontend rules

- **Pages never fetch.** A page is a `PageHeader` plus panels. Each panel owns exactly one `useApi` call and renders `Spinner` / `ErrorNotice` / one pure view; views take props only.
- **Filters live in the URL.** Read and write them through `lib/filters.ts` (`useUrlQuery`, `toApiFilters`), never component state, so links are shareable and the back button works. The one exception is the filter bar's draft: `HandFilters` holds the values being edited and writes them in one go when its button is pressed, so a request never fires per keystroke.
- Tailwind only: no `.css` files besides `index.css`, no `style={{ }}`, no CSS modules. All display formatting goes through `lib/format.ts`.
