# Airport Security Queue UI

A mobile-friendly React app for estimating airport security wait times at major U.S. and international airports. Users can search for an airport and see a blended wait estimate backed by source cards.

## Features

- Searchable airport selector with U.S. and international airports
- Includes Raleigh-Durham International Airport (RDU)
- Responsive layout for phone, tablet, and desktop screens
- Wait-time estimate based on sourced passenger-volume data, terminal metadata, airport profile, and time-of-day weighting
- Separate historical and user-reported wait estimates
- Simple airport search, per-airport terminal tuning, traveler wait reports, and source cards for the data behind each estimate

## Data Model

Airport data lives in `src/data.ts`. Each airport includes:

- Airport code, name, city, country, and region
- Terminal list
- Baseline security wait used by the estimator model
- Annual passenger volume and derived average daily volume
- Data year, source name, and source URL
- Traffic profile used to tune the wait-time model

The current app uses curated local airport records with sourced public passenger-traffic data. Real-time checkpoint wait times are not consistently published across U.S. and international airports, so the app treats security waits as estimates derived from real traffic data, airport profile, terminal coverage, current time of day, and optional traveler-submitted reports stored in the browser. User reports include timestamps, expire after 4 hours, and expired reports are excluded from the user-data estimate.

## Data Sources

The airport records reference public airport traffic sources such as:

- ACI-style 2024 busiest airport passenger traffic rankings
- Port Authority airport statistics for JFK
- SFO published air traffic statistics
- RDU Airport Authority passenger traffic reporting
- Airport operator statistics for airports such as Changi and Sydney where available

Each airport record includes its own `dataSourceUrl` in `src/data.ts`.

## Getting Started

Install dependencies:

```bash
npm install
```

Start the development server:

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
