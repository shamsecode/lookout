# Lookout — Cross-Platform Salon Booking Marketplace

A single-codebase **Expo (React Native + Web)** application for discovering independent salons, comparing stylists and services, reserving real-time appointment slots, and managing bookings across **Web, iOS, and Android**, powered by **Firebase Authentication** and **Cloud Firestore**.

## Features

- **Marketplace Discovery (`Explore`)**: Live search across salons, services, stylists, and neighborhoods; category filtering; Open Now & Saved filters; sorting by rating, distance, or starting price.
- **Salon Detail (`/salon/[id]`)**: Salon overview, highlights, interactive multi-service selector, stylist roster, and sticky booking summary (side panel on desktop web, bottom bar on mobile).
- **Booking & Rescheduling (`/book/[salonId]`)**: Choose "Any Available Stylist" or a preferred specialist, 14-day interactive date strip, real-time slot availability (`salonSlots` prevents double booking), stylist notes, and instant confirmation receipt with reference code (`LK-XXXXXX`).
- **My Appointments (`/bookings`)**: Upcoming vs. Past & Cancelled tabs with one-click Reschedule, Cancel (releasing the slot), and Book Again actions.
- **Responsive Cross-Platform UI**: Desktop web top navigation + multi-column grids and split booking views; mobile bottom tab navigation + sticky bottom action bars.
- **Dual Mode (Firebase Live + Instant Demo Mode)**: Runs out-of-the-box with local `AsyncStorage` persistence and pre-seeded salons/bookings until Firebase credentials are added to `.env`.

## Quick Start

```bash
npm install

# Run Web app
npm run web

# Run iOS simulator / Android emulator / Expo Go
npm run ios
npm run android
npm start
```

## Connecting Firebase (Auth + Cloud Firestore)

1. Copy `.env.example` to `.env` and fill in your Firebase Web App config:
   ```bash
   cp .env.example .env
   ```
   You can fetch your config via CLI:
   ```bash
   npx -y firebase-tools@latest apps:sdkconfig WEB <APP_ID> --project <PROJECT_ID>
   ```
2. Enable **Email/Password** authentication in your Firebase project (or deploy `firebase.json` auth config).
3. Deploy Firestore Security Rules (`firestore.rules`) and composite indexes (`firestore.indexes.json`):
   ```bash
   npx -y firebase-tools@latest use <PROJECT_ID>
   npx -y firebase-tools@latest deploy --only firestore
   ```
4. Restart Expo (`npm run web` or `npm start`). The top badge automatically switches from **Demo** to **Firebase**.
5. To populate the `salons` collection in Firestore, sign in with an admin account (custom claim `admin: true`) and tap **Seed Sample Salons to Firestore** in the Profile tab (or import `src/data/seedSalons.ts`).

## Scripts

```bash
npm run typecheck   # TypeScript check (tsc --noEmit)
npm run lint        # Expo ESLint check
npx expo export --platform web  # Production web build
```
