import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button } from '@/components/Button';
import { WebTopNav } from '@/components/WebTopNav';
import { TIME_SLOTS } from '@/data/seedSalons';
import { useAuth } from '@/context/AuthContext';
import { useBookings } from '@/context/BookingContext';
import { useTheme } from '@/context/ThemeContext';
import { useResponsive } from '@/hooks/useResponsive';
import { fetchBookedSlotsForDate } from '@/services/salonRepository';
import { fontFamily, radius, shadows, ThemeColors } from '@/theme/tokens';
import { Booking } from '@/types/salon';
import {
  formatCurrency,
  formatDatePretty,
  formatDuration,
  formatTime12h,
  getUpcomingDays,
  isSlotInPast,
} from '@/utils/date';

export default function BookSalonScreen() {
  const { salonId, services: servicesParam, stylistId: stylistParam, rescheduleId } =
    useLocalSearchParams<{
      salonId: string;
      services?: string;
      stylistId?: string;
      rescheduleId?: string;
    }>();

  const { salons, bookings, bookAppointment, rescheduleAppointment } = useBookings();
  const { user } = useAuth();
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const { isWide, isDesktop, maxContainerWidth, horizontalPadding } = useResponsive();

  const salon = useMemo(() => salons.find((s) => s.id === salonId), [salons, salonId]);
  const existingBooking = useMemo(
    () => (rescheduleId ? bookings.find((b) => b.id === rescheduleId) : undefined),
    [bookings, rescheduleId]
  );

  const days = useMemo(() => getUpcomingDays(14), []);

  const selectedServiceIds = useMemo(() => {
    if (existingBooking) return existingBooking.serviceIds;
    if (servicesParam) {
      const parsed = servicesParam.split(',').filter(Boolean);
      if (parsed.length > 0) return parsed;
    }
    return salon?.services[0] ? [salon.services[0].id] : [];
  }, [existingBooking, servicesParam, salon]);

  const selectedServices = useMemo(() => {
    if (!salon) return [];
    return salon.services.filter((s) => selectedServiceIds.includes(s.id));
  }, [salon, selectedServiceIds]);

  const [stylistId, setStylistId] = useState<string>(
    existingBooking?.stylistId || stylistParam || 'any'
  );
  const defaultDate = useMemo(() => {
    const todayStr = days[0].dateStr;
    const hasFutureToday = TIME_SLOTS.some((slot) => !isSlotInPast(todayStr, slot));
    return hasFutureToday ? todayStr : days[1].dateStr;
  }, [days]);
  const [selectedDate, setSelectedDate] = useState<string>(
    existingBooking?.date || defaultDate
  );
  const [selectedSlot, setSelectedSlot] = useState<string>(existingBooking?.timeSlot || '');
  const [notes, setNotes] = useState<string>(existingBooking?.notes || '');
  const [busySlots, setBusySlots] = useState<string[]>([]);
  const [loadedSlotKey, setLoadedSlotKey] = useState<string>('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [confirmedBooking, setConfirmedBooking] = useState<Booking | null>(null);

  const currentSlotKey = salon ? `${salon.id}_${selectedDate}_${stylistId}` : '';
  const slotsLoading = Boolean(salon && loadedSlotKey !== currentSlotKey);

  useEffect(() => {
    if (!salon) return;
    let active = true;
    const key = `${salon.id}_${selectedDate}_${stylistId}`;
    fetchBookedSlotsForDate(salon.id, selectedDate, stylistId)
      .then((taken) => {
        if (!active) return;
        const filtered =
          existingBooking && existingBooking.date === selectedDate
            ? taken.filter((t) => t !== existingBooking.timeSlot)
            : taken;
        setBusySlots(filtered);
        setSelectedSlot((prev) => (prev && !filtered.includes(prev) ? prev : ''));
        setLoadedSlotKey(key);
      })
      .catch(() => {
        if (active) setLoadedSlotKey(key);
      });
    return () => {
      active = false;
    };
  }, [salon, selectedDate, stylistId, existingBooking]);

  if (!salon) {
    return (
      <SafeAreaView style={styles.safe}>
        <WebTopNav />
        <View style={styles.centered}>
          <Text style={styles.emptyTitle}>Salon not found</Text>
          <Button title="Back to Explore" onPress={() => router.replace('/')} />
        </View>
      </SafeAreaView>
    );
  }

  const totalPrice = selectedServices.reduce((sum, s) => sum + s.price, 0);
  const totalDuration = selectedServices.reduce((sum, s) => sum + s.durationMin, 0);
  const chosenStylistName =
    stylistId === 'any'
      ? 'Any Available Stylist'
      : salon.stylists.find((st) => st.id === stylistId)?.name ?? 'Any Available Stylist';

  const handleConfirm = async () => {
    setErrorMsg('');
    if (!selectedSlot) {
      setErrorMsg('Please select an available time slot to continue.');
      return;
    }

    if (!user) {
      router.push('/auth');
      return;
    }

    setSubmitting(true);
    try {
      if (existingBooking) {
        const updated = await rescheduleAppointment(existingBooking, {
          date: selectedDate,
          timeSlot: selectedSlot,
          stylistId,
          stylistName: chosenStylistName,
          notes,
        });
        setConfirmedBooking(updated);
      } else {
        const created = await bookAppointment({
          salon,
          stylistId,
          stylistName: chosenStylistName,
          serviceIds: selectedServices.map((s) => s.id),
          serviceNames: selectedServices.map((s) => s.name),
          totalDurationMin: totalDuration,
          totalPrice,
          date: selectedDate,
          timeSlot: selectedSlot,
          notes,
        });
        setConfirmedBooking(created);
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not complete booking. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  // Confirmation Receipt State
  if (confirmedBooking) {
    return (
      <SafeAreaView style={styles.safe} edges={isWide ? [] : ['top']}>
        <WebTopNav />
        <ScrollView contentContainerStyle={styles.receiptScroll}>
          <View style={styles.receiptCard}>
            <View style={styles.checkCircle}>
              <Ionicons name="checkmark" size={34} color={colors.white} />
            </View>
            <Text style={styles.receiptEyebrow}>
              {existingBooking ? 'APPOINTMENT RESCHEDULED' : 'BOOKING CONFIRMED'}
            </Text>
            <Text style={styles.receiptTitle}>You&apos;re all set, {confirmedBooking.userName}!</Text>
            <Text style={styles.receiptSub}>
              We&apos;ve reserved your chair at {confirmedBooking.salonName}. Show your reference code at check-in.
            </Text>

            <View style={styles.refPill}>
              <Text style={styles.refLabel}>Reference</Text>
              <Text style={styles.refCode}>{confirmedBooking.referenceCode}</Text>
            </View>

            <View style={styles.receiptDetails}>
              <ReceiptRow icon="business-outline" label="Salon" value={confirmedBooking.salonName} />
              <ReceiptRow icon="location-outline" label="Address" value={confirmedBooking.salonAddress} />
              <ReceiptRow
                icon="calendar-outline"
                label="Date & Time"
                value={`${formatDatePretty(confirmedBooking.date)} at ${formatTime12h(confirmedBooking.timeSlot)}`}
              />
              <ReceiptRow icon="person-outline" label="Stylist" value={confirmedBooking.stylistName} />
              <ReceiptRow
                icon="cut-outline"
                label="Services"
                value={confirmedBooking.serviceNames.join(', ')}
              />
              <ReceiptRow
                icon="card-outline"
                label="Estimated Total"
                value={`${formatCurrency(confirmedBooking.totalPrice)} · ${formatDuration(confirmedBooking.totalDurationMin)}`}
              />
            </View>

            <View style={styles.receiptActions}>
              <Button
                title="View My Appointments"
                size="lg"
                onPress={() => router.replace('/bookings')}
                style={{ flex: 1 }}
              />
              <Button
                title="Explore Salons"
                variant="outline"
                size="lg"
                onPress={() => router.replace('/')}
                style={{ flex: 1 }}
              />
            </View>
          </View>
        </ScrollView>
      </SafeAreaView>
    );
  }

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
          {/* Top Bar */}
          <View style={styles.topBar}>
            <Pressable
              onPress={() => (router.canGoBack() ? router.back() : router.replace(`/salon/${salon.id}`))}
              style={styles.backBtn}
            >
              <Ionicons name="arrow-back" size={18} color={colors.ink} />
              <Text style={styles.backText}>Back</Text>
            </Pressable>
            <Text style={styles.pageTitle}>
              {existingBooking ? 'Reschedule Appointment' : 'Complete Your Booking'}
            </Text>
            <View style={{ width: 64 }} />
          </View>

          <View style={[styles.split, isDesktop && styles.splitDesktop]}>
            {/* Left Form Column */}
            <View style={styles.formCol}>
              {/* Step 1: Stylist */}
              <View style={styles.card}>
                <View style={styles.stepHeader}>
                  <View style={styles.stepNum}>
                    <Text style={styles.stepNumText}>1</Text>
                  </View>
                  <View>
                    <Text style={styles.stepTitle}>Choose Your Stylist</Text>
                    <Text style={styles.stepSub}>Pick a specialist or first available</Text>
                  </View>
                </View>

                <View style={styles.stylistList}>
                  <Pressable
                    onPress={() => setStylistId('any')}
                    style={[
                      styles.stylistOption,
                      stylistId === 'any' && styles.stylistOptionActive,
                    ]}
                  >
                    <View style={styles.anyAvatar}>
                      <Ionicons name="people-outline" size={20} color={colors.accent} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.stylistName}>Any Available Stylist</Text>
                      <Text style={styles.stylistMeta}>Fastest availability across the team</Text>
                    </View>
                    <RadioCircle active={stylistId === 'any'} />
                  </Pressable>

                  {salon.stylists.map((st) => {
                    const active = stylistId === st.id;
                    return (
                      <Pressable
                        key={st.id}
                        onPress={() => setStylistId(st.id)}
                        style={[styles.stylistOption, active && styles.stylistOptionActive]}
                      >
                        <Image source={{ uri: st.avatarUrl }} style={styles.avatar} />
                        <View style={{ flex: 1 }}>
                          <View style={styles.stylistRowTop}>
                            <Text style={styles.stylistName}>{st.name}</Text>
                            <View style={styles.ratingTiny}>
                              <Ionicons name="star" size={11} color={colors.gold} />
                              <Text style={styles.ratingTinyText}>{st.rating.toFixed(2)}</Text>
                            </View>
                          </View>
                          <Text style={styles.stylistMeta}>
                            {st.role} · {st.specialty}
                          </Text>
                        </View>
                        <RadioCircle active={active} />
                      </Pressable>
                    );
                  })}
                </View>
              </View>

              {/* Step 2: Date & Time */}
              <View style={styles.card}>
                <View style={styles.stepHeader}>
                  <View style={styles.stepNum}>
                    <Text style={styles.stepNumText}>2</Text>
                  </View>
                  <View>
                    <Text style={styles.stepTitle}>Select Date & Time</Text>
                    <Text style={styles.stepSub}>Real-time chair availability</Text>
                  </View>
                </View>

                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.dayStrip}
                >
                  {days.map((day) => {
                    const active = selectedDate === day.dateStr;
                    return (
                      <Pressable
                        key={day.dateStr}
                        onPress={() => setSelectedDate(day.dateStr)}
                        style={[styles.dayChip, active && styles.dayChipActive]}
                      >
                        <Text style={[styles.dayWeek, active && styles.dayTextActive]}>
                          {day.isToday ? 'Today' : day.dayShort}
                        </Text>
                        <Text style={[styles.dayNum, active && styles.dayTextActive]}>
                          {day.dayNum}
                        </Text>
                        <Text style={[styles.dayMonth, active && styles.dayTextActive]}>
                          {day.monthShort}
                        </Text>
                      </Pressable>
                    );
                  })}
                </ScrollView>

                <View style={styles.slotsHeader}>
                  <Text style={styles.slotsLabel}>
                    Available slots · {formatDatePretty(selectedDate)}
                  </Text>
                  {slotsLoading ? (
                    <ActivityIndicator size="small" color={colors.accent} />
                  ) : null}
                </View>

                <View style={styles.slotsGrid}>
                  {TIME_SLOTS.map((slot) => {
                    const past = isSlotInPast(selectedDate, slot);
                    const taken = past || busySlots.includes(slot);
                    const active = selectedSlot === slot && !taken;
                    return (
                      <Pressable
                        key={slot}
                        disabled={taken}
                        onPress={() => setSelectedSlot(slot)}
                        style={[
                          styles.slotPill,
                          taken && styles.slotTaken,
                          active && styles.slotActive,
                        ]}
                      >
                        <Text
                          style={[
                            styles.slotText,
                            taken && styles.slotTextTaken,
                            active && styles.slotTextActive,
                          ]}
                        >
                          {formatTime12h(slot)}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>

              {/* Step 3: Notes */}
              <View style={styles.card}>
                <View style={styles.stepHeader}>
                  <View style={styles.stepNum}>
                    <Text style={styles.stepNumText}>3</Text>
                  </View>
                  <View>
                    <Text style={styles.stepTitle}>Notes for Your Stylist</Text>
                    <Text style={styles.stepSub}>Optional preferences, inspiration, or sensitivities</Text>
                  </View>
                </View>

                <TextInput
                  value={notes}
                  onChangeText={setNotes}
                  placeholder="e.g., Looking for subtle warm highlights, sensitive scalp..."
                  placeholderTextColor={colors.inkMuted}
                  multiline
                  numberOfLines={3}
                  maxLength={500}
                  style={styles.notesInput}
                />
              </View>

              {!user ? (
                <View style={styles.authNotice}>
                  <Ionicons name="lock-closed-outline" size={20} color={colors.accent} />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.authNoticeTitle}>Sign in required to reserve</Text>
                    <Text style={styles.authNoticeSub}>
                      Create a free account or sign in so you can manage and reschedule your booking anytime.
                    </Text>
                  </View>
                  <Button title="Sign In" size="sm" onPress={() => router.push('/auth')} />
                </View>
              ) : null}

              {errorMsg ? (
                <View style={styles.errorBox}>
                  <Ionicons name="alert-circle-outline" size={18} color={colors.danger} />
                  <Text style={styles.errorText}>{errorMsg}</Text>
                </View>
              ) : null}
            </View>

            {/* Right Summary Column (Desktop) */}
            {isDesktop ? (
              <View style={styles.summaryCol}>
                <View style={styles.summaryCard}>
                  <View style={styles.summarySalonRow}>
                    <Image source={{ uri: salon.imageUrl }} style={styles.summaryThumb} />
                    <View style={{ flex: 1 }}>
                      <Text style={styles.summarySalonName}>{salon.name}</Text>
                      <Text style={styles.summarySalonLoc}>{salon.neighborhood}</Text>
                    </View>
                  </View>

                  <View style={styles.divider} />

                  <View style={styles.summaryMetaList}>
                    <SummaryLine label="Stylist" value={chosenStylistName} />
                    <SummaryLine label="Date" value={formatDatePretty(selectedDate)} />
                    <SummaryLine
                      label="Time"
                      value={selectedSlot ? formatTime12h(selectedSlot) : 'Not selected yet'}
                      highlight={!selectedSlot}
                    />
                  </View>

                  <View style={styles.divider} />

                  <View style={styles.servicesSummary}>
                    {selectedServices.map((srv) => (
                      <View key={srv.id} style={styles.srvLine}>
                        <Text style={styles.srvName} numberOfLines={1}>
                          {srv.name}
                        </Text>
                        <Text style={styles.srvPrice}>{formatCurrency(srv.price)}</Text>
                      </View>
                    ))}
                  </View>

                  <View style={styles.divider} />

                  <View style={styles.totalRow}>
                    <View>
                      <Text style={styles.totalLabel}>Pay at Salon</Text>
                      <Text style={styles.totalDur}>{formatDuration(totalDuration)}</Text>
                    </View>
                    <Text style={styles.totalPrice}>{formatCurrency(totalPrice)}</Text>
                  </View>

                  <Button
                    title={existingBooking ? 'Save New Time' : 'Confirm Appointment'}
                    size="lg"
                    loading={submitting}
                    disabled={!selectedSlot}
                    onPress={handleConfirm}
                    style={{ marginTop: 18 }}
                  />
                </View>
              </View>
            ) : null}
          </View>
        </View>
      </ScrollView>

      {/* Mobile Fixed Confirm Bar */}
      {!isDesktop ? (
        <View style={styles.mobileBar}>
          <View>
            <Text style={styles.mobileBarSub}>
              {selectedSlot ? formatTime12h(selectedSlot) : 'Pick a time'} ·{' '}
              {formatDuration(totalDuration)}
            </Text>
            <Text style={styles.mobileBarPrice}>{formatCurrency(totalPrice)}</Text>
          </View>
          <Button
            title={existingBooking ? 'Update Slot' : 'Confirm Booking'}
            loading={submitting}
            disabled={!selectedSlot}
            onPress={handleConfirm}
          />
        </View>
      ) : null}
    </SafeAreaView>
  );
}

function RadioCircle({ active }: { active: boolean }) {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  return (
    <View style={[styles.radioOuter, active && styles.radioOuterActive]}>
      {active ? <View style={styles.radioInner} /> : null}
    </View>
  );
}

function SummaryLine({
  label,
  value,
  highlight = false,
}: {
  label: string;
  value: string;
  highlight?: boolean;
}) {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  return (
    <View style={styles.summaryLine}>
      <Text style={styles.summaryLineLabel}>{label}</Text>
      <Text style={[styles.summaryLineVal, highlight && { color: colors.accent }]}>{value}</Text>
    </View>
  );
}

function ReceiptRow({
  icon,
  label,
  value,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  value: string;
}) {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  return (
    <View style={styles.receiptRow}>
      <Ionicons name={icon} size={17} color={colors.accent} style={{ marginTop: 1 }} />
      <View style={{ flex: 1 }}>
        <Text style={styles.receiptRowLabel}>{label}</Text>
        <Text style={styles.receiptRowVal}>{value}</Text>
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
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 14,
  },
  emptyTitle: {
    fontFamily: fontFamily.display,
    fontSize: 22,
    fontWeight: '700',
    color: colors.ink,
  },
  scrollContent: {
    paddingBottom: 56,
    alignItems: 'center',
  },
  container: {
    width: '100%',
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 16,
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
  pageTitle: {
    fontFamily: fontFamily.display,
    fontSize: 20,
    fontWeight: '700',
    color: colors.ink,
  },
  split: {
    gap: 20,
  },
  splitDesktop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 28,
  },
  formCol: {
    flex: 1,
    gap: 18,
  },
  summaryCol: {
    width: 360,
    ...(Platform.OS === 'web' ? ({ position: 'sticky', top: 24 } as object) : {}),
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 20,
    gap: 16,
    ...shadows.subtle,
  },
  stepHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  stepNum: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: colors.ink,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepNumText: {
    color: colors.onInk,
    fontSize: 13,
    fontWeight: '700',
  },
  stepTitle: {
    fontFamily: fontFamily.display,
    fontSize: 19,
    fontWeight: '700',
    color: colors.ink,
  },
  stepSub: {
    fontSize: 13,
    color: colors.inkMuted,
  },
  stylistList: {
    gap: 10,
  },
  stylistOption: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
    borderRadius: radius.lg,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.bg,
  },
  stylistOptionActive: {
    borderColor: colors.accent,
    backgroundColor: colors.surfaceWarm,
  },
  anyAvatar: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: colors.accentSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatar: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: colors.surfaceMuted,
  },
  stylistRowTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  stylistName: {
    fontSize: 14.5,
    fontWeight: '700',
    color: colors.ink,
  },
  ratingTiny: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  ratingTinyText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.inkSecondary,
  },
  stylistMeta: {
    fontSize: 12.5,
    color: colors.inkSecondary,
    marginTop: 2,
  },
  radioOuter: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    borderColor: colors.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioOuterActive: {
    borderColor: colors.accent,
  },
  radioInner: {
    width: 11,
    height: 11,
    borderRadius: 6,
    backgroundColor: colors.accent,
  },
  dayStrip: {
    gap: 8,
    paddingVertical: 2,
  },
  dayChip: {
    width: 68,
    paddingVertical: 12,
    borderRadius: radius.lg,
    backgroundColor: colors.bg,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    gap: 3,
  },
  dayChipActive: {
    backgroundColor: colors.ink,
    borderColor: colors.ink,
  },
  dayWeek: {
    fontSize: 11.5,
    fontWeight: '600',
    color: colors.inkMuted,
  },
  dayNum: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.ink,
  },
  dayMonth: {
    fontSize: 11,
    color: colors.inkMuted,
  },
  dayTextActive: {
    color: colors.onInk,
  },
  slotsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 4,
  },
  slotsLabel: {
    fontSize: 13.5,
    fontWeight: '600',
    color: colors.inkSecondary,
  },
  slotsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 9,
  },
  slotPill: {
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    backgroundColor: colors.surface,
    minWidth: 96,
    alignItems: 'center',
  },
  slotTaken: {
    backgroundColor: colors.surfaceMuted,
    borderColor: colors.border,
    opacity: 0.55,
  },
  slotActive: {
    backgroundColor: colors.accent,
    borderColor: colors.accent,
  },
  slotText: {
    fontSize: 13.5,
    fontWeight: '600',
    color: colors.ink,
  },
  slotTextTaken: {
    color: colors.inkMuted,
    textDecorationLine: 'line-through',
  },
  slotTextActive: {
    color: colors.white,
  },
  notesInput: {
    backgroundColor: colors.bg,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 14,
    fontSize: 14,
    color: colors.ink,
    minHeight: 84,
    textAlignVertical: 'top',
  },
  authNotice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 16,
    borderRadius: radius.lg,
    backgroundColor: colors.surfaceWarm,
    borderWidth: 1,
    borderColor: colors.warmBorder,
  },
  authNoticeTitle: {
    fontSize: 14.5,
    fontWeight: '700',
    color: colors.ink,
  },
  authNoticeSub: {
    fontSize: 12.5,
    color: colors.inkSecondary,
    marginTop: 2,
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.dangerSoft,
    padding: 14,
    borderRadius: radius.md,
  },
  errorText: {
    fontSize: 13.5,
    color: colors.danger,
    fontWeight: '600',
    flex: 1,
  },
  summaryCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 20,
    ...shadows.card,
  },
  summarySalonRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  summaryThumb: {
    width: 52,
    height: 52,
    borderRadius: radius.md,
    backgroundColor: colors.surfaceMuted,
  },
  summarySalonName: {
    fontFamily: fontFamily.display,
    fontSize: 17,
    fontWeight: '700',
    color: colors.ink,
  },
  summarySalonLoc: {
    fontSize: 12.5,
    color: colors.inkMuted,
    marginTop: 2,
  },
  divider: {
    height: 1,
    backgroundColor: colors.border,
    marginVertical: 15,
  },
  summaryMetaList: {
    gap: 9,
  },
  summaryLine: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 10,
  },
  summaryLineLabel: {
    fontSize: 13,
    color: colors.inkMuted,
  },
  summaryLineVal: {
    fontSize: 13.5,
    fontWeight: '600',
    color: colors.ink,
    textAlign: 'right',
    flexShrink: 1,
  },
  servicesSummary: {
    gap: 8,
  },
  srvLine: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 10,
  },
  srvName: {
    fontSize: 13.5,
    color: colors.inkSecondary,
    flex: 1,
  },
  srvPrice: {
    fontSize: 13.5,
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
    fontWeight: '700',
    color: colors.ink,
  },
  totalDur: {
    fontSize: 12,
    color: colors.inkMuted,
    marginTop: 2,
  },
  totalPrice: {
    fontSize: 24,
    fontWeight: '700',
    color: colors.ink,
  },
  mobileBar: {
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
  mobileBarSub: {
    fontSize: 12.5,
    color: colors.inkMuted,
  },
  mobileBarPrice: {
    fontSize: 20,
    fontWeight: '700',
    color: colors.ink,
  },
  receiptScroll: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  receiptCard: {
    width: '100%',
    maxWidth: 540,
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 28,
    alignItems: 'center',
    gap: 10,
    ...shadows.card,
  },
  checkCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: colors.sage,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  receiptEyebrow: {
    fontSize: 11.5,
    fontWeight: '700',
    letterSpacing: 1.2,
    color: colors.sage,
  },
  receiptTitle: {
    fontFamily: fontFamily.display,
    fontSize: 26,
    fontWeight: '700',
    color: colors.ink,
    textAlign: 'center',
  },
  receiptSub: {
    fontSize: 14,
    lineHeight: 20,
    color: colors.inkSecondary,
    textAlign: 'center',
  },
  refPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: colors.surfaceWarm,
    borderWidth: 1,
    borderColor: colors.warmBorder,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: radius.pill,
    marginVertical: 8,
  },
  refLabel: {
    fontSize: 12,
    color: colors.inkMuted,
    fontWeight: '600',
  },
  refCode: {
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: 1.4,
    color: colors.ink,
  },
  receiptDetails: {
    width: '100%',
    backgroundColor: colors.bg,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 16,
    gap: 12,
    marginTop: 6,
  },
  receiptRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  receiptRowLabel: {
    fontSize: 11.5,
    color: colors.inkMuted,
    fontWeight: '600',
  },
  receiptRowVal: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.ink,
    marginTop: 1,
  },
  receiptActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    width: '100%',
    marginTop: 14,
  },
});
