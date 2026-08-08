# SckoolSuite Parent App

The official mobile app for parents using **SckoolSuite ERP** — a Nigerian-first school management platform.

Available on **iOS** and **Android** (built with React Native + Expo).

## Features

- **Multi-School Support** — Connect to any school's SckoolSuite deployment via QR code, school code, deep link, or manual URL
- **Dashboard** — At-a-glance overview of your child's day: timetable, messages, bookshop items, quick actions
- **Timetable** — View your child's weekly class schedule
- **Attendance** — Notify the school of your child's absence
- **Bills & Invoices** — View bills, contest charges, opt into optional fees
- **Payments** — Notify the school of bank transfers and payments
- **Bookshop** — Track assigned books, issuance status, and payment status
- **SafePickup** — Generate one-time pickup tokens, manage saved pickup persons (reusable tokens), view guardians
- **Messages** — Two-way messaging with the school
- **Complaints** — Submit and track complaints
- **Change Requests** — Request changes to parent/child information
- **Documents** — View and download issued documents (certificates, letters)
- **Surveys** — Respond to school surveys
- **Calendar** — View school events and holidays
- **Profile** — View and edit your profile, upload child avatars
- **Push Notifications** — Get notified about messages, pickup events, and more

## Getting Started

### Prerequisites

- Node.js 22+
- Expo CLI (`npm install -g expo-cli`)
- iOS Simulator (Mac) or Android Studio emulator
- Expo Go app on your physical device (for testing)

### Installation

```bash
cd sckoolsuite-parent-app
npm install
npm start
```

Scan the QR code with Expo Go (Android) or the Camera app (iOS) to run on your device.

### Running on Simulators

```bash
npm run ios      # iOS Simulator
npm run android  # Android Emulator
npm run web      # Web browser
```

## Connecting to a School

On first launch, the app asks you to connect to your child's school:

1. **Scan QR Code** — Scan the QR code shown on the school's parent portal
2. **Enter School Code** — Type the short code provided by the school (e.g. `ACME-NG`)
3. **Enter School URL** — Type the school's full web address
4. **Deep Link** — Tap "Open in App" on the school's web portal

Once connected, sign in with your SckoolSuite parent account.

## Tech Stack

- **React Native** 0.86
- **Expo** SDK 57
- **Expo Router** — file-based navigation
- **Zustand** — state management
- **TanStack React Query** — data fetching and caching
- **expo-secure-store** — encrypted token storage
- **expo-camera** — QR code scanning
- **expo-notifications** — push notifications
- **TypeScript** — type safety

## Building for Stores

```bash
# Install EAS CLI
npm install -g eas-cli

# Log in to Expo
eas login

# Configure EAS
eas build:configure

# Build for both platforms
eas build --platform all

# Submit to stores
eas submit --platform all
```

## OTA Updates

JS-only updates can be pushed without store review:

```bash
eas update --branch production
```

## Project Structure

See [AGENTS.md](./AGENTS.md) for the full architecture guide.

## License

Proprietary. See [LICENSE](./LICENSE).
