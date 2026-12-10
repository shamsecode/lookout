import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import {
  cancelBooking as repoCancelBooking,
  createBooking as repoCreateBooking,
  CreateBookingInput,
  fetchSalons,
  fetchUserBookings,
  rescheduleBooking as repoRescheduleBooking,
} from '@/services/salonRepository';
import { Booking, Salon } from '@/types/salon';

interface BookingContextValue {
  salons: Salon[];
  salonsLoading: boolean;
  bookings: Booking[];
  bookingsLoading: boolean;
  refreshSalons: () => Promise<void>;
  refreshBookings: () => Promise<void>;
  bookAppointment: (input: Omit<CreateBookingInput, 'user'>) => Promise<Booking>;
  cancelAppointment: (booking: Booking) => Promise<void>;
  rescheduleAppointment: (
    booking: Booking,
    updates: {
      date: string;
      timeSlot: string;
      stylistId: string;
      stylistName: string;
      notes: string;
    }
  ) => Promise<Booking>;
}

const BookingContext = createContext<BookingContextValue | null>(null);

export function BookingProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const [salons, setSalons] = useState<Salon[]>([]);
  const [salonsLoading, setSalonsLoading] = useState(true);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [bookingsLoading, setBookingsLoading] = useState(false);

  const refreshSalons = useCallback(async () => {
    setSalonsLoading(true);
    try {
      const data = await fetchSalons();
      setSalons(data);
    } finally {
      setSalonsLoading(false);
    }
  }, []);

  const refreshBookings = useCallback(async () => {
    if (!user) {
      setBookings([]);
      return;
    }
    setBookingsLoading(true);
    try {
      const data = await fetchUserBookings(user);
      setBookings(data);
    } finally {
      setBookingsLoading(false);
    }
  }, [user]);

  useEffect(() => {
    let active = true;
    fetchSalons()
      .then((data) => {
        if (active) setSalons(data);
      })
      .finally(() => {
        if (active) setSalonsLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    if (!user) {
      Promise.resolve().then(() => {
        if (active) {
          setBookings([]);
          setBookingsLoading(false);
        }
      });
      return () => {
        active = false;
      };
    }
    fetchUserBookings(user)
      .then((data) => {
        if (active) setBookings(data);
      })
      .finally(() => {
        if (active) setBookingsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [user]);

  const bookAppointment = useCallback(
    async (input: Omit<CreateBookingInput, 'user'>): Promise<Booking> => {
      if (!user) {
        throw new Error('Please sign in to confirm your appointment.');
      }
      const created = await repoCreateBooking({ ...input, user });
      setBookings((prev) => [created, ...prev]);
      return created;
    },
    [user]
  );

  const cancelAppointment = useCallback(
    async (booking: Booking) => {
      if (!user) return;
      const updated = await repoCancelBooking(booking, user);
      setBookings((prev) => prev.map((b) => (b.id === updated.id ? updated : b)));
    },
    [user]
  );

  const rescheduleAppointment = useCallback(
    async (
      booking: Booking,
      updates: {
        date: string;
        timeSlot: string;
        stylistId: string;
        stylistName: string;
        notes: string;
      }
    ) => {
      if (!user) {
        throw new Error('Please sign in to reschedule.');
      }
      const updated = await repoRescheduleBooking(booking, user, updates);
      setBookings((prev) => prev.map((b) => (b.id === updated.id ? updated : b)));
      return updated;
    },
    [user]
  );

  return (
    <BookingContext.Provider
      value={{
        salons,
        salonsLoading,
        bookings,
        bookingsLoading,
        refreshSalons,
        refreshBookings,
        bookAppointment,
        cancelAppointment,
        rescheduleAppointment,
      }}
    >
      {children}
    </BookingContext.Provider>
  );
}

export function useBookings() {
  const ctx = useContext(BookingContext);
  if (!ctx) throw new Error('useBookings must be used inside BookingProvider');
  return ctx;
}
