# SckoolSuite Parent App

> **Expo SDK 57** — Read the exact versioned docs at
> https://docs.expo.dev/versions/v57.0.0/ before writing any code.

## Overview

React Native + Expo mobile app for parents using SckoolSuite ERP.
One binary in the App Store / Play Store, server-driven discovery to
connect to any school's SckoolSuite deployment.

## Build / verify commands

- Typecheck: `npx tsc --noEmit`
- Start dev: `npm start` (or `npx expo start`)
- Run on Android: `npm run android`
- Run on iOS: `npm run ios`
- Run on Web: `npm run web`
- Lint: `npm run lint` (requires `expo lint` setup)
- EAS Build: `eas build --platform all`
- EAS Submit: `eas submit --platform all`
- OTA Update: `eas update --branch production`

## Architecture

### School Discovery (multi-tenant)

The app connects to a school's SckoolSuite deployment at runtime via
4 methods:
1. **Deep link** — `sckoolsuite://connect?host=https://school.vercel.app`
   (handled in `src/app/_layout.tsx`)
2. **QR code** — scan the school's QR (camera + barcode scanner in
   `src/app/discover.tsx`)
3. **School code** — short code resolved via central registry
   (`resolveSchoolCode` in `src/lib/api.ts`)
4. **Manual URL** — type the school's full URL

The connected school's base URL is stored in AsyncStorage. All API calls
go through `src/lib/api.ts` which prepends the base URL.

### Authentication

- `POST /api/auth/mobile-login` on the school's backend returns a
  long-lived JWT bearer token.
- Token stored in `expo-secure-store` (Keychain/Keystore).
- All API calls attach `Authorization: Bearer <token>`.
- Auth state in `src/lib/auth-store.ts` (Zustand).

### State Management

- **Zustand** for auth, school connection, and active child state.
- **TanStack React Query** for server data fetching/caching.
- Stores: `auth-store.ts`, `school-store.ts`, `child-store.ts`.

### Navigation

- **Expo Router** (file-based routing in `src/app/`).
- Root layout (`src/app/_layout.tsx`) handles boot, deep links, and
  auth gating.
- Tab layout (`src/app/tabs/_layout.tsx`) — 5 tabs: Home, Academics,
  Finance, SafePickup (feature-flagged), More.
- Stack layout (`src/app/more/_layout.tsx`) — secondary screens.

### Push Notifications

- One Firebase project for the app (EAS projectId in `app.json`).
- Token registered with school backend via `POST /api/parent/device`.
- School backend sends pushes via central relay
  (`https://push.sckoolsuite.com`).
- Setup in `src/lib/notifications.ts`.

## API Contract

The app talks to the existing parent API routes in the SckoolSuite web
repo. Key endpoints:

| Endpoint | Method | Screen |
|----------|--------|--------|
| `/api/auth/mobile-login` | POST | Login |
| `/api/public/school-info` | GET | Discovery |
| `/api/parent/profile` | GET, POST | Profile, Dashboard |
| `/api/parent/timetable` | GET | Academics |
| `/api/parent/attendance-notify` | POST | Academics |
| `/api/parent/bookshop` | GET | Finance, Home |
| `/api/parent/bills/contest` | GET, POST | Finance |
| `/api/parent/bills/optionals` | GET, POST | Finance |
| `/api/parent/invoices/contest` | GET, POST | Finance |
| `/api/parent/payments/notify` | POST | Finance |
| `/api/parent/pickup-token` | GET, POST | SafePickup |
| `/api/parent/pickup-persons` | GET, POST | SafePickup |
| `/api/parent/pickup-persons/[id]` | PATCH, DELETE | SafePickup |
| `/api/parent/guardians` | GET | SafePickup |
| `/api/parent/messages` | GET, POST | Messages, Home |
| `/api/parent/complaints` | GET, POST | Complaints |
| `/api/parent/change-requests` | GET, POST | Change Requests |
| `/api/parent/issued-docs` | GET | Documents |
| `/api/parent/student-avatar` | POST | Profile |
| `/api/parent/device` | POST | Push registration |
| `/api/surveys` | GET | Surveys |
| `/api/surveys/[id]/respond` | POST | Surveys |
| `/api/calendar` | GET | Calendar |

Types for all responses are in `src/types/api.ts`.

## Backend Changes Required (Web Repo)

The following endpoints need to be added to the SckoolSuite web repo:

1. `POST /api/auth/mobile-login` — bearer-token login (email + password
   → JWT)
2. `GET /api/public/school-info` — school metadata (name, logo, theme,
   feature flags, min app version)
3. `POST /api/parent/device` — FCM token registration
4. Bearer-token acceptance in `src/lib/auth-guards.ts`

## Version Negotiation

`GET /api/public/school-info` returns `minMobileAppVersion`. The app
compares its version against this and shows a blocking "Please update"
screen if below the minimum. This is per-school (stored in
`SchoolSetting` key `mobile.minAppVersion`).

## Feature Flags

The app reads feature flags from `school-info` and hides/shows tabs
 accordingly. Currently:
- `safepickup` — controls SafePickup tab visibility

## Project Structure

```
src/
  app/
    _layout.tsx          # Root layout (boot, deep links, auth gate)
    discover.tsx         # School connection (QR, code, URL)
    login.tsx            # Email + password login
    tabs/
      _layout.tsx        # Bottom tab navigation
      index.tsx          # Home/Dashboard
      academics.tsx      # Timetable, attendance, results, LMS
      finance.tsx        # Bills, invoices, optionals, bookshop
      safepickup.tsx     # Pickup tokens, persons, guardians
      more.tsx           # Menu hub
    more/
      _layout.tsx        # Stack navigator
      messages.tsx       # Two-way messaging
      complaints.tsx     # Complaints
      change-requests.tsx
      documents.tsx      # Issued documents
      surveys.tsx        # Surveys
      calendar.tsx       # School calendar
      profile.tsx        # Profile edit, avatar upload
  components/
    ui/index.tsx         # UI primitives (Card, Button, Badge, etc.)
    child-switcher.tsx   # Multi-child selector
    screen-header.tsx    # Consistent header with school branding
  constants/
    index.ts             # Storage keys, registry URL, constants
    theme.ts             # Colors, spacing, typography, shadows
  lib/
    api.ts               # API client (fetch wrapper)
    auth-store.ts        # Zustand auth state
    school-store.ts      # Zustand school connection state
    child-store.ts       # Zustand active child state
    storage.ts           # SecureStore + AsyncStorage wrappers
    notifications.ts     # Push notification registration
    query-provider.tsx   # React Query provider
    utils.ts             # formatMoney, formatDate, getInitials, etc.
  types/
    api.ts               # All API response types
```

## EAS Configuration

Before building for stores:
1. `eas init` — creates EAS project
2. Update `app.json` → `extra.eas.projectId` with the EAS project ID
3. `eas credentials` — set up signing credentials
4. `eas build --platform all` — build for iOS + Android
5. `eas submit --platform all` — submit to stores

## App Store Review

For App Store review, provide demo credentials:
- Demo school URL: (set up a staging deployment)
- Demo parent email + password
- Include these in the App Store Connect review notes
