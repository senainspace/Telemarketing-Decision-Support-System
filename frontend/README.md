# Frontend

React 18 + Vite + TypeScript + Tailwind CSS, with React Router, TanStack Query, Recharts and react-i18next.

```bash
npm install
npm run dev      # http://localhost:5173
npm run build
```

After changing `tailwind.config.js`, restart `npm run dev` so the new tokens are picked up.

## Sign-in and roles

Signing in needs the server, which is not in this repository.
The session (token, id, name, role) is kept in `localStorage` by `src/auth/AuthContext.tsx`.

| Route | Page | Agent | Manager | Admin |
|---|---|:-:|:-:|:-:|
| `/login` | Sign in | ✓ | ✓ | ✓ |
| `/queue` | Call Queue: Next lead workspace, customer card, outcome form, lead lists | ✓ | | |
| `/monitor` | Queue Monitor: queue counts, calls by agent, lead table with assign / unlock | | ✓ | ✓ |
| `/callbacks` | Callbacks: the agent's callbacks, due ones in red, Call now | ✓ | | |
| `/me` | My Performance: today / this week vs. team average, channel conversion, last 100 calls | ✓ | | |
| `/team` | Team Performance: per-agent calls, sales, conversion, callbacks, no-answer rate, average score | | ✓ | ✓ |
| `/overview` | Overview: warehouse KPIs (source historical / app / all), year → quarter → month drill-down, breakdowns, top segments | | ✓ | ✓ |
| `/planner` | Campaign Planner: how many leads are worth calling, from the value of a sale and the cost of a call; model order against random order | | ✓ | ✓ |
| `/bi` | BI Assistant: questions answered with a table, a chart and the SQL | | ✓ | ✓ |
| `/pipeline` | Data Pipeline: Run ETL with live log, data quality checks | | | ✓ |

Routes, menu groups and role rules are defined once in `src/auth/routes.ts`. Signed-out users are sent to `/login`; a page outside the user's role redirects to the role's home page (`/queue` for agents, `/overview` for managers and the admin).

Deep link: `/bi?q=...` asks a question on load. Ctrl+K opens the command palette (pages and lead search).

## API

Every request goes through `src/api/client.ts` (with `Authorization: Bearer <token>`); DTOs are in `src/api/types.ts`.

Every number, chart, list and notification comes from the API: the warehouse or what users do in the app. There is no offline or sample data; when a request fails, the card shows "Could not load data" with a Retry button.

`VITE_API_URL` (default `http://localhost:5080/api`) points to the backend; the API must allow the frontend origin in CORS.

## Texts

All UI text is in `src/locales/en.json` and used through `t()`. To add a language, create `src/locales/<lang>.json` with the same keys and register it in `src/i18n.ts`.

## Design tokens

Colors are CSS variables in `src/index.css` (`:root` light, `.dark` dark) and Tailwind colors point to them (`tailwind.config.js`), together with the type scale, radii and spacing. The menu and the right panel are resizable; their limits are in `src/layout/RightPanelContext.tsx`.
