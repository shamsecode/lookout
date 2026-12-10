import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button } from '@/components/Button';
import { ThemeToggleButton } from '@/components/ThemeToggleButton';
import { useAuth } from '@/context/AuthContext';
import { useBookings } from '@/context/BookingContext';
import { useTheme } from '@/context/ThemeContext';
import { useResponsive } from '@/hooks/useResponsive';
import { fontFamily, radius, shadows, ThemeColors } from '@/theme/tokens';
import { Booking } from '@/types/salon';
import {
  formatCurrency,
  formatDatePretty,
  formatDuration,
  formatTime12h,
  isBookingUpcoming,
} from '@/utils/date';

type BookingTab = 'upcoming' | 'past';

export default function BookingsScreen() {
  const { user } = useAuth();
  const { bookings, bookingsLoading, refreshBookings, cancelAppointment } = useBookings();
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const { isWide, maxContainerWidth, horizontalPadding } = useResponsive();

  const [activeTab, setActiveTab] = useState<BookingTab>('upcoming');
  const [cancelTarget, setCancelTarget] = useState<Booking | null>(null);
  const [cancelling, setCancelling] = useState(false);

  const { upcoming, past } = useMemo(() => {
    const up: Booking[] = [];
    const pa: Booking[] = [];
    for (const b of bookings) {
      if (b.status === 'confirmed' && isBookingUpcoming(b.date, b.timeSlot)) {
        up.push(b);
      } else {
        pa.push(b);
      }
    }
    // Sort upcoming soonest first
    up.sort((a, b) => `${a.date}T${a.timeSlot}`.localeCompare(`${b.date}T${b.timeSlot}`));
    return { upcoming: up, past: pa };
  }, [bookings]);

  const displayed = activeTab === 'upcoming' ? upcoming : past;

  const confirmCancel = async () => {
    if (!cancelTarget) return;
    setCancelling(true);
    try {
      await cancelAppointment(cancelTarget);
      setCancelTarget(null);
    } finally {
      setCancelling(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={isWide ? [] : ['top']}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={bookingsLoading}
            onRefresh={refreshBookings}
            tintColor={colors.accent}
          />
        }
      >
        <View
          style={[
            styles.container,
            { maxWidth: maxContainerWidth, paddingHorizontal: horizontalPadding },
          ]}
        >
          <View style={styles.header}>
            <View style={styles.headerTop}>
              <Text style={styles.title}>My Appointments</Text>
              {!isWide ? <ThemeToggleButton /> : null}
            </View>
            <Text style={styles.subtitle}>
              Manage upcoming bookings, reschedule slots, or rebook your favorite stylists.
            </Text>
          </View>

          {!user ? (
            <View style={styles.signedOutCard}>
              <Ionicons name="calendar-outline" size={38} color={colors.accent} />
              <Text style={styles.emptyTitle}>Sign in to view your appointments</Text>
              <Text style={styles.emptySub}>
                Your upcoming reservations and booking history sync automatically across mobile and web.
              </Text>
              <View style={styles.signedOutBtns}>
                <Button title="Sign In or Sign Up" onPress={() => router.push('/auth')} />
              </View>
            </View>
          ) : (
            <>
              {/* Segmented Tabs */}
              <View style={styles.segmentWrap}>
                <Pressable
                  onPress={() => setActiveTab('upcoming')}
                  style={[styles.segmentBtn, activeTab === 'upcoming' && styles.segmentBtnActive]}
                >
                  <Text
                    style={[
                      styles.segmentText,
                      activeTab === 'upcoming' && styles.segmentTextActive,
                    ]}
                  >
                    Upcoming ({upcoming.length})
                  </Text>
                </Pressable>
                <Pressable
                  onPress={() => setActiveTab('past')}
                  style={[styles.segmentBtn, activeTab === 'past' && styles.segmentBtnActive]}
                >
                  <Text
                    style={[styles.segmentText, activeTab === 'past' && styles.segmentTextActive]}
                  >
                    Past & Cancelled ({past.length})
                  </Text>
                </Pressable>
              </View>

              {bookingsLoading && bookings.length === 0 ? (
                <View style={styles.loadingWrap}>
                  <ActivityIndicator size="large" color={colors.accent} />
                </View>
              ) : displayed.length === 0 ? (
                <View style={styles.emptyCard}>
                  <Ionicons
                    name={activeTab === 'upcoming' ? 'calendar-outline' : 'time-outline'}
                    size={36}
                    color={colors.inkMuted}
                  />
                  <Text style={styles.emptyTitle}>
                    {activeTab === 'upcoming'
                      ? 'No upcoming appointments'
                      : 'No past or cancelled visits'}
                  </Text>
                  <Text style={styles.emptySub}>
                    {activeTab === 'upcoming'
                      ? 'Explore top-rated salons nearby and reserve your next visit in seconds.'
                      : 'Completed or cancelled bookings will appear here for easy rebooking.'}
                  </Text>
                  <Button
                    title="Explore Salons"
                    onPress={() => router.push('/')}
                    style={{ marginTop: 8 }}
                  />
                </View>
              ) : (
                <View style={styles.list}>
                  {displayed.map((booking) => (
                    <BookingCard
                      key={booking.id}
                      booking={booking}
                      isUpcoming={activeTab === 'upcoming'}
                      onReschedule={() =>
                        router.push({
                          pathname: '/book/[salonId]',
                          params: {
                            salonId: booking.salonId,
                            rescheduleId: booking.id,
                          },
                        })
                      }
                      onCancel={() => setCancelTarget(booking)}
                      onRebook={() => router.push(`/salon/${booking.salonId}`)}
                    />
                  ))}
                </View>
              )}
            </>
          )}
        </View>
      </ScrollView>

      {/* Cross-Platform Cancellation Modal */}
      <Modal
        visible={Boolean(cancelTarget)}
        transparent
        animationType="fade"
        onRequestClose={() => setCancelTarget(null)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.modalIcon}>
              <Ionicons name="alert-outline" size={24} color={colors.danger} />
            </View>
            <Text style={styles.modalTitle}>Cancel this appointment?</Text>
            <Text style={styles.modalSub}>
              {cancelTarget
                ? `${cancelTarget.salonName} on ${formatDatePretty(cancelTarget.date)} at ${formatTime12h(cancelTarget.timeSlot)}. Your time slot will be released immediately.`
                : ''}
            </Text>
            <View style={styles.modalActions}>
              <Button
                title="Keep Booking"
                variant="outline"
                onPress={() => setCancelTarget(null)}
                style={{ flex: 1 }}
              />
              <Button
                title="Cancel Booking"
                variant="danger"
                loading={cancelling}
                onPress={confirmCancel}
                style={{ flex: 1 }}
              />
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

function BookingCard({
  booking,
  isUpcoming,
  onReschedule,
  onCancel,
  onRebook,
}: {
  booking: Booking;
  isUpcoming: boolean;
  onReschedule: () => void;
  onCancel: () => void;
  onRebook: () => void;
}) {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const statusStyles =
    booking.status === 'confirmed'
      ? { bg: colors.sageSoft, text: colors.sage, label: 'Confirmed' }
      : booking.status === 'cancelled'
        ? { bg: colors.dangerSoft, text: colors.danger, label: 'Cancelled' }
        : { bg: colors.surfaceMuted, text: colors.inkSecondary, label: 'Completed' };

  return (
    <View style={styles.bookingCard}>
      <View style={styles.cardTop}>
        <Image source={{ uri: booking.salonImageUrl }} style={styles.thumb} />
        <View style={{ flex: 1, gap: 4 }}>
          <View style={styles.cardTitleRow}>
            <Text style={styles.salonName} numberOfLines={1}>
              {booking.salonName}
            </Text>
            <View style={[styles.statusPill, { backgroundColor: statusStyles.bg }]}>
              <Text style={[styles.statusText, { color: statusStyles.text }]}>
                {statusStyles.label}
              </Text>
            </View>
          </View>
          <Text style={styles.salonAddress} numberOfLines={1}>
            {booking.salonAddress}
          </Text>
          <Text style={styles.refText}>Ref: {booking.referenceCode}</Text>
        </View>
      </View>

      <View style={styles.infoGrid}>
        <View style={styles.infoChip}>
          <Ionicons name="calendar-outline" size={15} color={colors.accent} />
          <Text style={styles.infoText}>
            {formatDatePretty(booking.date)} · {formatTime12h(booking.timeSlot)}
          </Text>
        </View>
        <View style={styles.infoChip}>
          <Ionicons name="person-outline" size={15} color={colors.accent} />
          <Text style={styles.infoText}>{booking.stylistName}</Text>
        </View>
      </View>

      <View style={styles.servicesBox}>
        <View style={{ flex: 1 }}>
          <Text style={styles.servicesLabel}>Services</Text>
          <Text style={styles.servicesVal}>{booking.serviceNames.join(' · ')}</Text>
          {booking.notes ? (
            <Text style={styles.notesVal}>Note: &ldquo;{booking.notes}&rdquo;</Text>
          ) : null}
        </View>
        <View style={{ alignItems: 'flex-end' }}>
          <Text style={styles.priceVal}>{formatCurrency(booking.totalPrice)}</Text>
          <Text style={styles.durVal}>{formatDuration(booking.totalDurationMin)}</Text>
        </View>
      </View>

      <View style={styles.actionsRow}>
        {isUpcoming ? (
          <>
            <Button
              title="Reschedule"
              variant="outline"
              size="sm"
              onPress={onReschedule}
              style={{ flex: 1 }}
            />
            <Button
              title="Cancel"
              variant="ghost"
              size="sm"
              textStyle={{ color: colors.danger }}
              onPress={onCancel}
              style={{ flex: 1, borderWidth: 1, borderColor: colors.dangerSoft }}
            />
          </>
        ) : (
          <Button title="Book Again" variant="secondary" size="sm" onPress={onRebook} />
        )}
      </View>
    </View>
  );
}

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  scrollContent: {
    paddingBottom: 56,
    alignItems: 'center',
  },
  container: {
    width: '100%',
    maxWidth: 880,
  },
  header: {
    paddingTop: 22,
    paddingBottom: 18,
    gap: 5,
  },
  headerTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  title: {
    fontFamily: fontFamily.display,
    fontSize: 30,
    fontWeight: '700',
    color: colors.ink,
  },
  subtitle: {
    fontSize: 14.5,
    color: colors.inkSecondary,
  },
  segmentWrap: {
    flexDirection: 'row',
    backgroundColor: colors.surfaceMuted,
    padding: 4,
    borderRadius: radius.pill,
    alignSelf: 'flex-start',
    marginBottom: 20,
  },
  segmentBtn: {
    paddingVertical: 9,
    paddingHorizontal: 18,
    borderRadius: radius.pill,
  },
  segmentBtnActive: {
    backgroundColor: colors.surface,
    ...shadows.subtle,
  },
  segmentText: {
    fontSize: 13.5,
    fontWeight: '600',
    color: colors.inkSecondary,
  },
  segmentTextActive: {
    color: colors.ink,
    fontWeight: '700',
  },
  loadingWrap: {
    paddingVertical: 64,
    alignItems: 'center',
  },
  signedOutCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 36,
    alignItems: 'center',
    gap: 10,
    ...shadows.subtle,
  },
  signedOutBtns: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginTop: 10,
  },
  emptyCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 36,
    alignItems: 'center',
    gap: 8,
  },
  emptyTitle: {
    fontFamily: fontFamily.display,
    fontSize: 20,
    fontWeight: '700',
    color: colors.ink,
    textAlign: 'center',
  },
  emptySub: {
    fontSize: 14,
    color: colors.inkSecondary,
    textAlign: 'center',
    maxWidth: 420,
    lineHeight: 20,
  },
  list: {
    gap: 16,
  },
  bookingCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 18,
    gap: 14,
    ...shadows.card,
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  thumb: {
    width: 64,
    height: 64,
    borderRadius: radius.md,
    backgroundColor: colors.surfaceMuted,
  },
  cardTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  salonName: {
    fontFamily: fontFamily.display,
    fontSize: 18,
    fontWeight: '700',
    color: colors.ink,
    flexShrink: 1,
  },
  statusPill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.pill,
  },
  statusText: {
    fontSize: 11.5,
    fontWeight: '700',
  },
  salonAddress: {
    fontSize: 13,
    color: colors.inkSecondary,
  },
  refText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.inkMuted,
  },
  infoGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  infoChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.surfaceWarm,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: radius.md,
  },
  infoText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.ink,
  },
  servicesBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 14,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  servicesLabel: {
    fontSize: 11.5,
    fontWeight: '600',
    color: colors.inkMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  servicesVal: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.ink,
    marginTop: 3,
  },
  notesVal: {
    fontSize: 12.5,
    color: colors.inkSecondary,
    fontStyle: 'italic',
    marginTop: 4,
  },
  priceVal: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.ink,
  },
  durVal: {
    fontSize: 12,
    color: colors.inkMuted,
  },
  actionsRow: {
    flexDirection: 'row',
    gap: 10,
    paddingTop: 4,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: colors.overlay,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  modalCard: {
    width: '100%',
    maxWidth: 420,
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    padding: 24,
    alignItems: 'center',
    gap: 10,
    ...shadows.elevated,
  },
  modalIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.dangerSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalTitle: {
    fontFamily: fontFamily.display,
    fontSize: 21,
    fontWeight: '700',
    color: colors.ink,
  },
  modalSub: {
    fontSize: 14,
    lineHeight: 20,
    color: colors.inkSecondary,
    textAlign: 'center',
  },
  modalActions: {
    flexDirection: 'row',
    gap: 10,
    width: '100%',
    marginTop: 10,
  },
});
