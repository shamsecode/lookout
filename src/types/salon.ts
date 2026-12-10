export type ServiceCategory =
  | 'All'
  | 'Haircuts'
  | 'Coloring'
  | 'Barber'
  | 'Nails'
  | 'Spa & Facial'
  | 'Styling';

export interface SalonService {
  id: string;
  name: string;
  category: Exclude<ServiceCategory, 'All'>;
  description: string;
  durationMin: number;
  price: number;
  popular?: boolean;
}

export interface Stylist {
  id: string;
  name: string;
  role: string;
  specialty: string;
  rating: number;
  yearsExp: number;
  avatarUrl: string;
  serviceCategories: Exclude<ServiceCategory, 'All'>[];
}

export interface Salon {
  id: string;
  name: string;
  tagline: string;
  description: string;
  category: Exclude<ServiceCategory, 'All'>;
  categories: Exclude<ServiceCategory, 'All'>[];
  address: string;
  neighborhood: string;
  city: string;
  latitude: number;
  longitude: number;
  distanceKm: number;
  rating: number;
  reviewCount: number;
  priceTier: '₹' | '₹₹' | '₹₹₹';
  startingPrice: number;
  openHours: string;
  isOpenNow: boolean;
  nextAvailableLabel: string;
  verified: boolean;
  ownerUid?: string;
  imageUrl: string;
  highlights: string[];
  services: SalonService[];
  stylists: Stylist[];
}

export type BookingStatus = 'confirmed' | 'cancelled' | 'completed';

export interface Booking {
  id: string;
  userId: string;
  userName: string;
  userEmail: string;
  salonId: string;
  salonName: string;
  salonAddress: string;
  salonImageUrl: string;
  stylistId: string;
  stylistName: string;
  serviceIds: string[];
  serviceNames: string[];
  totalDurationMin: number;
  totalPrice: number;
  date: string; // YYYY-MM-DD
  timeSlot: string; // HH:MM (24h)
  status: BookingStatus;
  notes: string;
  referenceCode: string;
  createdAt: string; // ISO string in app state
  updatedAt: string;
}

export interface BookedSlot {
  id: string;
  salonId: string;
  stylistId: string;
  date: string;
  timeSlot: string;
  bookingId: string;
  bookedByUid: string;
  status: 'booked' | 'released';
}

export interface AppUser {
  uid: string;
  displayName: string;
  email: string;
  phone?: string;
  favoriteSalonIds: string[];
  isAdmin?: boolean;
}

export type BusinessRegType =
  | 'Shop & Establishment / Gumasta'
  | 'Trade License'
  | 'MSME / Udyam'
  | 'GST Registration';

export type ApplicationStatus = 'pending' | 'approved' | 'rejected';

export interface SalonKycInfo {
  businessRegType: BusinessRegType;
  registrationNumber: string;
  gstin: string;
  panNumber: string;
}

export interface SalonApplication {
  id: string;
  ownerUid: string;
  ownerName: string;
  ownerEmail: string;
  ownerPhone: string;
  salonName: string;
  tagline: string;
  description: string;
  category: Exclude<ServiceCategory, 'All'>;
  categories: Exclude<ServiceCategory, 'All'>[];
  address: string;
  neighborhood: string;
  city: string;
  pincode: string;
  openHours: string;
  priceTier: '₹' | '₹₹' | '₹₹₹';
  imageUrl: string;
  highlights: string[];
  services: SalonService[];
  stylists: Stylist[];
  kyc: SalonKycInfo;
  status: ApplicationStatus;
  reviewNotes: string;
  approvedSalonId: string;
  createdAt: string;
  updatedAt: string;
}
