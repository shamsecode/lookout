# Lookout — Cross-Platform Salon Booking Marketplace (India)

A single-codebase **Expo (React Native + Web)** application for discovering nearby salons across India, comparing stylists and transparent **INR (`₹`)** service menus, booking real-time appointment slots, and onboarding verified salon partners — powered by **Firebase Authentication** and **Cloud Firestore**.

- **Live Web App (Render)**: https://lookout-salon-web.onrender.com
- **Android App (Google Play Internal Testing)**: https://play.google.com/apps/internaltest/4700097314980196095
- **Privacy Policy**: https://lookout-salon-web.onrender.com/privacy

![Lookout Feature Graphic](./play-store-assets/feature-graphic-1024x500.png)

## Features

- **Nearby Salon Discovery (`Explore`)**:
  - Cross-platform GPS detection (`expo-location` + Web Geolocation with reverse geocoding), live Haversine distance calculation (`m` / `km` away), configurable nearby search radius (`5–50 km`), and an Indian city switcher (`Mumbai`, `Bengaluru`, `New Delhi`, `Gurugram`, `Hyderabad`, `Pune`, `Chennai`, `Kolkata`).
  - Live search across salons, services, stylists, neighborhoods, and cities; category filtering; `Open now` and `Saved` filters; sorting by `Nearest`, `Top rated`, or `Price`.
- **Salon Detail (`/salon/[id]`)**:
  - Verified studio highlights, interactive multi-service selector with **INR (`₹`)** pricing, stylist roster, and a responsive sticky booking summary (side panel on desktop web, bottom bar on mobile).
- **Real-Time Booking & Rescheduling (`/book/[salonId]`)**:
  - Pick **Any Available Stylist** or a specific specialist, 14-day interactive date strip, live booked/past slot blocking (`salonSlots` atomic locks prevent double booking), stylist notes, and instant confirmation receipt (`LK-XXXXXX`).
- **My Appointments (`/bookings`)**:
  - `Upcoming` and `Past & Cancelled` tabs with **Reschedule**, **Cancel** (releasing the slot), and **Book Again** actions.
- **Partner Onboarding & Verification (`/partner/apply`, `/admin`)**:
  - Indian salon owners can submit their studio profile, INR menu, stylists, and India business KYC (Shop & Establishment / Gumasta, Trade License, MSME / Udyam, PAN, optional GSTIN) into private `salonApplications`.
  - Protected **Admin Verification Queue** (Firebase `admin: true` custom claim) to review KYC and atomically publish verified listings.
- **Light & Dark Mode**:
  - Persistent warm editorial Light & Dark themes (`ThemeContext`) with instant sun/moon toggle across desktop and mobile.
- **Google Play Store Compliance**:
  - Hosted Privacy Policy (`/privacy`) with Ads/AdMob & Advertising ID disclosures, in-app **Delete Account**, and strict Firestore Security Rules (`firestore.rules`).

## Tech Stack

- **Frontend**: Expo SDK 58, React Native 0.88, React Native Web, Expo Router, TypeScript
- **Backend**: Firebase Authentication (Email/Password), Cloud Firestore (`asia-south1`), hardened `firestore.rules` & composite indexes
- **Hosting & Mobile Builds**: Render Static Sites (`render.yaml`, auto-deploy from `main`) + Expo EAS Build (`eas.json`)

## Local Development

```bash
npm install
cp .env.example .env   # Fill in your EXPO_PUBLIC_FIREBASE_* values

npm run web            # Web app (http://localhost:8081)
npm run android        # Android Emulator / device
npm run ios            # iOS Simulator
npm start              # Expo Go / Metro menu
```

## Build, Lint & Deploy

```bash
npm run typecheck      # TypeScript check (tsc --noEmit)
npm run lint           # Expo ESLint check
npm run build:web      # Production web export to dist/

# Deploy Firestore security rules & indexes
npx -y firebase-tools@latest deploy --only firestore

# Cloud Android Play Store build (.aab) & shareable APK
npx -y eas-cli@latest build --platform android --profile production
npx -y eas-cli@latest build --platform android --profile preview
```

## Granting Admin Access

To grant an account `admin: true` for the Admin Verification Queue (`/admin`):

```bash
GOOGLE_APPLICATION_CREDENTIALS=/path/to/serviceAccountKey.json \
  node scripts/set-admin.mjs <admin-email-or-uid>
```
