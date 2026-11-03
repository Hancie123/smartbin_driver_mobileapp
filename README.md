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

## Shift safety, breaks and dispatch

- **Vehicle check** (`checklist.js`): Start shift opens a walk-around check (tyres, lights,
  hydraulics). Each item is OK or Problem with a note; problems are sent with the shift.
- **End-of-shift log** (`end-shift.js`): odometer, fuel gauge, litres added and a handover note,
  then the **shift summary** (`shift/[id].js`) opens. It is also reachable from Activity › Shifts
  and exports as a PNG (react-native-view-shot) or an A4 PDF (expo-print), shared with expo-sharing.
- **Break mode**: Break on the shift card stops background GPS without closing the shift; Resume
  restarts it. While `active_shift.break_started_at` is set the app never restarts tracking.
- **Dispatch** (`dispatch.js`): a message thread (polled every 15 s, and opened by a push with
  `data.type = "message"`) and a Call button. The number comes from `driver.dispatch.phone`, or
  `EXPO_PUBLIC_DISPATCH_PHONE` in `.env`.
- **SOS**: the red button (dashboard, navigation) sends an SOS with the current position. If the
  server can't be reached it offers a call, or an SMS to dispatch with a Google Maps link.
  "Report an incident" (`incident.js`) sends accidents, breakdowns etc. with the location.

### Server endpoints these need

| Call | Body / response |
| --- | --- |
| `POST /shift/start` | adds `checklist: [{ item: "tyres"\|"lights"\|"hydraulics", ok: bool, note: string\|null }]` |
| `POST /shift/end` | `{ odometer_km, fuel_level: "empty"\|"quarter"\|"half"\|"three_quarters"\|"full", fuel_litres?, note? }`, all optional server-side (signing out ends a shift without a log); returns the shift |
| `POST /shift/break/start`, `POST /shift/break/end` | no body; `GET /me` → `active_shift.break_started_at` (null when not on a break). The app sends no positions during a break |
| `GET /shifts/{id}` | the shift plus `break_seconds`, `breaks_count`, `reports_count`, `odometer_km`, `odometer_start_km` (previous reading, optional), `fuel_level`, `fuel_litres`, `end_note`, `checklist` |
| `GET /messages?page=` | paginated, newest first: `{ id, body, from: "driver"\|"dispatch", sender_name, created_at }` |
| `POST /messages` | `{ body }` |
| `POST /incidents` | `{ kind: "sos"\|"accident"\|"breakdown"\|"injury"\|"road_blocked"\|"threat"\|"other", note?, latitude?, longitude?, accuracy?, recorded_at? }` (the position is missing when the phone has no fix) |

Optional: `truck.odometer_km` (last reading) so the end-of-shift form can reject a lower one, and
`driver.dispatch.phone`.

## Navigation extras

- Turn prompts are spoken with expo-speech ("In 200 metres, turn left onto …"), at about 600 m,
  200 m and 50 m before each maneuver, plus re-routing and arrival. The speaker button mutes them.
- The screen stays awake while navigating (expo-keep-awake).
- The map darkens after sunset where the truck is (the free OpenStreetMap tiles with a CSS night filter, no key needed) and the route line turns white
  (worked out from the GPS position, no network call). The map button cycles auto → night → day.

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
      checklist.js      pre-shift vehicle check (modal)
      end-shift.js      fuel and odometer log (modal)
      shift/[id].js     shift summary, image / PDF export
      dispatch.js       messages and call to dispatch
      incident.js       report an incident (modal)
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
