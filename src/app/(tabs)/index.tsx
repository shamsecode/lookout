import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CategoryStrip } from '@/components/CategoryStrip';
import { LocationPickerModal } from '@/components/LocationPickerModal';
import { SalonCard } from '@/components/SalonCard';
import { ThemeToggleButton } from '@/components/ThemeToggleButton';
import { openPlayStore } from '@/constants/links';
import { useAuth } from '@/context/AuthContext';
import { useBookings } from '@/context/BookingContext';
import { useTheme } from '@/context/ThemeContext';
import { useResponsive } from '@/hooks/useResponsive';
import { useUserLocation } from '@/hooks/useUserLocation';
import { fontFamily, radius, shadows, ThemeColors } from '@/theme/tokens';
import { ServiceCategory } from '@/types/salon';
import { haversineDistanceKm } from '@/utils/location';

type SortOption = 'rating' | 'distance' | 'price';

export default function ExploreScreen() {
  const { salons, salonsLoading, refreshSalons } = useBookings();
  const { user, toggleFavoriteSalon } = useAuth();
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const { isWide, gridColumns, maxContainerWidth, horizontalPadding } = useResponsive();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<ServiceCategory>('All');
  const [onlyOpenNow, setOnlyOpenNow] = useState(false);
  const [onlyFavorites, setOnlyFavorites] = useState(false);
  const [sortBy, setSortBy] = useState<SortOption>('distance');
  const [locationModalOpen, setLocationModalOpen] = useState(false);

  const {
    location,
    detecting,
    locationError,
    detectCurrentLocation,
    selectCity,
    selectAllIndia,
    setRadiusKm,
  } = useUserLocation();

  const hasCoords = location.latitude !== null && location.longitude !== null;

  const { displayedSalons, expandedFallback } = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const favs = user?.favoriteSalonIds ?? [];

    const withDistances = salons.map((salon) => ({
      salon,
      liveDistanceKm:
        hasCoords && location.latitude !== null && location.longitude !== null
          ? haversineDistanceKm(
              location.latitude,
              location.longitude,
              salon.latitude,
              salon.longitude
            )
          : null,
    }));

    const baseFiltered = withDistances.filter(({ salon }) => {
      if (selectedCategory !== 'All' && !salon.categories.includes(selectedCategory)) {
        return false;
      }
      if (onlyOpenNow && !salon.isOpenNow) return false;
      if (onlyFavorites && !favs.includes(salon.id)) return false;

      if (q) {
        const matchSalon =
          salon.name.toLowerCase().includes(q) ||
          salon.neighborhood.toLowerCase().includes(q) ||
          salon.city.toLowerCase().includes(q) ||
          salon.tagline.toLowerCase().includes(q) ||
          salon.categories.some((c) => c.toLowerCase().includes(q)) ||
          salon.services.some((srv) => srv.name.toLowerCase().includes(q)) ||
          salon.stylists.some((st) => st.name.toLowerCase().includes(q));
        if (!matchSalon) return false;
      }
      return true;
    });

    // Apply nearby location radius filter when GPS or a city is active
    let locationFiltered = baseFiltered;
    let usedFallback = false;

    if (hasCoords && location.radiusKm > 0) {
      const withinRadius = baseFiltered.filter(({ salon, liveDistanceKm }) => {
        if (location.mode === 'city' && location.city && salon.city === location.city) {
          return true;
        }
        return liveDistanceKm !== null && liveDistanceKm <= location.radiusKm;
      });

      if (withinRadius.length > 0) {
        locationFiltered = withinRadius;
      } else if (baseFiltered.length > 0) {
        // User is outside current salon coverage radius — show closest salons across India
        locationFiltered = baseFiltered;
        usedFallback = true;
      }
    }

    const sorted = [...locationFiltered].sort((a, b) => {
      if (sortBy === 'distance') {
        const aDist = a.liveDistanceKm ?? a.salon.distanceKm;
        const bDist = b.liveDistanceKm ?? b.salon.distanceKm;
        return aDist - bDist;
      }
      if (sortBy === 'price') return a.salon.startingPrice - b.salon.startingPrice;
      return b.salon.rating - a.salon.rating || b.salon.reviewCount - a.salon.reviewCount;
    });

    return { displayedSalons: sorted, expandedFallback: usedFallback };
  }, [
    salons,
    searchQuery,
    selectedCategory,
    onlyOpenNow,
    onlyFavorites,
    sortBy,
    user,
    hasCoords,
    location,
  ]);

  const cardWidthPercent =
    gridColumns === 3 ? '31.9%' : gridColumns === 2 ? '48.7%' : '100%';

  return (
    <SafeAreaView style={styles.safe} edges={isWide ? [] : ['top']}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={salonsLoading} onRefresh={refreshSalons} tintColor={colors.accent} />
        }
      >
        <View
          style={[
            styles.container,
            { maxWidth: maxContainerWidth, paddingHorizontal: horizontalPadding },
          ]}
        >
          {/* Mobile Brand Header */}
          {!isWide ? (
            <View style={styles.mobileHeader}>
              <View style={styles.brandRow}>
                <View style={styles.brandDot} />
                <Text style={styles.mobileBrand}>Lookout</Text>
              </View>
              <ThemeToggleButton />
            </View>
          ) : null}

          {/* Hero Banner */}
          <View style={[styles.hero, isWide && styles.heroWide]}>
            <View style={styles.heroCopy}>
              <View style={styles.locationRow}>
                <Pressable
                  onPress={() => setLocationModalOpen(true)}
                  style={({ pressed }) => [styles.locationPill, pressed && { opacity: 0.8 }]}
                >
                  <Ionicons name="location" size={14} color={colors.accent} />
                  <Text style={styles.locationText}>
                    {location.mode === 'all'
                      ? 'All India · Pick city'
                      : location.radiusKm > 0
                        ? `${location.label} · Within ${location.radiusKm} km`
                        : location.label}
                  </Text>
                  <Ionicons name="chevron-down" size={14} color={colors.inkMuted} />
                </Pressable>

                <Pressable
                  onPress={() => {
                    setSortBy('distance');
                    detectCurrentLocation();
                  }}
                  disabled={detecting}
                  style={({ pressed }) => [
                    styles.nearMeBtn,
                    location.mode === 'gps' && styles.nearMeBtnActive,
                    pressed && { opacity: 0.85 },
                  ]}
                >
                  {detecting ? (
                    <ActivityIndicator size="small" color={colors.accent} />
                  ) : (
                    <Ionicons
                      name="locate"
                      size={14}
                      color={location.mode === 'gps' ? colors.white : colors.accent}
                    />
                  )}
                  <Text
                    style={[
                      styles.nearMeText,
                      location.mode === 'gps' && styles.nearMeTextActive,
                    ]}
                  >
                    {detecting ? 'Locating...' : location.mode === 'gps' ? 'GPS Active' : 'Near me'}
                  </Text>
                </Pressable>
              </View>

              {locationError ? (
                <Text style={styles.locationErrInline}>{locationError}</Text>
              ) : null}
              <Text style={[styles.heroTitle, isWide && styles.heroTitleWide]}>
                Book your next ritual, effortlessly.
              </Text>
              <Text style={styles.heroSubtitle}>
                Discover independent hair studios, master barbers, nail ateliers, and head spas — compare stylists and reserve real-time slots in seconds.
              </Text>
            </View>

            {/* Search Bar */}
            <View style={[styles.searchBox, isWide && styles.searchBoxWide]}>
              <Ionicons name="search-outline" size={20} color={colors.inkMuted} />
              <TextInput
                value={searchQuery}
                onChangeText={setSearchQuery}
                placeholder="Search salons, balayage, barber, Bandra, Indiranagar, Delhi..."
                placeholderTextColor={colors.inkMuted}
                style={styles.searchInput}
                returnKeyType="search"
              />
              {searchQuery.length > 0 ? (
                <Pressable onPress={() => setSearchQuery('')} hitSlop={8}>
                  <Ionicons name="close-circle" size={18} color={colors.inkMuted} />
                </Pressable>
              ) : null}
            </View>
          </View>

          {/* Categories */}
          <View style={styles.sectionGap}>
            <CategoryStrip selected={selectedCategory} onSelect={setSelectedCategory} />
          </View>

          {/* Filter & Sort Controls */}
          <View style={styles.controlsRow}>
            <View style={styles.filterGroup}>
              <Pressable
                onPress={() => setOnlyOpenNow((v) => !v)}
                style={[styles.togglePill, onlyOpenNow && styles.togglePillActive]}
              >
                <View
                  style={[
                    styles.miniDot,
                    { backgroundColor: onlyOpenNow ? colors.white : colors.sage },
                  ]}
                />
                <Text style={[styles.toggleText, onlyOpenNow && styles.toggleTextActive]}>
                  Open now
                </Text>
              </Pressable>

              <Pressable
                onPress={() => setOnlyFavorites((v) => !v)}
                style={[styles.togglePill, onlyFavorites && styles.togglePillActive]}
              >
                <Ionicons
                  name={onlyFavorites ? 'heart' : 'heart-outline'}
                  size={14}
                  color={onlyFavorites ? colors.white : colors.accent}
                />
                <Text style={[styles.toggleText, onlyFavorites && styles.toggleTextActive]}>
                  Saved
                </Text>
              </Pressable>
            </View>

            <View style={styles.sortGroup}>
              <Text style={styles.sortLabel}>Sort:</Text>
              {(['rating', 'distance', 'price'] as SortOption[]).map((opt) => {
                const active = sortBy === opt;
                const label =
                  opt === 'rating' ? 'Top rated' : opt === 'distance' ? 'Nearest' : 'Price';
                return (
                  <Pressable
                    key={opt}
                    onPress={() => setSortBy(opt)}
                    style={[styles.sortPill, active && styles.sortPillActive]}
                  >
                    <Text style={[styles.sortText, active && styles.sortTextActive]}>{label}</Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          {/* Nearby Fallback Info Banner */}
          {expandedFallback ? (
            <View style={styles.fallbackBanner}>
              <Ionicons name="navigate-outline" size={16} color={colors.accent} />
              <Text style={styles.fallbackText}>
                No partner salons within {location.radiusKm} km of {location.label} yet — showing
                the closest studios across India sorted by distance.
              </Text>
              <Pressable onPress={selectAllIndia} style={styles.fallbackLinkBtn}>
                <Text style={styles.fallbackLinkText}>All India</Text>
              </Pressable>
            </View>
          ) : null}

          {/* Results Count */}
          <View style={styles.resultsHeader}>
            <Text style={styles.resultsTitle}>
              {selectedCategory !== 'All'
                ? `${selectedCategory} Studios`
                : location.mode === 'all'
                  ? 'Featured Salons'
                  : expandedFallback
                    ? 'Closest Salons Across India'
                    : `Nearby Salons · ${location.label}`}
            </Text>
            <Text style={styles.resultsCount}>
              {displayedSalons.length} {displayedSalons.length === 1 ? 'salon' : 'salons'} available
            </Text>
          </View>

          {/* Grid */}
          {salonsLoading && salons.length === 0 ? (
            <View style={styles.loadingState}>
              <ActivityIndicator size="large" color={colors.accent} />
              <Text style={styles.loadingText}>Loading curated salons...</Text>
            </View>
          ) : displayedSalons.length === 0 ? (
            <View style={styles.emptyCard}>
              <Ionicons name="search-outline" size={34} color={colors.inkMuted} />
              <Text style={styles.emptyTitle}>No salons match your filters</Text>
              <Text style={styles.emptySubtitle}>
                Try clearing your search, expanding your distance radius, or switching categories.
              </Text>
              <Pressable
                onPress={() => {
                  setSearchQuery('');
                  setSelectedCategory('All');
                  setOnlyOpenNow(false);
                  setOnlyFavorites(false);
                  selectAllIndia();
                }}
                style={styles.resetBtn}
              >
                <Text style={styles.resetBtnText}>Reset all filters</Text>
              </Pressable>
            </View>
          ) : (
            <View style={styles.grid}>
              {displayedSalons.map(({ salon, liveDistanceKm }) => (
                <View key={salon.id} style={{ width: cardWidthPercent }}>
                  <SalonCard
                    salon={salon}
                    distanceKm={liveDistanceKm}
                    isFavorite={user?.favoriteSalonIds.includes(salon.id) ?? false}
                    onToggleFavorite={() => {
                      if (!user) {
                        router.push('/auth');
                      } else {
                        toggleFavoriteSalon(salon.id);
                      }
                    }}
                    onPress={() => router.push(`/salon/${salon.id}`)}
                  />
                </View>
              ))}
            </View>
          )}

          {/* Android App Download Banner (Web only) */}
          {Platform.OS === 'web' ? (
            <View style={styles.appBanner}>
              <View style={styles.appBannerIcon}>
                <Ionicons name="logo-google-playstore" size={24} color={colors.white} />
              </View>
              <View style={{ flex: 1, gap: 3 }}>
                <Text style={styles.appBannerTitle}>Get the Lookout Android App</Text>
                <Text style={styles.appBannerSub}>
                  Install Lookout from Google Play for faster nearby booking and instant access to your appointments.
                </Text>
              </View>
              <Pressable
                onPress={openPlayStore}
                style={({ pressed }) => [styles.playBtn, pressed && { opacity: 0.88 }]}
              >
                <Ionicons name="logo-google-playstore" size={16} color={colors.white} />
                <Text style={styles.playBtnText}>Get on Google Play</Text>
              </Pressable>
            </View>
          ) : null}

          {/* Partner CTA Banner */}
          <View style={styles.partnerBanner}>
            <View style={{ flex: 1, gap: 4 }}>
              <Text style={styles.partnerTitle}>Own a salon or studio in India?</Text>
              <Text style={styles.partnerSub}>
                Apply with your services menu and business KYC to get verified and start receiving bookings on Lookout.
              </Text>
            </View>
            <Pressable
              onPress={() => router.push('/partner/apply')}
              style={({ pressed }) => [styles.partnerBtn, pressed && { opacity: 0.85 }]}
            >
              <Ionicons name="storefront-outline" size={16} color={colors.onInk} />
              <Text style={styles.partnerBtnText}>List Your Salon</Text>
            </Pressable>
          </View>

          {/* Footer Legal Link */}
          <View style={styles.footerLinks}>
            <Text style={styles.footerBrand}>© 2026 Lookout India</Text>
            {Platform.OS === 'web' ? (
              <>
                <Text style={styles.footerDot}>·</Text>
                <Pressable onPress={openPlayStore} hitSlop={8}>
                  <Text style={styles.footerLink}>Android App</Text>
                </Pressable>
              </>
            ) : null}
            <Text style={styles.footerDot}>·</Text>
            <Pressable onPress={() => router.push('/privacy')} hitSlop={8}>
              <Text style={styles.footerLink}>Privacy Policy</Text>
            </Pressable>
          </View>
        </View>
      </ScrollView>

      <LocationPickerModal
        visible={locationModalOpen}
        onClose={() => setLocationModalOpen(false)}
        location={location}
        detecting={detecting}
        locationError={locationError}
        onDetectGps={async () => {
          setSortBy('distance');
          return detectCurrentLocation();
        }}
        onSelectCity={(c) => {
          setSortBy('distance');
          selectCity(c);
        }}
        onSelectAllIndia={selectAllIndia}
        onChangeRadius={setRadiusKm}
      />
    </SafeAreaView>
  );
}

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  scrollContent: {
    paddingBottom: 48,
    alignItems: 'center',
  },
  container: {
    width: '100%',
  },
  mobileHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 10,
    paddingBottom: 8,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  brandDot: {
    width: 9,
    height: 9,
    borderRadius: 5,
    backgroundColor: colors.accent,
  },
  mobileBrand: {
    fontFamily: fontFamily.display,
    fontSize: 24,
    fontWeight: '700',
    color: colors.ink,
  },
  hero: {
    marginTop: 12,
    padding: 20,
    borderRadius: radius.xl,
    backgroundColor: colors.surfaceWarm,
    borderWidth: 1,
    borderColor: colors.warmBorder,
    gap: 16,
  },
  heroWide: {
    marginTop: 26,
    padding: 32,
    gap: 20,
  },
  heroCopy: {
    gap: 8,
    maxWidth: 720,
  },
  locationRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 8,
  },
  locationPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'flex-start',
    backgroundColor: colors.surface,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
  },
  locationText: {
    fontSize: 12.5,
    fontWeight: '600',
    color: colors.ink,
  },
  nearMeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: colors.surface,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.accent,
  },
  nearMeBtnActive: {
    backgroundColor: colors.accent,
  },
  nearMeText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: colors.accent,
  },
  nearMeTextActive: {
    color: colors.white,
  },
  locationErrInline: {
    fontSize: 12.5,
    color: colors.danger,
    fontWeight: '500',
  },
  fallbackBanner: {
    marginTop: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: colors.surfaceWarm,
    borderWidth: 1,
    borderColor: colors.warmBorder,
    borderRadius: radius.lg,
    paddingHorizontal: 14,
    paddingVertical: 11,
  },
  fallbackText: {
    flex: 1,
    fontSize: 13,
    color: colors.inkSecondary,
    lineHeight: 18,
  },
  fallbackLinkBtn: {
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.borderStrong,
  },
  fallbackLinkText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.ink,
  },
  heroTitle: {
    fontFamily: fontFamily.display,
    fontSize: 30,
    lineHeight: 36,
    fontWeight: '700',
    color: colors.ink,
    letterSpacing: -0.5,
  },
  heroTitleWide: {
    fontSize: 40,
    lineHeight: 46,
  },
  heroSubtitle: {
    fontSize: 14.5,
    lineHeight: 21,
    color: colors.inkSecondary,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadows.subtle,
  },
  searchBoxWide: {
    maxWidth: 660,
    paddingHorizontal: 18,
    paddingVertical: 14,
  },
  searchInput: {
    flex: 1,
    fontSize: 14.5,
    color: colors.ink,
    paddingVertical: 0,
  },
  sectionGap: {
    marginTop: 18,
  },
  controlsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    marginTop: 14,
  },
  filterGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  togglePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  togglePillActive: {
    backgroundColor: colors.accent,
    borderColor: colors.accent,
  },
  miniDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  toggleText: {
    fontSize: 12.5,
    fontWeight: '600',
    color: colors.inkSecondary,
  },
  toggleTextActive: {
    color: colors.white,
  },
  sortGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  sortLabel: {
    fontSize: 12.5,
    color: colors.inkMuted,
    marginRight: 2,
  },
  sortPill: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: radius.pill,
    backgroundColor: 'transparent',
  },
  sortPillActive: {
    backgroundColor: colors.surfaceMuted,
  },
  sortText: {
    fontSize: 12.5,
    fontWeight: '500',
    color: colors.inkMuted,
  },
  sortTextActive: {
    color: colors.ink,
    fontWeight: '700',
  },
  resultsHeader: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    marginTop: 22,
    marginBottom: 14,
  },
  resultsTitle: {
    fontFamily: fontFamily.display,
    fontSize: 22,
    fontWeight: '700',
    color: colors.ink,
  },
  resultsCount: {
    fontSize: 13,
    color: colors.inkMuted,
    fontWeight: '500',
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 18,
  },
  loadingState: {
    paddingVertical: 64,
    alignItems: 'center',
    gap: 12,
  },
  loadingText: {
    fontSize: 14,
    color: colors.inkMuted,
  },
  emptyCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 36,
    alignItems: 'center',
    gap: 8,
  },
  emptyTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: colors.ink,
    marginTop: 4,
  },
  emptySubtitle: {
    fontSize: 14,
    color: colors.inkSecondary,
    textAlign: 'center',
  },
  resetBtn: {
    marginTop: 10,
    backgroundColor: colors.ink,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: radius.pill,
  },
  resetBtnText: {
    color: colors.onInk,
    fontSize: 13.5,
    fontWeight: '600',
  },
  appBanner: {
    marginTop: 28,
    backgroundColor: colors.surfaceWarm,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.warmBorder,
    padding: 20,
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 16,
    ...shadows.subtle,
  },
  appBannerIcon: {
    width: 48,
    height: 48,
    borderRadius: radius.md,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  appBannerTitle: {
    fontFamily: fontFamily.display,
    fontSize: 20,
    fontWeight: '700',
    color: colors.ink,
  },
  appBannerSub: {
    fontSize: 13.5,
    lineHeight: 20,
    color: colors.inkSecondary,
    maxWidth: 520,
  },
  playBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.accent,
    paddingVertical: 12,
    paddingHorizontal: 18,
    borderRadius: radius.pill,
  },
  playBtnText: {
    color: colors.white,
    fontSize: 14,
    fontWeight: '700',
  },
  partnerBanner: {
    marginTop: 18,
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 22,
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 16,
    ...shadows.subtle,
  },
  partnerTitle: {
    fontFamily: fontFamily.display,
    fontSize: 21,
    fontWeight: '700',
    color: colors.ink,
  },
  partnerSub: {
    fontSize: 13.5,
    lineHeight: 20,
    color: colors.inkSecondary,
    maxWidth: 560,
  },
  partnerBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.ink,
    paddingVertical: 12,
    paddingHorizontal: 18,
    borderRadius: radius.pill,
  },
  partnerBtnText: {
    color: colors.onInk,
    fontSize: 14,
    fontWeight: '600',
  },
  footerLinks: {
    marginTop: 22,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  footerBrand: {
    fontSize: 12.5,
    color: colors.inkMuted,
  },
  footerDot: {
    fontSize: 12.5,
    color: colors.inkMuted,
  },
  footerLink: {
    fontSize: 12.5,
    fontWeight: '600',
    color: colors.accent,
  },
});
