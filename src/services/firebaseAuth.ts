import AsyncStorage from '@react-native-async-storage/async-storage';
import type { FirebaseApp } from 'firebase/app';
import * as FirebaseAuthModule from 'firebase/auth';
import type { Auth, Persistence } from 'firebase/auth';

type RNAuthModule = typeof FirebaseAuthModule & {
  getReactNativePersistence?: (storage: typeof AsyncStorage) => Persistence;
};

export function createFirebaseAuth(app: FirebaseApp): Auth {
  const authMod = FirebaseAuthModule as RNAuthModule;
  if (typeof authMod.getReactNativePersistence === 'function') {
    try {
      return FirebaseAuthModule.initializeAuth(app, {
        persistence: authMod.getReactNativePersistence(AsyncStorage),
      });
    } catch {
      return FirebaseAuthModule.getAuth(app);
    }
  }
  return FirebaseAuthModule.getAuth(app);
}
