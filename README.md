# Google Maps AI

Google Maps AI is a travel planning web app that combines an editorial destination experience with Gemini-powered trip planning, live Google Maps exploration, and multi-modal travel search.

## Features

- AI travel concierge for detailed itineraries and follow-up questions
- Google Maps grounding for relevant places and review snippets
- Google Maps directions for driving, walking, and transit
- Nearby place discovery and destination autocomplete
- Flight, bus, train, and hotel research with official booking links
- Accommodation search powered by the Google Places API
- Saved trips and booking references stored in browser local storage
- Traveller profile preferences stored locally
- Responsive luxury/editorial interface

## Technology

- React 19 and TypeScript
- Vite 8
- Tailwind CSS 4
- Express
- Gemini Interactions API through `@google/genai`
- Google Maps JavaScript API and Places API through `@vis.gl/react-google-maps`
- Lucide React

## Prerequisites

- Node.js 20 or later
- A Gemini API key
- A Google Maps Platform API key with the required Maps JavaScript, Places, and Directions services enabled
- Billing and quotas configured for the Google services used by the app

## Environment Variables

Copy `.env.example` to `.env`:

```bash
cp .env.example .env
```

| Variable | Required | Purpose |
| --- | --- | --- |
| `GEMINI_API_KEY` | Yes | Enables Gemini AI concierge and travel search on the server |
| `VITE_GOOGLE_MAPS_API_KEY` | Yes for Maps features | Provides client-side Google Maps, Places, autocomplete, and route functionality |
| `PORT` | No | Express server port; defaults to `3000` |
| `APP_URL` | No | Public app URL metadata for hosting integrations |

Keep `GEMINI_API_KEY` on the server. Never prefix it with `VITE_`.

## Local Development

Using npm:

```bash
npm install
npm run dev
```

Using Bun:

```bash
bun install
bun run dev
```

Open `http://localhost:3000`.

The development server runs Vite middleware inside Express and exposes these API routes:

- `GET /api/health`
- `POST /api/concierge/plan`
- `POST /api/travel/search`

## Production

Build the client and run the Express server in production mode:

```bash
npm run build
NODE_ENV=production npm run start
```

The server serves the generated `dist` directory and listens on `0.0.0.0:3000` by default.

## Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the Express and Vite development server |
| `npm run build` | Create the production Vite build in `dist` |
| `npm run start` | Start the server |
| `npm run preview` | Preview the built Vite app |
| `npm run lint` | Run TypeScript type checking |
| `npm run clean` | Remove generated build output |

## API Behavior

The travel concierge and search endpoints use Gemini grounding when the current API quota allows it.

- Google Maps grounding returns relevant place links and review snippets.
- Google Search grounding supplies web sources for travel research.
- If grounding is unavailable or quota is exhausted, the app falls back to ungrounded Gemini guidance and clearly labels that live information could not be verified.

AI-generated plans and travel estimates are informational. The app does not confirm reservations or seat, room, route, price, or availability inventory.

## Data Storage

Saved trips and traveller profile settings are stored in browser `localStorage` under:

- `google_maps_ai_saved_trips_v1`
- `google_maps_ai_profile_v1`

No trip or profile data is written to a database by the current implementation.
