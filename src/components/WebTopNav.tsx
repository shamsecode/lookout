import { Ionicons } from '@expo/vector-icons';
import { router, usePathname } from 'expo-router';
import React, { useMemo } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { ThemeToggleButton } from '@/components/ThemeToggleButton';
import { openPlayStore } from '@/constants/links';
import { useAuth } from '@/context/AuthContext';
import { useBookings } from '@/context/BookingContext';
import { useTheme } from '@/context/ThemeContext';
import { useResponsive } from '@/hooks/useResponsive';
import { fontFamily, radius, ThemeColors } from '@/theme/tokens';
import { isBookingUpcoming } from '@/utils/date';

export function WebTopNav() {
  const { isWide, maxContainerWidth, horizontalPadding } = useResponsive();
  const pathname = usePathname();
  const { user } = useAuth();
  const { bookings } = useBookings();
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);

  if (!isWide) return null;

  const upcomingCount = bookings.filter(
    (b) => b.status === 'confirmed' && isBookingUpcoming(b.date, b.timeSlot)
  ).length;

  const isProfileActive = pathname.startsWith('/profile');

  const navItems = [
    { label: 'Explore', href: '/' as const, active: pathname === '/' || pathname.startsWith('/salon') },
    {
      label: 'My Appointments',
      href: '/bookings' as const,
      active: pathname.startsWith('/bookings'),
      badge: upcomingCount > 0 ? upcomingCount : undefined,
    },
    {
      label: 'List Your Salon',
      href: '/partner/apply' as const,
      active: pathname.startsWith('/partner'),
    },
    ...(user?.isAdmin
      ? [{ label: 'Admin', href: '/admin' as const, active: pathname.startsWith('/admin') }]
      : []),
  ];

  return (
    <View style={styles.outer}>
      <View
        style={[
          styles.inner,
          { maxWidth: maxContainerWidth, paddingHorizontal: horizontalPadding },
        ]}
      >
        <Pressable onPress={() => router.push('/')} style={styles.brand}>
          <View style={styles.brandDot} />
          <Text style={styles.brandName}>Lookout</Text>
        </Pressable>

        <View style={styles.links}>
          {navItems.map((item) => (
            <Pressable
              key={item.href}
              onPress={() => router.push(item.href)}
              style={({ pressed }) => [
                styles.link,
                item.active && styles.linkActive,
                pressed && { opacity: 0.75 },
              ]}
            >
              <Text style={[styles.linkText, item.active && styles.linkTextActive]}>
                {item.label}
              </Text>
              {item.badge ? (
                <View style={styles.badge}>
                  <Text style={styles.badgeText}>{item.badge}</Text>
                </View>
              ) : null}
            </Pressable>
          ))}
        </View>

        <View style={styles.right}>
          {Platform.OS === 'web' ? (
            <Pressable
              onPress={openPlayStore}
              style={({ pressed }) => [styles.appBtn, pressed && { opacity: 0.82 }]}
              accessibilityLabel="Get Lookout on Google Play"
            >
              <Ionicons name="logo-google-playstore" size={15} color={colors.accent} />
              <Text style={styles.appBtnText}>Get App</Text>
            </Pressable>
          ) : null}
          <ThemeToggleButton />
          {user ? (
            <Pressable
              onPress={() => router.push('/profile')}
              style={({ pressed }) => [
                styles.userPill,
                isProfileActive && styles.userPillActive,
                pressed && { opacity: 0.8 },
              ]}
            >
              <View style={styles.avatar}>
                <Text style={styles.avatarText}>
                  {(user.displayName || user.email || 'U').charAt(0).toUpperCase()}
                </Text>
              </View>
              <Text style={styles.userName} numberOfLines={1}>
                {user.displayName}
              </Text>
            </Pressable>
          ) : (
            <Pressable
              onPress={() => router.push('/auth')}
              style={({ pressed }) => [styles.signInBtn, pressed && { opacity: 0.85 }]}
            >
              <Ionicons name="person-outline" size={16} color={colors.onInk} />
              <Text style={styles.signInText}>Sign in</Text>
            </Pressable>
          )}
        </View>
      </View>
    </View>
  );
}

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    outer: {
      backgroundColor: colors.surface,
      borderBottomWidth: 1,
      borderBottomColor: colors.border,
      width: '100%',
      alignItems: 'center',
    },
    inner: {
      width: '100%',
      height: 68,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    brand: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
    },
    brandDot: {
      width: 10,
      height: 10,
      borderRadius: 5,
      backgroundColor: colors.accent,
    },
    brandName: {
      fontFamily: fontFamily.display,
      fontSize: 24,
      fontWeight: '700',
      color: colors.ink,
      letterSpacing: -0.4,
    },
    links: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
    },
    link: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      paddingVertical: 8,
      paddingHorizontal: 14,
      borderRadius: radius.pill,
    },
    linkActive: {
      backgroundColor: colors.surfaceMuted,
    },
    linkText: {
      fontSize: 14,
      fontWeight: '500',
      color: colors.inkSecondary,
    },
    linkTextActive: {
      color: colors.ink,
      fontWeight: '700',
    },
    badge: {
      backgroundColor: colors.accent,
      borderRadius: radius.pill,
      minWidth: 20,
      height: 20,
      alignItems: 'center',
      justifyContent: 'center',
      paddingHorizontal: 6,
    },
    badgeText: {
      color: colors.white,
      fontSize: 11,
      fontWeight: '700',
    },
    right: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
    },
    appBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      paddingVertical: 8,
      paddingHorizontal: 13,
      borderRadius: radius.pill,
      borderWidth: 1,
      borderColor: colors.borderStrong,
      backgroundColor: colors.bg,
    },
    appBtnText: {
      fontSize: 13,
      fontWeight: '700',
      color: colors.ink,
    },
    userPill: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      paddingVertical: 5,
      paddingLeft: 5,
      paddingRight: 12,
      borderRadius: radius.pill,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.bg,
      maxWidth: 180,
    },
    userPillActive: {
      borderColor: colors.ink,
      backgroundColor: colors.surfaceMuted,
    },
    avatar: {
      width: 28,
      height: 28,
      borderRadius: 14,
      backgroundColor: colors.ink,
      alignItems: 'center',
      justifyContent: 'center',
    },
    avatarText: {
      color: colors.onInk,
      fontSize: 12,
      fontWeight: '700',
    },
    userName: {
      fontSize: 13,
      fontWeight: '600',
      color: colors.ink,
      flexShrink: 1,
    },
    signInBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      backgroundColor: colors.ink,
      paddingVertical: 9,
      paddingHorizontal: 16,
      borderRadius: radius.pill,
    },
    signInText: {
      color: colors.onInk,
      fontSize: 13,
      fontWeight: '600',
    },
  });
