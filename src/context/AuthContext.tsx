import {
  createUserWithEmailAndPassword,
  deleteUser,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut as firebaseSignOut,
  updateProfile,
} from 'firebase/auth';
import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { firebaseAuth } from '@/services/firebase';
import {
  deleteUserProfileFromFirestore,
  loadUserProfileFromFirestore,
  syncUserProfileToFirestore,
} from '@/services/salonRepository';
import { AppUser } from '@/types/salon';

interface AuthContextValue {
  user: AppUser | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (name: string, email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  deleteAccount: () => Promise<void>;
  toggleFavoriteSalon: (salonId: string) => Promise<void>;
  refreshClaims: () => Promise<boolean>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AppUser | null>(null);
  const [loading, setLoading] = useState(Boolean(firebaseAuth));

  useEffect(() => {
    if (!firebaseAuth) return;

    const unsubscribe = onAuthStateChanged(firebaseAuth, async (fbUser) => {
      if (fbUser) {
        let isAdmin = false;
        try {
          const tokenRes = await fbUser.getIdTokenResult();
          isAdmin = tokenRes.claims?.admin === true;
        } catch {
          isAdmin = false;
        }
        const baseUser: AppUser = {
          uid: fbUser.uid,
          displayName: fbUser.displayName || fbUser.email?.split('@')[0] || 'Member',
          email: fbUser.email || '',
          favoriteSalonIds: [],
          isAdmin,
        };
        try {
          const profile = await loadUserProfileFromFirestore(fbUser.uid);
          if (profile) {
            setUser({ ...baseUser, ...profile, uid: fbUser.uid, isAdmin });
          } else {
            await syncUserProfileToFirestore(baseUser);
            setUser(baseUser);
          }
        } catch {
          setUser(baseUser);
        }
      } else {
        setUser(null);
      }
      setLoading(false);
    });

    return unsubscribe;
  }, []);

  const signIn = useCallback(async (email: string, password: string) => {
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !password) {
      throw new Error('Please enter both your email and password.');
    }
    if (!firebaseAuth) {
      throw new Error('Authentication service is not configured.');
    }
    await signInWithEmailAndPassword(firebaseAuth, cleanEmail, password);
  }, []);

  const signUp = useCallback(async (name: string, email: string, password: string) => {
    const cleanName = name.trim();
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanName || !cleanEmail || password.length < 6) {
      throw new Error('Please enter your name, a valid email, and a password of at least 6 characters.');
    }
    if (!firebaseAuth) {
      throw new Error('Authentication service is not configured.');
    }
    const cred = await createUserWithEmailAndPassword(firebaseAuth, cleanEmail, password);
    await updateProfile(cred.user, { displayName: cleanName });
    const newUser: AppUser = {
      uid: cred.user.uid,
      displayName: cleanName,
      email: cleanEmail,
      favoriteSalonIds: [],
      isAdmin: false,
    };
    await syncUserProfileToFirestore(newUser);
    setUser(newUser);
  }, []);

  const signOut = useCallback(async () => {
    if (firebaseAuth) {
      await firebaseSignOut(firebaseAuth);
    }
  }, []);

  const deleteAccount = useCallback(async () => {
    const fbUser = firebaseAuth?.currentUser;
    if (!fbUser) {
      throw new Error('You must be signed in to delete your account.');
    }
    try {
      await deleteUserProfileFromFirestore(fbUser.uid);
    } catch {
      // Proceed even if profile doc wasn't created yet
    }
    await deleteUser(fbUser);
    setUser(null);
  }, []);

  const toggleFavoriteSalon = useCallback(
    async (salonId: string) => {
      if (!user) return;
      const exists = user.favoriteSalonIds.includes(salonId);
      const nextFavs = exists
        ? user.favoriteSalonIds.filter((id) => id !== salonId)
        : [...user.favoriteSalonIds, salonId];
      const nextUser: AppUser = { ...user, favoriteSalonIds: nextFavs };
      setUser(nextUser);

      try {
        await syncUserProfileToFirestore(nextUser);
      } catch (err) {
        console.warn('Failed to sync favorites:', err);
      }
    },
    [user]
  );

  const refreshClaims = useCallback(async (): Promise<boolean> => {
    if (!firebaseAuth?.currentUser) return false;
    const tokenRes = await firebaseAuth.currentUser.getIdTokenResult(true);
    const nextAdmin = tokenRes.claims?.admin === true;
    setUser((prev) => (prev ? { ...prev, isAdmin: nextAdmin } : prev));
    return nextAdmin;
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        signIn,
        signUp,
        signOut,
        deleteAccount,
        toggleFavoriteSalon,
        refreshClaims,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
