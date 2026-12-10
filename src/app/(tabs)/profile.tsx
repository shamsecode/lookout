import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { Image, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button } from '@/components/Button';
import { ThemeToggleButton } from '@/components/ThemeToggleButton';
import { useAuth } from '@/context/AuthContext';
import { useBookings } from '@/context/BookingContext';
import { useTheme } from '@/context/ThemeContext';
import { useResponsive } from '@/hooks/useResponsive';
import { fontFamily, radius, shadows, ThemeColors } from '@/theme/tokens';
import { isBookingUpcoming } from '@/utils/date';

export default function ProfileScreen() {
  const { user, signOut, deleteAccount } = useAuth();
  const { salons, bookings } = useBookings();
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const { isWide, maxContainerWidth, horizontalPadding } = useResponsive();

  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  const handleConfirmDelete = async () => {
    setDeleteError('');
    setDeleting(true);
    try {
      await deleteAccount();
      setDeleteModalOpen(false);
      router.replace('/');
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (msg.includes('requires-recent-login')) {
        setDeleteError(
          'For your security, please sign out and sign back in before deleting your account.'
        );
      } else {
        setDeleteError(msg || 'Unable to delete account right now.');
      }
    } finally {
      setDeleting(false);
    }
  };

  const favoriteSalons = salons.filter((s) => user?.favoriteSalonIds.includes(s.id));
  const upcomingCount = bookings.filter(
    (b) => b.status === 'confirmed' && isBookingUpcoming(b.date, b.timeSlot)
  ).length;
  const completedCount = bookings.filter((b) => b.status === 'completed').length;

  return (
    <SafeAreaView style={styles.safe} edges={isWide ? [] : ['top']}>
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <View
          style={[
            styles.container,
            { maxWidth: maxContainerWidth, paddingHorizontal: horizontalPadding },
          ]}
        >
          <View style={styles.header}>
            <Text style={styles.title}>Profile</Text>
            {!isWide ? <ThemeToggleButton /> : null}
          </View>

          {/* Account Card */}
          {user ? (
            <View style={styles.card}>
              <View style={styles.profileRow}>
                <View style={styles.avatarLg}>
                  <Text style={styles.avatarText}>
                    {(user.displayName || user.email).charAt(0).toUpperCase()}
                  </Text>
                </View>
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text style={styles.userName} numberOfLines={1}>
                    {user.displayName}
                  </Text>
                  <Text style={styles.userEmail} numberOfLines={1}>
                    {user.email}
                  </Text>
                </View>
                <Button title="Sign Out" variant="outline" size="sm" onPress={signOut} />
              </View>

              <View style={styles.statsRow}>
                <StatTile
                  label="Upcoming"
                  value={String(upcomingCount)}
                  onPress={() => router.push('/bookings')}
                />
                <StatTile label="Saved Salons" value={String(favoriteSalons.length)} />
                <StatTile
                  label="Past Visits"
                  value={String(completedCount)}
                  onPress={() => router.push('/bookings')}
                />
              </View>
            </View>
          ) : (
            <View style={styles.card}>
              <Text style={styles.cardTitle}>Sign in to your account</Text>
              <Text style={styles.cardSub}>
                Manage appointments and save your favorite salons across web and mobile.
              </Text>
              <Button
                title="Sign In / Sign Up"
                onPress={() => router.push('/auth')}
                style={{ alignSelf: 'flex-start' }}
              />
            </View>
          )}

          {/* Saved Salons */}
          {user ? (
            <View style={styles.card}>
              <View style={styles.sectionTop}>
                <Text style={styles.cardTitle}>Saved Salons</Text>
                <Text style={styles.countText}>{favoriteSalons.length}</Text>
              </View>

              {favoriteSalons.length === 0 ? (
                <Text style={styles.cardSub}>
                  Tap the heart icon on any salon to save it here.
                </Text>
              ) : (
                <View style={styles.savedList}>
                  {favoriteSalons.map((salon) => (
                    <Pressable
                      key={salon.id}
                      onPress={() => router.push(`/salon/${salon.id}`)}
                      style={({ pressed }) => [styles.savedRow, pressed && { opacity: 0.8 }]}
                    >
                      <Image source={{ uri: salon.imageUrl }} style={styles.savedThumb} />
                      <View style={{ flex: 1 }}>
                        <Text style={styles.savedName}>{salon.name}</Text>
                        <Text style={styles.savedMeta}>
                          {salon.neighborhood}, {salon.city} · {salon.rating.toFixed(1)} ★
                        </Text>
                      </View>
                      <Ionicons name="chevron-forward" size={18} color={colors.inkMuted} />
                    </Pressable>
                  ))}
                </View>
              )}
            </View>
          ) : null}

          {/* List Your Salon Shortcut (for mobile & web partners) */}
          <Pressable
            onPress={() => router.push('/partner/apply')}
            style={({ pressed }) => [styles.actionRow, pressed && { opacity: 0.82 }]}
          >
            <Ionicons name="storefront-outline" size={20} color={colors.accent} />
            <Text style={styles.actionText}>List Your Salon</Text>
            <Ionicons name="chevron-forward" size={18} color={colors.inkMuted} />
          </Pressable>

          {/* Admin Portal Shortcut (Admins only) */}
          {user?.isAdmin ? (
            <Pressable
              onPress={() => router.push('/admin')}
              style={({ pressed }) => [styles.actionRow, pressed && { opacity: 0.82 }]}
            >
              <Ionicons name="shield-checkmark-outline" size={20} color={colors.accent} />
              <Text style={styles.actionText}>Admin Verification Queue</Text>
              <Ionicons name="chevron-forward" size={18} color={colors.inkMuted} />
            </Pressable>
          ) : null}
          {/* Privacy Policy */}
          <Pressable
            onPress={() => router.push('/privacy')}
            style={({ pressed }) => [styles.actionRow, pressed && { opacity: 0.82 }]}
          >
            <Ionicons name="document-text-outline" size={20} color={colors.inkSecondary} />
            <Text style={styles.actionText}>Privacy Policy</Text>
            <Ionicons name="chevron-forward" size={18} color={colors.inkMuted} />
          </Pressable>

          {/* Delete Account (Google Play Store compliance) */}
          {user ? (
            <Pressable
              onPress={() => {
                setDeleteError('');
                setDeleteModalOpen(true);
              }}
              style={({ pressed }) => [styles.actionRow, pressed && { opacity: 0.82 }]}
            >
              <Ionicons name="trash-outline" size={20} color={colors.danger} />
              <Text style={[styles.actionText, { color: colors.danger }]}>Delete Account</Text>
              <Ionicons name="chevron-forward" size={18} color={colors.inkMuted} />
            </Pressable>
          ) : null}
        </View>
      </ScrollView>

      <Modal
        visible={deleteModalOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setDeleteModalOpen(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.modalIcon}>
              <Ionicons name="warning-outline" size={24} color={colors.danger} />
            </View>
            <Text style={styles.modalTitle}>Delete your account?</Text>
            <Text style={styles.modalSub}>
              This permanently deletes your Lookout login, personal profile, and saved salons. This
              action cannot be undone.
            </Text>
            {deleteError ? <Text style={styles.deleteErrText}>{deleteError}</Text> : null}
            <View style={styles.modalActions}>
              <Button
                title="Cancel"
                variant="outline"
                onPress={() => setDeleteModalOpen(false)}
                style={{ flex: 1 }}
              />
              <Button
                title="Delete Permanently"
                variant="danger"
                loading={deleting}
                onPress={handleConfirmDelete}
                style={{ flex: 1 }}
              />
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

function StatTile({
  label,
  value,
  onPress,
}: {
  label: string;
  value: string;
  onPress?: () => void;
}) {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  return (
    <Pressable
      disabled={!onPress}
      onPress={onPress}
      style={({ pressed }) => [styles.statTile, pressed && onPress && { opacity: 0.78 }]}
    >
      <Text style={styles.statVal}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </Pressable>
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
      maxWidth: 760,
      gap: 16,
    },
    header: {
      paddingTop: 22,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    title: {
      fontFamily: fontFamily.display,
      fontSize: 30,
      fontWeight: '700',
      color: colors.ink,
    },
    card: {
      backgroundColor: colors.surface,
      borderRadius: radius.xl,
      borderWidth: 1,
      borderColor: colors.border,
      padding: 20,
      gap: 14,
      ...shadows.subtle,
    },
    profileRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 14,
    },
    avatarLg: {
      width: 54,
      height: 54,
      borderRadius: 27,
      backgroundColor: colors.ink,
      alignItems: 'center',
      justifyContent: 'center',
    },
    avatarText: {
      color: colors.onInk,
      fontSize: 21,
      fontWeight: '700',
    },
    userName: {
      fontFamily: fontFamily.display,
      fontSize: 21,
      fontWeight: '700',
      color: colors.ink,
    },
    userEmail: {
      fontSize: 13.5,
      color: colors.inkSecondary,
      marginTop: 2,
    },
    statsRow: {
      flexDirection: 'row',
      gap: 10,
    },
    statTile: {
      flex: 1,
      backgroundColor: colors.bg,
      borderRadius: radius.lg,
      borderWidth: 1,
      borderColor: colors.border,
      paddingVertical: 13,
      alignItems: 'center',
      gap: 2,
    },
    statVal: {
      fontSize: 21,
      fontWeight: '700',
      color: colors.ink,
    },
    statLabel: {
      fontSize: 12,
      color: colors.inkMuted,
      fontWeight: '600',
    },
    cardTitle: {
      fontFamily: fontFamily.display,
      fontSize: 18,
      fontWeight: '700',
      color: colors.ink,
    },
    cardSub: {
      fontSize: 13.5,
      lineHeight: 20,
      color: colors.inkSecondary,
    },
    sectionTop: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    countText: {
      fontSize: 13,
      fontWeight: '700',
      color: colors.inkMuted,
    },
    savedList: {
      gap: 10,
    },
    savedRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      padding: 10,
      borderRadius: radius.lg,
      backgroundColor: colors.bg,
      borderWidth: 1,
      borderColor: colors.border,
    },
    savedThumb: {
      width: 46,
      height: 46,
      borderRadius: radius.md,
      backgroundColor: colors.surfaceMuted,
    },
    savedName: {
      fontSize: 14.5,
      fontWeight: '700',
      color: colors.ink,
    },
    savedMeta: {
      fontSize: 12.5,
      color: colors.inkSecondary,
      marginTop: 2,
    },
    actionRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      backgroundColor: colors.surface,
      borderRadius: radius.xl,
      borderWidth: 1,
      borderColor: colors.border,
      paddingHorizontal: 20,
      paddingVertical: 16,
      ...shadows.subtle,
    },
    actionText: {
      flex: 1,
      fontSize: 15,
      fontWeight: '700',
      color: colors.ink,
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
    deleteErrText: {
      fontSize: 13,
      color: colors.danger,
      fontWeight: '600',
      textAlign: 'center',
    },
    modalActions: {
      flexDirection: 'row',
      gap: 10,
      width: '100%',
      marginTop: 8,
    },
  });
