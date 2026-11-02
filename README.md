# Smart Bin Driver

The driver app for Smart Bin. Drivers sign in with the account an admin created on the
Drivers page, start a shift in their assigned truck, and follow today's round. While the
shift runs the truck's GPS position is shared with dispatch (live on the Trucks page), even
in the background. Each stop opens turn-by-turn directions in Google Maps or Waze.

## Run it

1. Start the Laravel server so phones on your network can reach it:
   `php artisan serve --host=0.0.0.0 --port=8000`
2. Copy `.env.example` to `.env` and set `EXPO_PUBLIC_API_URL` to your computer's LAN
   address, e.g. `http://192.168.1.10:8000`.
3. Background location needs a development build; Expo Go cannot run it:
   `npx expo run:android` (or `npx expo run:ios`), or `npx eas-cli@latest build --profile development`.
4. Then `npx expo start` and open the app on the phone.

## Push notifications

Drivers get "Bin full" for their zone and "Your round changed" when an admin changes their
zone, truck, a bin's location or the route settings. Push needs a real phone and an EAS
project: run `npx eas-cli@latest init` once, which adds `extra.eas.projectId` to app.json,
then rebuild. Without it the app works but skips notifications.

## Road routes

Set `OSRM_URL` in the Laravel `.env` to an OSRM server (self-hosted, e.g.
`http://localhost:5000`) to get road distances, driving times and road-following lines.
Without it, routes use straight lines between stops.

## Project structure

```
src/
  app/                  Expo Router screens (every file is a route)
    sign-in.js
    (app)/              signed-in area (Stack)
      (tabs)/           Home, Route, Bins, Activity, Profile
      bins/[id].js      bin details
      report.js         report a problem (modal)
      edit-profile.js, change-password.js
  components/
    ui/                 design-system primitives (Button, Card, TextField, Badge, Icon, …)
    dashboard/ bins/ activity/ route/   feature components
  hooks/                useSession, useRequest, usePaginated, useShiftControls, useNow
  lib/                  API client, formatting, geo helpers
  services/             driverApi (every endpoint), background tracking, push
  providers/            SessionProvider
  constants/ theme/     config, bin labels, design tokens
```

Imports use the `@/` alias for `src/` (see `jsconfig.json`).

## How it works

- `src/services/driverApi.js`: every `/api/v1/*` call, with the token kept in the secure store.
- `src/services/tracking.js`: the background location task. Fixes are queued on the phone and
  uploaded in batches, so a dead zone does not lose the route.
- Home: shift and truck (start / end), today's numbers, zone fill overview, 7-day activity chart
  and recent collections (`GET /dashboard`).
- Route: live map, next stop, Navigate / Waze / Emptied. The round is re-planned from the
  truck's position after each stop and every minute while the tab is open.
- Bins: every bin in the zone with search and fill filters (`GET /bins`).
- Activity: shift, collection and report history (`GET /shifts`, `/collections`, `/reports`).
- Profile: assignment, permissions, phone (`PATCH /me`) and password (`PUT /me/password`).
- The map is OpenStreetMap via Leaflet in a WebView, so no map API key is needed.
