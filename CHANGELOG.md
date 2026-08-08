# Changelog

All notable changes to the SckoolSuite Parent App will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.0.0] - 2026-08-08

### Added

- Initial release of the SckoolSuite Parent App.
- **School Discovery** — connect to any school's SckoolSuite deployment via:
  - QR code scanning (expo-camera barcode scanner)
  - School code (resolved via central registry)
  - Manual URL entry
  - Deep link (`sckoolsuite://connect?host=...`)
- **Authentication** — email + password login with JWT bearer token stored in expo-secure-store.
- **Home Dashboard** — welcome card, quick-action grid, recent messages, recent bookshop items.
- **Academics** — class timetable, attendance absence notification, results placeholder, LMS placeholder.
- **Finance** — bill contests, invoice contests, optional fees opt-in, payment notification, bookshop items with paid/unpaid tracking.
- **SafePickup** — one-time pickup token generation, saved pickup persons with reusable tokens (create/expire/delete), guardians list.
- **Messages** — two-way messaging with the school (compose + view).
- **Complaints** — submit complaints with categories, track status and resolutions.
- **Change Requests** — request name changes, child info edits, guardian bio updates.
- **Documents** — view and download issued documents (certificates, letters).
- **Surveys** — view and respond to school surveys (text, rating, multiple choice).
- **Calendar** — school events and holidays.
- **Profile** — view and edit parent profile, upload child avatars.
- **Multi-Child Support** — switch between multiple children with persistent selection.
- **Push Notifications** — FCM/APNS token registration, foreground notification handling, tap-to-navigate.
- **Feature Flags** — SafePickup tab visibility controlled by school's feature flags.
- **Version Negotiation** — per-school minimum app version checking (ready for when backend implements it).
- **Offline Caching** — React Query with AsyncStorage persistence for cached data.
