import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import React, { useMemo, useState } from 'react';
import {
  Image,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button } from '@/components/Button';
import { WebTopNav } from '@/components/WebTopNav';
import { useAuth } from '@/context/AuthContext';
import { useBookings } from '@/context/BookingContext';
import { useTheme } from '@/context/ThemeContext';
import { useResponsive } from '@/hooks/useResponsive';
import { fontFamily, radius, shadows, ThemeColors } from '@/theme/tokens';
import { formatCurrency, formatDuration } from '@/utils/date';

export default function SalonDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { salons } = useBookings();
  const { user, toggleFavoriteSalon } = useAuth();
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const { isWide, isDesktop, maxContainerWidth, horizontalPadding } = useResponsive();

  const salon = useMemo(() => salons.find((s) => s.id === id), [salons, id]);
  const [customSelection, setCustomSelection] = useState<string[] | null>(null);

  const selectedServiceIds = useMemo(() => {
    if (customSelection !== null) return customSelection;
    return salon && salon.services.length > 0 ? [salon.services[0].id] : [];
  }, [customSelection, salon]);

  if (!salon) {
    return (
      <SafeAreaView style={styles.safe}>
        <WebTopNav />
        <View style={styles.notFound}>
          <Text style={styles.notFoundTitle}>Salon not found</Text>
          <Button title="Back to Explore" onPress={() => router.replace('/')} />
        </View>
      </SafeAreaView>
    );
  }

  const isFavorite = user?.favoriteSalonIds.includes(salon.id) ?? false;

  const selectedServices = salon.services.filter((s) => selectedServiceIds.includes(s.id));
  const totalPrice = selectedServices.reduce((sum, s) => sum + s.price, 0);
  const totalDuration = selectedServices.reduce((sum, s) => sum + s.durationMin, 0);

  const toggleService = (serviceId: string) => {
    const base = customSelection ?? selectedServiceIds;
    setCustomSelection(
      base.includes(serviceId) ? base.filter((item) => item !== serviceId) : [...base, serviceId]
    );
  };

  const handleContinueBooking = (preferredStylistId?: string) => {
    const ids =
      selectedServiceIds.length > 0
        ? selectedServiceIds
        : salon.services[0]
          ? [salon.services[0].id]
          : [];
    router.push({
      pathname: '/book/[salonId]',
      params: {
        salonId: salon.id,
        services: ids.join(','),
        ...(preferredStylistId ? { stylistId: preferredStylistId } : {}),
      },
    });
  };

  return (
    <SafeAreaView style={styles.safe} edges={isWide ? [] : ['top']}>
      <WebTopNav />
      <ScrollView
        contentContainerStyle={[styles.scrollContent, !isDesktop && { paddingBottom: 120 }]}
        showsVerticalScrollIndicator={false}
      >
        <View
          style={[
            styles.container,
            { maxWidth: maxContainerWidth, paddingHorizontal: horizontalPadding },
          ]}
        >
          {/* Top Action Bar */}
          <View style={styles.topBar}>
            <Pressable
              onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}
              style={styles.backBtn}
            >
              <Ionicons name="arrow-back" size={18} color={colors.ink} />
              <Text style={styles.backText}>All salons</Text>
            </Pressable>

            <Pressable
              onPress={() => {
                if (!user) router.push('/auth');
                else toggleFavoriteSalon(salon.id);
              }}
              style={styles.favBtn}
            >
              <Ionicons
                name={isFavorite ? 'heart' : 'heart-outline'}
                size={18}
                color={isFavorite ? colors.accent : colors.ink}
              />
              <Text style={styles.favText}>{isFavorite ? 'Saved' : 'Save'}</Text>
            </Pressable>
          </View>

          {/* Hero Image */}
          <View style={[styles.heroImageWrap, isWide && styles.heroImageWrapWide]}>
            <Image source={{ uri: salon.imageUrl }} style={styles.heroImage} resizeMode="cover" />
            <View style={styles.heroOverlay}>
              <View style={styles.badgeRow}>
                {salon.verified ? (
                  <View style={styles.verifiedBadge}>
                    <Ionicons name="checkmark-circle" size={14} color={colors.white} />
                    <Text style={styles.verifiedText}>Verified Studio</Text>
                  </View>
                ) : null}
                <View style={styles.openPill}>
                  <View
                    style={[
                      styles.dot,
                      { backgroundColor: salon.isOpenNow ? colors.sage : colors.inkMuted },
                    ]}
                  />
                  <Text style={styles.openPillText}>
                    {salon.isOpenNow ? 'Open now' : 'Opens tomorrow'} · {salon.openHours}
                  </Text>
                </View>
              </View>
            </View>
          </View>

          {/* Responsive Two-Column Split on Desktop */}
          <View style={[styles.contentSplit, isDesktop && styles.contentSplitDesktop]}>
            {/* Left / Main Column */}
            <View style={styles.mainCol}>
              {/* Header Info */}
              <View style={styles.headerBlock}>
                <View style={styles.titleRow}>
                  <Text style={[styles.salonName, isWide && styles.salonNameWide]}>
                    {salon.name}
                  </Text>
                  <View style={styles.ratingBox}>
                    <Ionicons name="star" size={15} color={colors.gold} />
                    <Text style={styles.ratingScore}>{salon.rating.toFixed(1)}</Text>
                    <Text style={styles.ratingReviews}>({salon.reviewCount})</Text>
                  </View>
                </View>

                <View style={styles.metaRow}>
                  <Ionicons name="location-outline" size={15} color={colors.inkMuted} />
                  <Text style={styles.addressText}>
                    {salon.address}, {salon.neighborhood}, {salon.city}
                  </Text>
                </View>

                <Text style={styles.description}>{salon.description}</Text>

                <View style={styles.highlightsRow}>
                  {salon.highlights.map((item) => (
                    <View key={item} style={styles.highlightChip}>
                      <Ionicons name="checkmark-circle-outline" size={14} color={colors.accent} />
                      <Text style={styles.highlightText}>{item}</Text>
                    </View>
                  ))}
                </View>
              </View>

              {/* Services Menu */}
              <View style={styles.section}>
                <View style={styles.sectionHeader}>
                  <Text style={styles.sectionTitle}>Services Menu</Text>
                  <Text style={styles.sectionSub}>Select one or more services to book together</Text>
                </View>

                <View style={styles.serviceList}>
                  {salon.services.map((service) => {
                    const selected = selectedServiceIds.includes(service.id);
                    return (
                      <Pressable
                        key={service.id}
                        onPress={() => toggleService(service.id)}
                        style={({ pressed }) => [
                          styles.serviceCard,
                          selected && styles.serviceCardSelected,
                          pressed && { opacity: 0.92 },
                        ]}
                      >
                        <View style={styles.serviceInfo}>
                          <View style={styles.serviceTitleRow}>
                            <Text style={styles.serviceName}>{service.name}</Text>
                            {service.popular ? (
                              <View style={styles.popularBadge}>
                                <Text style={styles.popularText}>Popular</Text>
                              </View>
                            ) : null}
                          </View>
                          <Text style={styles.serviceDesc}>{service.description}</Text>
                          <View style={styles.serviceMeta}>
                            <Text style={styles.serviceCat}>{service.category}</Text>
                            <Text style={styles.serviceDot}>·</Text>
                            <Ionicons name="time-outline" size={13} color={colors.inkMuted} />
                            <Text style={styles.serviceDuration}>
                              {formatDuration(service.durationMin)}
                            </Text>
                          </View>
                        </View>

                        <View style={styles.serviceRight}>
                          <Text style={styles.servicePrice}>{formatCurrency(service.price)}</Text>
                          <View style={[styles.selectCircle, selected && styles.selectCircleActive]}>
                            <Ionicons
                              name={selected ? 'checkmark' : 'add'}
                              size={16}
                              color={selected ? colors.white : colors.ink}
                            />
                          </View>
                        </View>
                      </Pressable>
                    );
                  })}
                </View>
              </View>

              {/* Stylists Roster */}
              <View style={styles.section}>
                <View style={styles.sectionHeader}>
                  <Text style={styles.sectionTitle}>Meet the Stylists</Text>
                  <Text style={styles.sectionSub}>Book with your preferred specialist</Text>
                </View>

                <View style={styles.stylistGrid}>
                  {salon.stylists.map((stylist) => (
                    <View key={stylist.id} style={styles.stylistCard}>
                      <Image source={{ uri: stylist.avatarUrl }} style={styles.stylistAvatar} />
                      <View style={styles.stylistInfo}>
                        <View style={styles.stylistTop}>
                          <Text style={styles.stylistName}>{stylist.name}</Text>
                          <View style={styles.stylistRating}>
                            <Ionicons name="star" size={12} color={colors.gold} />
                            <Text style={styles.stylistRatingText}>
                              {stylist.rating.toFixed(2)}
                            </Text>
                          </View>
                        </View>
                        <Text style={styles.stylistRole}>
                          {stylist.role} · {stylist.yearsExp} yrs exp
                        </Text>
                        <Text style={styles.stylistSpec}>{stylist.specialty}</Text>
                      </View>
                      <Pressable
                        onPress={() => handleContinueBooking(stylist.id)}
                        style={styles.bookWithBtn}
                      >
                        <Text style={styles.bookWithText}>Book</Text>
                      </Pressable>
                    </View>
                  ))}
                </View>
              </View>
            </View>

            {/* Right Sticky Summary Panel (Desktop) */}
            {isDesktop ? (
              <View style={styles.sideCol}>
                <View style={styles.summaryCard}>
                  <Text style={styles.summaryTitle}>Your Booking Summary</Text>
                  <Text style={styles.summarySalon}>{salon.name}</Text>

                  <View style={styles.divider} />

                  {selectedServices.length === 0 ? (
                    <Text style={styles.emptySelection}>
                      Select at least one service from the menu to begin booking.
                    </Text>
                  ) : (
                    <View style={styles.selectedList}>
                      {selectedServices.map((srv) => (
                        <View key={srv.id} style={styles.selectedRow}>
                          <View style={{ flex: 1 }}>
                            <Text style={styles.selectedName}>{srv.name}</Text>
                            <Text style={styles.selectedDur}>
                              {formatDuration(srv.durationMin)}
                            </Text>
                          </View>
                          <Text style={styles.selectedPrice}>{formatCurrency(srv.price)}</Text>
                        </View>
                      ))}
                    </View>
                  )}

                  <View style={styles.divider} />

                  <View style={styles.totalRow}>
                    <View>
                      <Text style={styles.totalLabel}>Estimated total</Text>
                      <Text style={styles.totalDur}>
                        {selectedServices.length > 0 ? formatDuration(totalDuration) : '0 min'}
                      </Text>
                    </View>
                    <Text style={styles.totalAmount}>{formatCurrency(totalPrice)}</Text>
                  </View>

                  <Button
                    title="Choose Stylist & Time"
                    size="lg"
                    disabled={selectedServices.length === 0}
                    onPress={() => handleContinueBooking()}
                    style={{ marginTop: 16 }}
                  />

                  <View style={styles.guaranteeRow}>
                    <Ionicons name="shield-checkmark-outline" size={15} color={colors.sage} />
                    <Text style={styles.guaranteeText}>
                      Free cancellation or rescheduling anytime before your slot
                    </Text>
                  </View>
                </View>
              </View>
            ) : null}
          </View>
        </View>
      </ScrollView>

      {/* Fixed Mobile Bottom Booking Bar */}
      {!isDesktop ? (
        <View style={styles.mobileBottomBar}>
          <View>
            <Text style={styles.bottomCount}>
              {selectedServices.length}{' '}
              {selectedServices.length === 1 ? 'service' : 'services'} ·{' '}
              {formatDuration(totalDuration)}
            </Text>
            <Text style={styles.bottomPrice}>{formatCurrency(totalPrice)}</Text>
          </View>
          <Button
            title="Choose Time"
            disabled={selectedServices.length === 0}
            onPress={() => handleContinueBooking()}
          />
        </View>
      ) : null}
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
    paddingBottom: 60,
    alignItems: 'center',
  },
  container: {
    width: '100%',
  },
  notFound: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 16,
    padding: 24,
  },
  notFoundTitle: {
    fontFamily: fontFamily.display,
    fontSize: 22,
    fontWeight: '700',
    color: colors.ink,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 14,
  },
  backBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 7,
    paddingHorizontal: 12,
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  backText: {
    fontSize: 13.5,
    fontWeight: '600',
    color: colors.ink,
  },
  favBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 7,
    paddingHorizontal: 14,
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  favText: {
    fontSize: 13.5,
    fontWeight: '600',
    color: colors.ink,
  },
  heroImageWrap: {
    width: '100%',
    height: 230,
    borderRadius: radius.xl,
    overflow: 'hidden',
    backgroundColor: colors.surfaceMuted,
    position: 'relative',
  },
  heroImageWrapWide: {
    height: 340,
  },
  heroImage: {
    width: '100%',
    height: '100%',
  },
  heroOverlay: {
    position: 'absolute',
    bottom: 14,
    left: 14,
    right: 14,
  },
  badgeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  verifiedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: colors.accent,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: radius.pill,
  },
  verifiedText: {
    color: colors.white,
    fontSize: 12,
    fontWeight: '700',
  },
  openPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.badgeSurface,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radius.pill,
  },
  dot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  openPillText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.ink,
  },
  contentSplit: {
    marginTop: 22,
    gap: 24,
  },
  contentSplitDesktop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 32,
  },
  mainCol: {
    flex: 1,
    gap: 28,
  },
  sideCol: {
    width: 360,
    ...(Platform.OS === 'web' ? ({ position: 'sticky', top: 24 } as object) : {}),
  },
  headerBlock: {
    gap: 10,
  },
  titleRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  salonName: {
    fontFamily: fontFamily.display,
    fontSize: 28,
    fontWeight: '700',
    color: colors.ink,
    flexShrink: 1,
  },
  salonNameWide: {
    fontSize: 34,
  },
  ratingBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.goldSoft,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radius.pill,
  },
  ratingScore: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.ink,
  },
  ratingReviews: {
    fontSize: 12.5,
    color: colors.inkSecondary,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  addressText: {
    fontSize: 14,
    color: colors.inkSecondary,
  },
  description: {
    fontSize: 15,
    lineHeight: 22,
    color: colors.inkSecondary,
    marginTop: 4,
  },
  highlightsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 6,
  },
  highlightChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.surfaceWarm,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.warmBorder,
  },
  highlightText: {
    fontSize: 12.5,
    fontWeight: '600',
    color: colors.ink,
  },
  section: {
    gap: 14,
  },
  sectionHeader: {
    gap: 3,
  },
  sectionTitle: {
    fontFamily: fontFamily.display,
    fontSize: 22,
    fontWeight: '700',
    color: colors.ink,
  },
  sectionSub: {
    fontSize: 13.5,
    color: colors.inkMuted,
  },
  serviceList: {
    gap: 10,
  },
  serviceCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 14,
    backgroundColor: colors.surface,
    padding: 16,
    borderRadius: radius.lg,
    borderWidth: 1.5,
    borderColor: colors.border,
  },
  serviceCardSelected: {
    borderColor: colors.accent,
    backgroundColor: colors.surfaceWarm,
  },
  serviceInfo: {
    flex: 1,
    gap: 5,
  },
  serviceTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
  },
  serviceName: {
    fontSize: 15.5,
    fontWeight: '700',
    color: colors.ink,
  },
  popularBadge: {
    backgroundColor: colors.accentSoft,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: radius.pill,
  },
  popularText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.accent,
  },
  serviceDesc: {
    fontSize: 13.5,
    lineHeight: 19,
    color: colors.inkSecondary,
  },
  serviceMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: 2,
  },
  serviceCat: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.inkMuted,
  },
  serviceDot: {
    color: colors.inkMuted,
  },
  serviceDuration: {
    fontSize: 12.5,
    color: colors.inkMuted,
    fontWeight: '500',
  },
  serviceRight: {
    alignItems: 'flex-end',
    gap: 10,
  },
  servicePrice: {
    fontSize: 17,
    fontWeight: '700',
    color: colors.ink,
  },
  selectCircle: {
    width: 30,
    height: 30,
    borderRadius: 15,
    borderWidth: 1.5,
    borderColor: colors.borderStrong,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  selectCircleActive: {
    backgroundColor: colors.accent,
    borderColor: colors.accent,
  },
  stylistGrid: {
    gap: 12,
  },
  stylistCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    backgroundColor: colors.surface,
    padding: 14,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
  },
  stylistAvatar: {
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: colors.surfaceMuted,
  },
  stylistInfo: {
    flex: 1,
    gap: 3,
  },
  stylistTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  stylistName: {
    fontSize: 15.5,
    fontWeight: '700',
    color: colors.ink,
  },
  stylistRating: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  stylistRatingText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: colors.ink,
  },
  stylistRole: {
    fontSize: 12.5,
    fontWeight: '600',
    color: colors.accent,
  },
  stylistSpec: {
    fontSize: 13,
    color: colors.inkSecondary,
  },
  bookWithBtn: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: radius.pill,
    backgroundColor: colors.surfaceMuted,
  },
  bookWithText: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.ink,
  },
  summaryCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 22,
    ...shadows.card,
  },
  summaryTitle: {
    fontFamily: fontFamily.display,
    fontSize: 20,
    fontWeight: '700',
    color: colors.ink,
  },
  summarySalon: {
    fontSize: 13.5,
    color: colors.inkMuted,
    marginTop: 3,
  },
  divider: {
    height: 1,
    backgroundColor: colors.border,
    marginVertical: 16,
  },
  emptySelection: {
    fontSize: 13.5,
    color: colors.inkMuted,
    lineHeight: 20,
  },
  selectedList: {
    gap: 12,
  },
  selectedRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 12,
  },
  selectedName: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.ink,
  },
  selectedDur: {
    fontSize: 12,
    color: colors.inkMuted,
    marginTop: 2,
  },
  selectedPrice: {
    fontSize: 14.5,
    fontWeight: '700',
    color: colors.ink,
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  totalLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.ink,
  },
  totalDur: {
    fontSize: 12.5,
    color: colors.inkMuted,
    marginTop: 2,
  },
  totalAmount: {
    fontSize: 24,
    fontWeight: '700',
    color: colors.ink,
  },
  guaranteeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 14,
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  guaranteeText: {
    flex: 1,
    fontSize: 12,
    lineHeight: 17,
    color: colors.inkSecondary,
  },
  mobileBottomBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingHorizontal: 18,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    ...shadows.elevated,
  },
  bottomCount: {
    fontSize: 12.5,
    color: colors.inkMuted,
    fontWeight: '500',
  },
  bottomPrice: {
    fontSize: 20,
    fontWeight: '700',
    color: colors.ink,
  },
});
