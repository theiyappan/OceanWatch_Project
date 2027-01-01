# OceanWatch

A community platform for reporting and tracking ocean hazards along India's coast. People post hazards with photos, video and a location, and everyone can follow them on a live map. The app's interface uses the name **AquaSync**.

## Features

- **Hazard reports** with a category, description, location, and photos or video captured in the browser.
- **Twelve categories**, including cyclones, tsunamis, storm surges, rip currents, algal blooms and water pollution.
- **Interactive map** of reports, built with Leaflet and OpenStreetMap, with filters.
- **Analytics page** with charts of reported hazards.
- **Offline support.** Reports made without a connection are stored on the device and sent when it returns.
- **Five interface languages:** English, Tamil, Hindi, Malayalam and Telugu. Posts can also be translated.
- **Notifications and alerts**, with an admin role for sending alerts and reviewing reported posts.

## Built with

| Area | Technology |
| --- | --- |
| Frontend | React 18, TypeScript, Vite |
| UI | Tailwind CSS, shadcn/ui |
| Maps and charts | Leaflet, Recharts |
| Backend | Supabase (PostgreSQL, authentication, storage) |
| Hosting | Netlify configuration included |

## Getting started

You need Node.js 18 or later and a [Supabase](https://supabase.com) project, either hosted or local.

```sh
git clone https://github.com/theiyappan/OceanWatch_Project.git
cd OceanWatch_Project
npm install
```

Create `.env.local` with your own project's values:

```env
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key
```

Set up the database using the files in `supabase/migrations/`, then start the app:

```sh
npm run dev
```

Open `http://localhost:8080`. To run Supabase on your own machine, follow the [local setup guide](setup-local-supabase.md).

## Scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the development server |
| `npm run build` | Create a production build in `dist/` |
| `npm run preview` | Serve the production build locally |
| `npm run lint` | Run ESLint |

## Project structure

```text
src/
├── pages/          Home, map, analytics, profile and sign-in
├── components/     Posts, notifications, translation and shared UI
├── services/       Offline storage and sync
├── contexts/       Interface language
├── hooks/          Authentication, network and sync state
└── integrations/   Supabase client and types
supabase/           Configuration and database migrations
```

## Project status

This is a prototype. Review its authentication and database access rules before using it with real accounts.
