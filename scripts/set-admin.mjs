#!/usr/bin/env node
/**
 * Grant or revoke the `admin: true` custom claim on a Firebase Auth user
 * for Lookout's Admin Verification Queue & Salon Catalog seeding.
 *
 * Usage:
 *   GOOGLE_APPLICATION_CREDENTIALS=/path/to/serviceAccountKey.json \
 *     node scripts/set-admin.mjs <USER_EMAIL_OR_UID>
 */

import { initializeApp, applicationDefault } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';

const target = process.argv[2];
const revoke = process.argv.includes('--revoke');

if (!target) {
  console.error('Usage: node scripts/set-admin.mjs <email-or-uid> [--revoke]');
  process.exit(1);
}

initializeApp({
  credential: applicationDefault(),
  projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID || 'lookout-salon-7429',
});

const auth = getAuth();
const user = target.includes('@') ? await auth.getUserByEmail(target) : await auth.getUser(target);
await auth.setCustomUserClaims(user.uid, { admin: !revoke });
console.log(
  `Updated custom claims for ${user.email || user.uid} (${user.uid}): { admin: ${!revoke} }`
);
console.log('Ask the user to tap "Refresh Admin Access" in the Admin screen or sign out & back in.');
