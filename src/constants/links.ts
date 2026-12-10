import { Linking, Platform } from 'react-native';

// Currently points to Google Play Internal Testing invite.
// Once Production is live, switch to:
// https://play.google.com/store/apps/details?id=com.lookout.salonbooking
export const PLAY_STORE_URL =
  'https://play.google.com/apps/internaltest/4700097314980196095';

export function openPlayStore(): void {
  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    window.open(PLAY_STORE_URL, '_blank', 'noopener,noreferrer');
    return;
  }
  Linking.openURL(PLAY_STORE_URL).catch(() => {});
}
