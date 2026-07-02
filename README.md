# Airport Security Queue UI

A mobile-friendly React app for estimating airport security wait times at major U.S. and international airports. Users can search for an airport and see a blended wait estimate backed by source cards.

## Features

- Searchable airport selector with U.S. and international airports
- Includes Raleigh-Durham International Airport (RDU)
- Responsive layout for phone, tablet, and desktop screens
- API-backed wait estimates based on sourced passenger-volume data, terminal metadata, airport profile, and time-of-day weighting
- Separate General and TSA PreCheck traveler-report estimates
- Queue-specific traveler submissions with four-hour expiration and a one-minute submission cooldown
- Simple airport search, per-airport terminal tuning, traveler wait reports, and source cards for the data behind each estimate

## Backend integration

The UI uses the sibling `airport-security-api` as its source of truth for:

- Airport and terminal metadata
- Historical and traveler estimates
- Active traveler reports
- Report validation, persistence, expiration, and cooldown enforcement

The browser keeps only a stable anonymous reporter ID in local storage. Wait reports and calculations live in the API.

Development defaults to `http://localhost:8080/api/v1`. Production uses `.env.production` and expects the API to be reverse-proxied through the UI domain at `/api/v1`. If the API is deployed on a separate domain, update that file before building:

```dotenv
VITE_API_BASE_URL=https://api.example.com/api/v1
```

The separate API domain must allow the deployed UI origin in its CORS configuration.

## Data Sources

The airport records returned by the API reference public traffic sources such as:

- ACI-style 2024 busiest airport passenger traffic rankings
- Port Authority airport statistics for JFK
- SFO published air traffic statistics
- RDU Airport Authority passenger traffic reporting
- Airport operator statistics for airports such as Changi and Sydney where available

Each airport response includes its source name and URL for display in the UI.

## Getting Started

Install dependencies:

```bash
npm install
```

Start `airport-security-api` from the sibling repository:

```bash
cd ../airport-security-api
./gradlew bootRun
```

Then start the UI:

```bash
npm run dev
```

Build for production:

```bash
npm run build
```

Preview the production build:

```bash
npm run preview
```

## Tech Stack

- React
- TypeScript
- Vite
- lucide-react icons
