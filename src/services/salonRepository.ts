import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { SEED_SALONS } from '@/data/seedSalons';
import { firestoreDb } from '@/services/firebase';
import { AppUser, BookedSlot, Booking, Salon, SalonApplication } from '@/types/salon';
import { generateReferenceCode } from '@/utils/date';
import { getCityCoordinates } from '@/utils/location';

const DEFAULT_SALON_COVER_URL =
  'https://images.unsplash.com/photo-1560066984-138dadb4c035?auto=format&fit=crop&w=1200&q=80';

function requireDb() {
  if (!firestoreDb) {
    throw new Error('Database service is not configured.');
  }
  return firestoreDb;
}

function timestampToIso(val: unknown): string {
  if (val instanceof Timestamp) return val.toDate().toISOString();
  if (typeof val === 'string') return val;
  return new Date().toISOString();
}

function sortBookings(list: Booking[]): Booking[] {
  return [...list].sort((a, b) =>
    `${b.date}T${b.timeSlot}`.localeCompare(`${a.date}T${a.timeSlot}`)
  );
}

export async function fetchSalons(): Promise<Salon[]> {
  if (firestoreDb) {
    try {
      const snap = await getDocs(collection(firestoreDb, 'salons'));
      if (!snap.empty) {
        const liveSalons = snap.docs.map((d) => {
          const raw = d.data() as Omit<Salon, 'id'>;
          const coords =
            typeof raw.latitude === 'number' && typeof raw.longitude === 'number'
              ? { latitude: raw.latitude, longitude: raw.longitude }
              : getCityCoordinates(raw.city || 'Mumbai');
          return { ...raw, ...coords, id: d.id };
        });
        const liveIds = new Set(liveSalons.map((s) => s.id));
        return [...liveSalons, ...SEED_SALONS.filter((s) => !liveIds.has(s.id))];
      }
    } catch {
      // Fallback to curated catalog if Firestore read fails
    }
  }
  return SEED_SALONS;
}

export async function seedSalonsToFirestore(): Promise<number> {
  const db = requireDb();
  const batch = writeBatch(db);
  for (const salon of SEED_SALONS) {
    const { id, ...data } = salon;
    batch.set(doc(db, 'salons', id), data);
  }
  await batch.commit();
  return SEED_SALONS.length;
}

export async function fetchBookedSlotsForDate(
  salonId: string,
  date: string,
  stylistId: string
): Promise<string[]> {
  if (!firestoreDb) return [];
  try {
    const q = query(
      collection(firestoreDb, 'salonSlots'),
      where('salonId', '==', salonId),
      where('date', '==', date),
      where('status', '==', 'booked')
    );
    const snap = await getDocs(q);
    return Array.from(
      new Set(
        snap.docs
          .map((d) => d.data() as BookedSlot)
          .filter((s) => stylistId === 'any' || s.stylistId === 'any' || s.stylistId === stylistId)
          .map((s) => s.timeSlot)
      )
    );
  } catch {
    return [];
  }
}

export async function fetchUserBookings(user: AppUser): Promise<Booking[]> {
  const db = requireDb();
  const q = query(collection(db, 'bookings'), where('userId', '==', user.uid));
  const snap = await getDocs(q);
  const items: Booking[] = snap.docs.map((d) => {
    const data = d.data();
    return {
      id: d.id,
      userId: data.userId,
      userName: data.userName,
      userEmail: data.userEmail,
      salonId: data.salonId,
      salonName: data.salonName,
      salonAddress: data.salonAddress,
      salonImageUrl: data.salonImageUrl ?? '',
      stylistId: data.stylistId,
      stylistName: data.stylistName,
      serviceIds: data.serviceIds ?? [],
      serviceNames: data.serviceNames ?? [],
      totalDurationMin: data.totalDurationMin ?? 30,
      totalPrice: data.totalPrice ?? 0,
      date: data.date,
      timeSlot: data.timeSlot,
      status: data.status,
      notes: data.notes ?? '',
      referenceCode: data.referenceCode ?? 'LK-000000',
      createdAt: timestampToIso(data.createdAt),
      updatedAt: timestampToIso(data.updatedAt),
    };
  });
  return sortBookings(items);
}

export interface CreateBookingInput {
  user: AppUser;
  salon: Salon;
  stylistId: string;
  stylistName: string;
  serviceIds: string[];
  serviceNames: string[];
  totalDurationMin: number;
  totalPrice: number;
  date: string;
  timeSlot: string;
  notes: string;
}

export async function createBooking(input: CreateBookingInput): Promise<Booking> {
  const db = requireDb();
  const referenceCode = generateReferenceCode();
  const nowIso = new Date().toISOString();
  const salonAddress = `${input.salon.address}, ${input.salon.neighborhood}, ${input.salon.city}`;

  const bookingRef = doc(collection(db, 'bookings'));
  const slotId = `${input.salon.id}__${input.stylistId}__${input.date}__${input.timeSlot.replace(':', '')}__${bookingRef.id}`;
  const slotRef = doc(db, 'salonSlots', slotId);

  const payload = {
    userId: input.user.uid,
    userName: input.user.displayName || 'Guest',
    userEmail: input.user.email,
    salonId: input.salon.id,
    salonName: input.salon.name,
    salonAddress,
    salonImageUrl: input.salon.imageUrl,
    stylistId: input.stylistId,
    stylistName: input.stylistName,
    serviceIds: input.serviceIds,
    serviceNames: input.serviceNames,
    totalDurationMin: Math.round(input.totalDurationMin),
    totalPrice: input.totalPrice,
    date: input.date,
    timeSlot: input.timeSlot,
    status: 'confirmed' as const,
    notes: input.notes.trim().slice(0, 500),
    referenceCode,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  const batch = writeBatch(db);
  batch.set(bookingRef, payload);
  batch.set(slotRef, {
    salonId: input.salon.id,
    stylistId: input.stylistId,
    date: input.date,
    timeSlot: input.timeSlot,
    bookingId: bookingRef.id,
    bookedByUid: input.user.uid,
    status: 'booked',
    updatedAt: serverTimestamp(),
  });
  await batch.commit();

  return {
    ...payload,
    id: bookingRef.id,
    createdAt: nowIso,
    updatedAt: nowIso,
  };
}

export async function cancelBooking(booking: Booking, _user: AppUser): Promise<Booking> {
  const db = requireDb();
  const nowIso = new Date().toISOString();

  await updateDoc(doc(db, 'bookings', booking.id), {
    status: 'cancelled',
    updatedAt: serverTimestamp(),
  });

  try {
    const slotQ = query(collection(db, 'salonSlots'), where('bookingId', '==', booking.id));
    const snap = await getDocs(slotQ);
    const batch = writeBatch(db);
    snap.docs.forEach((d) => {
      batch.update(d.ref, { status: 'released', updatedAt: serverTimestamp() });
    });
    await batch.commit();
  } catch {
    // Non-fatal
  }

  return { ...booking, status: 'cancelled', updatedAt: nowIso };
}

export async function rescheduleBooking(
  booking: Booking,
  _user: AppUser,
  updates: {
    date: string;
    timeSlot: string;
    stylistId: string;
    stylistName: string;
    notes: string;
  }
): Promise<Booking> {
  const db = requireDb();
  const nowIso = new Date().toISOString();

  await updateDoc(doc(db, 'bookings', booking.id), {
    date: updates.date,
    timeSlot: updates.timeSlot,
    stylistId: updates.stylistId,
    stylistName: updates.stylistName,
    notes: updates.notes.trim().slice(0, 500),
    updatedAt: serverTimestamp(),
  });

  try {
    const slotQ = query(collection(db, 'salonSlots'), where('bookingId', '==', booking.id));
    const snap = await getDocs(slotQ);
    if (!snap.empty) {
      await updateDoc(snap.docs[0].ref, {
        date: updates.date,
        timeSlot: updates.timeSlot,
        stylistId: updates.stylistId,
        updatedAt: serverTimestamp(),
      });
    }
  } catch {
    // Non-fatal
  }

  return {
    ...booking,
    ...updates,
    updatedAt: nowIso,
  };
}

export async function syncUserProfileToFirestore(user: AppUser): Promise<void> {
  if (!firestoreDb) return;
  const ref = doc(firestoreDb, 'users', user.uid);
  const snap = await getDoc(ref);
  if (!snap.exists()) {
    await setDoc(ref, {
      displayName: user.displayName,
      email: user.email,
      phone: user.phone ?? '',
      favoriteSalonIds: user.favoriteSalonIds ?? [],
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } else {
    await updateDoc(ref, {
      displayName: user.displayName,
      phone: user.phone ?? '',
      favoriteSalonIds: user.favoriteSalonIds ?? [],
      updatedAt: serverTimestamp(),
    });
  }
}

export async function loadUserProfileFromFirestore(uid: string): Promise<Partial<AppUser> | null> {
  if (!firestoreDb) return null;
  const snap = await getDoc(doc(firestoreDb, 'users', uid));
  if (!snap.exists()) return null;
  const data = snap.data();
  return {
    displayName: data.displayName ?? '',
    email: data.email ?? '',
    phone: data.phone ?? '',
    favoriteSalonIds: Array.isArray(data.favoriteSalonIds) ? data.favoriteSalonIds : [],
  };
}

export async function deleteUserProfileFromFirestore(uid: string): Promise<void> {
  if (!firestoreDb) return;
  await deleteDoc(doc(firestoreDb, 'users', uid));
}

// ============================================================================
// Partner Onboarding ("List Your Salon") & Admin Verification Queue
// ============================================================================

export type SubmitSalonApplicationInput = Omit<
  SalonApplication,
  'id' | 'ownerUid' | 'status' | 'reviewNotes' | 'approvedSalonId' | 'createdAt' | 'updatedAt'
>;

function slugifySalonName(name: string): string {
  const base = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
  const suffix = Math.floor(1000 + Math.random() * 9000);
  return `${base || 'salon'}-${suffix}`;
}

function mapDocToApplication(id: string, data: Record<string, unknown>): SalonApplication {
  const kycRaw = (data.kyc as Record<string, string> | undefined) ?? {};
  return {
    id,
    ownerUid: String(data.ownerUid ?? ''),
    ownerName: String(data.ownerName ?? ''),
    ownerEmail: String(data.ownerEmail ?? ''),
    ownerPhone: String(data.ownerPhone ?? ''),
    salonName: String(data.salonName ?? ''),
    tagline: String(data.tagline ?? ''),
    description: String(data.description ?? ''),
    category: (data.category as SalonApplication['category']) ?? 'Haircuts',
    categories: Array.isArray(data.categories)
      ? (data.categories as SalonApplication['categories'])
      : ['Haircuts'],
    address: String(data.address ?? ''),
    neighborhood: String(data.neighborhood ?? ''),
    city: String(data.city ?? ''),
    pincode: String(data.pincode ?? ''),
    openHours: String(data.openHours ?? ''),
    priceTier: (data.priceTier as SalonApplication['priceTier']) ?? '₹₹',
    imageUrl: String(data.imageUrl ?? ''),
    highlights: Array.isArray(data.highlights) ? (data.highlights as string[]) : [],
    services: Array.isArray(data.services) ? (data.services as SalonApplication['services']) : [],
    stylists: Array.isArray(data.stylists) ? (data.stylists as SalonApplication['stylists']) : [],
    kyc: {
      businessRegType:
        (kycRaw.businessRegType as SalonApplication['kyc']['businessRegType']) ??
        'Shop & Establishment / Gumasta',
      registrationNumber: String(kycRaw.registrationNumber ?? ''),
      gstin: String(kycRaw.gstin ?? ''),
      panNumber: String(kycRaw.panNumber ?? ''),
    },
    status: (data.status as SalonApplication['status']) ?? 'pending',
    reviewNotes: String(data.reviewNotes ?? ''),
    approvedSalonId: String(data.approvedSalonId ?? ''),
    createdAt: timestampToIso(data.createdAt),
    updatedAt: timestampToIso(data.updatedAt),
  };
}

export async function submitSalonApplication(
  user: AppUser,
  input: SubmitSalonApplicationInput
): Promise<SalonApplication> {
  const db = requireDb();
  const nowIso = new Date().toISOString();
  const cleanPayload = {
    ownerUid: user.uid,
    ownerName: input.ownerName.trim(),
    ownerEmail: input.ownerEmail.trim().toLowerCase(),
    ownerPhone: input.ownerPhone.trim(),
    salonName: input.salonName.trim(),
    tagline: input.tagline.trim(),
    description: input.description.trim(),
    category: input.category,
    categories: input.categories.length > 0 ? input.categories : [input.category],
    address: input.address.trim(),
    neighborhood: input.neighborhood.trim(),
    city: input.city.trim(),
    pincode: input.pincode.trim(),
    openHours: input.openHours.trim(),
    priceTier: input.priceTier,
    imageUrl: input.imageUrl.trim(),
    highlights: input.highlights.slice(0, 8),
    services: input.services.slice(0, 30),
    stylists: input.stylists.slice(0, 20),
    kyc: {
      businessRegType: input.kyc.businessRegType,
      registrationNumber: input.kyc.registrationNumber.trim().toUpperCase(),
      gstin: input.kyc.gstin.trim().toUpperCase(),
      panNumber: input.kyc.panNumber.trim().toUpperCase(),
    },
    status: 'pending' as const,
    reviewNotes: '',
    approvedSalonId: '',
  };

  const appRef = doc(collection(db, 'salonApplications'));
  await setDoc(appRef, {
    ...cleanPayload,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  return {
    ...cleanPayload,
    id: appRef.id,
    createdAt: nowIso,
    updatedAt: nowIso,
  };
}

export async function fetchMySalonApplications(user: AppUser): Promise<SalonApplication[]> {
  const db = requireDb();
  const q = query(collection(db, 'salonApplications'), where('ownerUid', '==', user.uid));
  const snap = await getDocs(q);
  return snap.docs
    .map((d) => mapDocToApplication(d.id, d.data()))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function fetchAllSalonApplications(_user: AppUser): Promise<SalonApplication[]> {
  const db = requireDb();
  const snap = await getDocs(collection(db, 'salonApplications'));
  return snap.docs
    .map((d) => mapDocToApplication(d.id, d.data()))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function approveSalonApplication(
  _user: AppUser,
  application: SalonApplication,
  reviewNotes: string
): Promise<{ application: SalonApplication; salon: Salon }> {
  const db = requireDb();
  const nowIso = new Date().toISOString();
  const salonId = application.approvedSalonId || slugifySalonName(application.salonName);
  const startingPrice =
    application.services.length > 0
      ? Math.min(...application.services.map((s) => s.price))
      : 499;

  const cityCoords = getCityCoordinates(application.city);
  const salonData: Omit<Salon, 'id'> = {
    name: application.salonName,
    tagline: application.tagline,
    description: application.description,
    category: application.category,
    categories: application.categories,
    address: `${application.address}, PIN ${application.pincode}`,
    neighborhood: application.neighborhood,
    city: application.city,
    latitude: cityCoords.latitude,
    longitude: cityCoords.longitude,
    distanceKm: 1.4,
    rating: 5.0,
    reviewCount: 1,
    priceTier: application.priceTier,
    startingPrice,
    openHours: application.openHours,
    isOpenNow: true,
    nextAvailableLabel: 'Today · Open slots',
    verified: true,
    ownerUid: application.ownerUid,
    imageUrl: application.imageUrl || DEFAULT_SALON_COVER_URL,
    highlights:
      application.highlights.length > 0
        ? application.highlights
        : ['Verified partner studio', 'Instant booking confirmation'],
    services: application.services,
    stylists: application.stylists,
  };

  const cleanNotes = reviewNotes.trim().slice(0, 500);
  const batch = writeBatch(db);
  batch.set(doc(db, 'salons', salonId), salonData);
  batch.update(doc(db, 'salonApplications', application.id), {
    status: 'approved',
    approvedSalonId: salonId,
    reviewNotes: cleanNotes,
    updatedAt: serverTimestamp(),
  });
  await batch.commit();

  return {
    salon: { ...salonData, id: salonId },
    application: {
      ...application,
      status: 'approved',
      approvedSalonId: salonId,
      reviewNotes: cleanNotes,
      updatedAt: nowIso,
    },
  };
}

export async function rejectSalonApplication(
  _user: AppUser,
  application: SalonApplication,
  reviewNotes: string
): Promise<SalonApplication> {
  const db = requireDb();
  const nowIso = new Date().toISOString();
  const cleanNotes =
    reviewNotes.trim().slice(0, 500) || 'Please review your KYC/license details and resubmit.';

  await updateDoc(doc(db, 'salonApplications', application.id), {
    status: 'rejected',
    reviewNotes: cleanNotes,
    updatedAt: serverTimestamp(),
  });

  return {
    ...application,
    status: 'rejected',
    reviewNotes: cleanNotes,
    updatedAt: nowIso,
  };
}
