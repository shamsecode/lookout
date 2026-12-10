import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button } from '@/components/Button';
import { WebTopNav } from '@/components/WebTopNav';
import { useAuth } from '@/context/AuthContext';
import { useBookings } from '@/context/BookingContext';
import { useTheme } from '@/context/ThemeContext';
import { useResponsive } from '@/hooks/useResponsive';
import {
  approveSalonApplication,
  fetchAllSalonApplications,
  rejectSalonApplication,
  seedSalonsToFirestore,
} from '@/services/salonRepository';
import { fontFamily, radius, shadows, ThemeColors } from '@/theme/tokens';
import { ApplicationStatus, SalonApplication } from '@/types/salon';
import { formatCurrency, formatDuration } from '@/utils/date';

type FilterTab = 'pending' | 'approved' | 'rejected' | 'all';

export default function AdminVerificationScreen() {
  const { user, refreshClaims } = useAuth();
  const { refreshSalons } = useBookings();
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const { isWide, maxContainerWidth, horizontalPadding } = useResponsive();

  const [applications, setApplications] = useState<SalonApplication[]>([]);
  const [loading, setLoading] = useState(false);
  const [filter, setFilter] = useState<FilterTab>('pending');
  const [notesById, setNotesById] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);
  const [banner, setBanner] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [seeding, setSeeding] = useState(false);
  const [refreshingClaim, setRefreshingClaim] = useState(false);

  const canReview = Boolean(user?.isAdmin);

  const loadQueue = useCallback(async () => {
    if (!user || !canReview) return;
    setLoading(true);
    try {
      const list = await fetchAllSalonApplications(user);
      setApplications(list);
    } catch (err) {
      setBanner({
        type: 'err',
        text: err instanceof Error ? err.message : 'Unable to load verification queue.',
      });
    } finally {
      setLoading(false);
    }
  }, [user, canReview]);

  useEffect(() => {
    let active = true;
    if (!user || !canReview) return;
    fetchAllSalonApplications(user)
      .then((list) => {
        if (active) setApplications(list);
      })
      .catch((err) => {
        if (active) {
          setBanner({
            type: 'err',
            text: err instanceof Error ? err.message : 'Unable to load verification queue.',
          });
        }
      });
    return () => {
      active = false;
    };
  }, [user, canReview]);

  const counts = useMemo(() => {
    const c: Record<ApplicationStatus, number> = { pending: 0, approved: 0, rejected: 0 };
    for (const app of applications) {
      c[app.status] += 1;
    }
    return c;
  }, [applications]);

  const filtered = useMemo(() => {
    if (filter === 'all') return applications;
    return applications.filter((a) => a.status === filter);
  }, [applications, filter]);

  const handleApprove = async (app: SalonApplication) => {
    if (!user) return;
    setBusyId(app.id);
    setBanner(null);
    try {
      const { application } = await approveSalonApplication(
        user,
        app,
        notesById[app.id] || 'KYC & studio details verified. Welcome to Lookout!'
      );
      setApplications((prev) => prev.map((a) => (a.id === application.id ? application : a)));
      await refreshSalons();
      setBanner({
        type: 'ok',
        text: `${app.salonName} is now Verified and live on the Lookout marketplace.`,
      });
    } catch (err) {
      setBanner({
        type: 'err',
        text: err instanceof Error ? err.message : 'Failed to approve application.',
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleReject = async (app: SalonApplication) => {
    if (!user) return;
    setBusyId(app.id);
    setBanner(null);
    try {
      const updated = await rejectSalonApplication(user, app, notesById[app.id] || '');
      setApplications((prev) => prev.map((a) => (a.id === updated.id ? updated : a)));
      setBanner({
        type: 'ok',
        text: `Marked ${app.salonName} as Changes Requested.`,
      });
    } catch (err) {
      setBanner({
        type: 'err',
        text: err instanceof Error ? err.message : 'Failed to reject application.',
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleSeedSalons = async () => {
    setSeeding(true);
    setBanner(null);
    try {
      const count = await seedSalonsToFirestore();
      await refreshSalons();
      setBanner({ type: 'ok', text: `Seeded ${count} curated Indian salons into Cloud Firestore.` });
    } catch (err) {
      setBanner({
        type: 'err',
        text: err instanceof Error ? err.message : 'Failed to seed salons.',
      });
    } finally {
      setSeeding(false);
    }
  };

  const handleRefreshClaim = async () => {
    setRefreshingClaim(true);
    try {
      const nowAdmin = await refreshClaims();
      if (nowAdmin) {
        setBanner({ type: 'ok', text: 'Admin access verified. Welcome back.' });
      } else {
        setBanner({
          type: 'err',
          text: 'Your account does not currently have administrator permissions.',
        });
      }
    } finally {
      setRefreshingClaim(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={isWide ? [] : ['top']}>
      <WebTopNav />
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={loading} onRefresh={loadQueue} tintColor={colors.accent} />
        }
      >
        <View
          style={[
            styles.container,
            { maxWidth: maxContainerWidth, paddingHorizontal: horizontalPadding },
          ]}
        >
          <View style={styles.topBar}>
            <Pressable
              onPress={() => (router.canGoBack() ? router.back() : router.replace('/profile'))}
              style={styles.backBtn}
            >
              <Ionicons name="arrow-back" size={18} color={colors.ink} />
              <Text style={styles.backText}>Back</Text>
            </Pressable>
          </View>

          <View style={styles.headerRow}>
            <View style={{ flex: 1, gap: 4 }}>
              <Text style={styles.title}>Admin Verification Queue</Text>
              <Text style={styles.subtitle}>
                Verify Indian salon KYC documents and approve partner studios onto the live marketplace.
              </Text>
            </View>
            {canReview ? (
              <Button
                title="Seed Catalog"
                variant="outline"
                size="sm"
                loading={seeding}
                onPress={handleSeedSalons}
              />
            ) : null}
          </View>

          {banner ? (
            <View style={[styles.banner, banner.type === 'ok' ? styles.bannerOk : styles.bannerErr]}>
              <Ionicons
                name={banner.type === 'ok' ? 'checkmark-circle' : 'alert-circle-outline'}
                size={18}
                color={banner.type === 'ok' ? colors.sage : colors.danger}
              />
              <Text
                style={[
                  styles.bannerText,
                  { color: banner.type === 'ok' ? colors.sage : colors.danger },
                ]}
              >
                {banner.text}
              </Text>
            </View>
          ) : null}

          {!user ? (
            <View style={styles.gateCard}>
              <Ionicons name="shield-outline" size={36} color={colors.accent} />
              <Text style={styles.gateTitle}>Administrator Sign In Required</Text>
              <Text style={styles.gateSub}>
                Sign in with an authorized Lookout administrator account to review salon verification requests.
              </Text>
              <Button title="Sign In" onPress={() => router.push('/auth')} style={{ marginTop: 8 }} />
            </View>
          ) : !canReview ? (
            <View style={styles.gateCard}>
              <Ionicons name="lock-closed-outline" size={36} color={colors.accent} />
              <Text style={styles.gateTitle}>Access Restricted</Text>
              <Text style={styles.gateSub}>
                This verification portal is restricted to authorized Lookout administrators. If you were recently granted access, refresh your permissions below.
              </Text>
              <View style={styles.gateActions}>
                <Button
                  title="Back to Explore"
                  onPress={() => router.replace('/')}
                />
                <Button
                  title="Refresh Access"
                  variant="outline"
                  loading={refreshingClaim}
                  onPress={handleRefreshClaim}
                />
              </View>
            </View>
          ) : (
            <>
              {/* Stats */}
              <View style={styles.statsRow}>
                <StatCard label="Pending Review" value={counts.pending} tone="gold" />
                <StatCard label="Verified & Live" value={counts.approved} tone="sage" />
                <StatCard label="Changes Requested" value={counts.rejected} tone="danger" />
              </View>

              {/* Filter Tabs */}
              <View style={styles.filterRow}>
                {(['pending', 'approved', 'rejected', 'all'] as FilterTab[]).map((tab) => {
                  const active = filter === tab;
                  const label =
                    tab === 'pending'
                      ? `Pending (${counts.pending})`
                      : tab === 'approved'
                        ? `Approved (${counts.approved})`
                        : tab === 'rejected'
                          ? `Rejected (${counts.rejected})`
                          : `All (${applications.length})`;
                  return (
                    <Pressable
                      key={tab}
                      onPress={() => setFilter(tab)}
                      style={[styles.filterPill, active && styles.filterPillActive]}
                    >
                      <Text style={[styles.filterText, active && styles.filterTextActive]}>
                        {label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              {loading && applications.length === 0 ? (
                <ActivityIndicator size="large" color={colors.accent} style={{ margin: 40 }} />
              ) : filtered.length === 0 ? (
                <View style={styles.emptyCard}>
                  <Ionicons name="checkmark-done-outline" size={36} color={colors.inkMuted} />
                  <Text style={styles.emptyTitle}>No applications in this queue</Text>
                  <Text style={styles.emptySub}>
                    New salon partner submissions from &ldquo;List Your Salon&rdquo; will appear here for KYC
                    verification.
                  </Text>
                  <Button
                    title="Submit a Test Salon Application"
                    variant="outline"
                    onPress={() => router.push('/partner/apply')}
                    style={{ marginTop: 8 }}
                  />
                </View>
              ) : (
                <View style={styles.queueList}>
                  {filtered.map((app) => (
                    <View key={app.id} style={styles.reviewCard}>
                      <View style={styles.cardHeader}>
                        <View style={{ flex: 1 }}>
                          <Text style={styles.salonTitle}>{app.salonName}</Text>
                          <Text style={styles.salonSub}>
                            {app.address}, {app.neighborhood}, {app.city} — PIN {app.pincode}
                          </Text>
                        </View>
                        <StatusChip status={app.status} />
                      </View>

                      <Text style={styles.salonDesc}>{app.description}</Text>

                      {/* India KYC Box */}
                      <View style={styles.kycBox}>
                        <View style={styles.kycHeader}>
                          <Ionicons name="shield-checkmark-outline" size={16} color={colors.accent} />
                          <Text style={styles.kycHeading}>India Business KYC</Text>
                        </View>
                        <View style={styles.kycGrid}>
                          <KycItem label="Owner" value={`${app.ownerName} · ${app.ownerPhone}`} />
                          <KycItem label="Email" value={app.ownerEmail} />
                          <KycItem label="License Type" value={app.kyc.businessRegType} />
                          <KycItem label="Reg. Number" value={app.kyc.registrationNumber} />
                          <KycItem label="PAN" value={app.kyc.panNumber} />
                          <KycItem label="GSTIN" value={app.kyc.gstin || 'Not provided'} />
                        </View>
                      </View>

                      {/* Services & Stylists Snapshot */}
                      <View style={styles.snapshotBox}>
                        <Text style={styles.snapshotTitle}>
                          Services ({app.services.length}) · Stylists ({app.stylists.length}) ·{' '}
                          {app.openHours}
                        </Text>
                        {app.services.map((srv) => (
                          <View key={srv.id} style={styles.srvRow}>
                            <Text style={styles.srvName}>
                              {srv.name} ({formatDuration(srv.durationMin)})
                            </Text>
                            <Text style={styles.srvPrice}>{formatCurrency(srv.price)}</Text>
                          </View>
                        ))}
                      </View>

                      {app.status === 'pending' ? (
                        <View style={styles.decisionArea}>
                          <TextInput
                            value={notesById[app.id] ?? ''}
                            onChangeText={(txt) =>
                              setNotesById((prev) => ({ ...prev, [app.id]: txt }))
                            }
                            placeholder="Optional verification note or reason for rejection..."
                            placeholderTextColor={colors.inkMuted}
                            style={styles.noteInput}
                          />
                          <View style={styles.decisionBtns}>
                            <Button
                              title="Approve & Publish Verified"
                              loading={busyId === app.id}
                              onPress={() => handleApprove(app)}
                              style={{ flex: 1 }}
                            />
                            <Button
                              title="Request Changes"
                              variant="outline"
                              textStyle={{ color: colors.danger }}
                              disabled={busyId === app.id}
                              onPress={() => handleReject(app)}
                              style={{ borderColor: colors.dangerSoft }}
                            />
                          </View>
                        </View>
                      ) : (
                        <View style={styles.decisionDone}>
                          {app.reviewNotes ? (
                            <Text style={styles.doneNotes}>Note: {app.reviewNotes}</Text>
                          ) : null}
                          {app.status === 'approved' && app.approvedSalonId ? (
                            <Button
                              title="Open Live Listing"
                              size="sm"
                              variant="outline"
                              onPress={() => router.push(`/salon/${app.approvedSalonId}`)}
                              style={{ alignSelf: 'flex-start' }}
                            />
                          ) : null}
                        </View>
                      )}
                    </View>
                  ))}
                </View>
              )}
            </>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function StatCard({
  label,
  value,
  tone,
}: {
  label: string;
  value: number;
  tone: 'gold' | 'sage' | 'danger';
}) {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const accentColor =
    tone === 'sage' ? colors.sage : tone === 'danger' ? colors.danger : colors.gold;
  return (
    <View style={styles.statCard}>
      <Text style={[styles.statVal, { color: accentColor }]}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

function StatusChip({ status }: { status: ApplicationStatus }) {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const cfg =
    status === 'approved'
      ? { bg: colors.sageSoft, color: colors.sage, label: 'Approved' }
      : status === 'rejected'
        ? { bg: colors.dangerSoft, color: colors.danger, label: 'Rejected' }
        : { bg: colors.goldSoft, color: colors.gold, label: 'Pending' };
  return (
    <View style={[styles.statusChip, { backgroundColor: cfg.bg }]}>
      <Text style={[styles.statusChipText, { color: cfg.color }]}>{cfg.label}</Text>
    </View>
  );
}

function KycItem({ label, value }: { label: string; value: string }) {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  return (
    <View style={styles.kycItem}>
      <Text style={styles.kycLabel}>{label}</Text>
      <Text style={styles.kycVal}>{value}</Text>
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
    paddingBottom: 64,
    alignItems: 'center',
  },
  container: {
    width: '100%',
    maxWidth: 960,
    gap: 18,
  },
  topBar: {
    paddingTop: 14,
    flexDirection: 'row',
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
  headerRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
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
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 14,
    borderRadius: radius.lg,
  },
  bannerOk: {
    backgroundColor: colors.sageSoft,
  },
  bannerErr: {
    backgroundColor: colors.dangerSoft,
  },
  bannerText: {
    flex: 1,
    fontSize: 13.5,
    fontWeight: '600',
  },
  gateCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 32,
    alignItems: 'center',
    gap: 10,
  },
  gateTitle: {
    fontFamily: fontFamily.display,
    fontSize: 22,
    fontWeight: '700',
    color: colors.ink,
    textAlign: 'center',
  },
  gateSub: {
    fontSize: 14,
    lineHeight: 20,
    color: colors.inkSecondary,
    textAlign: 'center',
    maxWidth: 520,
  },
  gateActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginTop: 8,
  },
  statsRow: {
    flexDirection: 'row',
    gap: 12,
  },
  statCard: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    paddingVertical: 16,
    alignItems: 'center',
    gap: 3,
    ...shadows.subtle,
  },
  statVal: {
    fontSize: 26,
    fontWeight: '700',
  },
  statLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.inkMuted,
  },
  filterRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  filterPill: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  filterPillActive: {
    backgroundColor: colors.ink,
    borderColor: colors.ink,
  },
  filterText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.inkSecondary,
  },
  filterTextActive: {
    color: colors.onInk,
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
  },
  emptySub: {
    fontSize: 14,
    color: colors.inkSecondary,
    textAlign: 'center',
    maxWidth: 440,
  },
  queueList: {
    gap: 16,
  },
  reviewCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 20,
    gap: 14,
    ...shadows.card,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 12,
  },
  salonTitle: {
    fontFamily: fontFamily.display,
    fontSize: 22,
    fontWeight: '700',
    color: colors.ink,
  },
  salonSub: {
    fontSize: 13.5,
    color: colors.inkSecondary,
    marginTop: 2,
  },
  salonDesc: {
    fontSize: 14,
    lineHeight: 20,
    color: colors.inkSecondary,
  },
  statusChip: {
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: radius.pill,
  },
  statusChipText: {
    fontSize: 12,
    fontWeight: '700',
  },
  kycBox: {
    backgroundColor: colors.surfaceWarm,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.warmBorder,
    padding: 14,
    gap: 10,
  },
  kycHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  kycHeading: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.ink,
  },
  kycGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 14,
  },
  kycItem: {
    minWidth: 180,
    flex: 1,
    gap: 2,
  },
  kycLabel: {
    fontSize: 11.5,
    color: colors.inkMuted,
    fontWeight: '600',
  },
  kycVal: {
    fontSize: 13.5,
    fontWeight: '700',
    color: colors.ink,
  },
  snapshotBox: {
    backgroundColor: colors.bg,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 14,
    gap: 8,
  },
  snapshotTitle: {
    fontSize: 12.5,
    fontWeight: '700',
    color: colors.inkMuted,
  },
  srvRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 10,
  },
  srvName: {
    fontSize: 13.5,
    color: colors.ink,
  },
  srvPrice: {
    fontSize: 13.5,
    fontWeight: '700',
    color: colors.ink,
  },
  decisionArea: {
    gap: 10,
    paddingTop: 4,
  },
  noteInput: {
    backgroundColor: colors.bg,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    paddingHorizontal: 13,
    paddingVertical: 10,
    fontSize: 13.5,
    color: colors.ink,
  },
  decisionBtns: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  decisionDone: {
    gap: 10,
    paddingTop: 4,
  },
  doneNotes: {
    fontSize: 13,
    color: colors.inkSecondary,
    fontStyle: 'italic',
  },
});
