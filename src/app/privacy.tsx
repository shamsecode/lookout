import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React, { useMemo } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { WebTopNav } from '@/components/WebTopNav';
import { useTheme } from '@/context/ThemeContext';
import { useResponsive } from '@/hooks/useResponsive';
import { fontFamily, radius, shadows, ThemeColors } from '@/theme/tokens';

export default function PrivacyPolicyScreen() {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const { isWide, maxContainerWidth, horizontalPadding } = useResponsive();

  return (
    <SafeAreaView style={styles.safe} edges={isWide ? [] : ['top']}>
      <WebTopNav />
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <View
          style={[
            styles.container,
            { maxWidth: maxContainerWidth, paddingHorizontal: horizontalPadding },
          ]}
        >
          <View style={styles.topBar}>
            <Pressable
              onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}
              style={styles.backBtn}
            >
              <Ionicons name="arrow-back" size={18} color={colors.ink} />
              <Text style={styles.backText}>Back</Text>
            </Pressable>
          </View>

          <View style={styles.card}>
            <Text style={styles.eyebrow}>LOOKOUT SALON BOOKING · INDIA</Text>
            <Text style={styles.title}>Privacy Policy</Text>
            <Text style={styles.updated}>Effective Date: December 10, 2026</Text>

            <Section title="1. Information We Collect" styles={styles}>
              We collect only the information needed to provide salon discovery, booking, and
              verified partner onboarding:
              {'\n'}• Account Information: Your name and email address when you create a Lookout
              account via Firebase Authentication.
              {'\n'}• Appointment Details: Selected salon, services, stylist, date/time slot, and
              optional notes you provide when booking.
              {'\n'}• Location (Optional): With your explicit permission, approximate or precise
              device location is used to display nearby salons and travel distances. You may also
              select a city manually without granting GPS permission.
              {'\n'}• Salon Partner Verification (Optional): If you apply to list a salon, we
              collect business contact details, studio address/PIN code, and Indian business KYC
              identifiers (such as Shop & Establishment / Trade License / Udyam number, PAN, and
              optional GSTIN) strictly for verification.
              {'\n'}• Advertising & Device Identifiers: To keep Lookout free, we display
              advertisements (including via Google AdMob and web ad partners). Ad partners may
              collect device identifiers (such as Android Advertising ID), IP-based approximate
              location, diagnostics, and ad interaction data to serve, personalize, and measure ads.
            </Section>

            <Section title="2. How We Use Your Information" styles={styles}>
              • To authenticate your account and sync your bookings and saved salons across Web,
              iOS, and Android.
              {'\n'}• To check real-time chair availability and prevent double bookings.
              {'\n'}• To show salons near your chosen city or current GPS location.
              {'\n'}• To review and verify legitimate Indian salon businesses before listing them on
              Lookout.
              {'\n'}• To display relevant advertisements and measure ad performance so Lookout stays
              free to use.
              {'\n'}We never sell your booking history or partner KYC documents to third parties.
            </Section>

            <Section title="3. Advertising & Third-Party Ad Partners" styles={styles}>
              Lookout displays third-party ads (such as Google AdMob) in the mobile and web app.
              These partners may use cookies, SDKs, and device advertising identifiers (e.g., Google
              Advertising ID) to deliver personalized or non-personalized ads and prevent ad fraud.
              {'\n'}• Managing Ad Preferences: On Android, you can reset or delete your Advertising
              ID and opt out of personalized ads anytime via Settings → Privacy → Ads (or Google →
              Ads). On iOS, you can manage ad tracking in Settings → Privacy & Security → Tracking.
              {'\n'}• Learn how Google uses data from partner apps at:
              https://policies.google.com/technologies/partner-sites
            </Section>

            <Section title="4. Data Storage & Security" styles={styles}>
              Account authentication and application data are stored securely on Google Cloud
              Firebase (Authentication and Cloud Firestore in the asia-south1 Mumbai region)
              protected by HTTPS/TLS encryption in transit and strict per-user Firestore Security
              Rules. Personal booking records, profiles, and partner KYC submissions are private and
              never exposed publicly.
            </Section>

            <Section title="5. Data Retention & Account Deletion" styles={styles}>
              You can permanently delete your Lookout account at any time directly inside the app:
              {'\n'}1. Open Lookout and go to the Profile tab.
              {'\n'}2. Tap &ldquo;Delete Account&rdquo; and confirm deletion.
              {'\n\n'}Deleting your account immediately removes your Firebase Authentication login
              and personal user profile (including saved salons). Existing booking records linked to
              salon schedules are retained in anonymized/cancelled status only where needed for
              salon operational records, or removed upon email request.
            </Section>

            <Section title="6. Children's Privacy" styles={styles}>
              Lookout is intended for users aged 13 and older. We do not knowingly collect personal
              information from children under 13.
            </Section>

            <Section title="7. Contact Us" styles={styles}>
              For privacy questions, data access, or deletion requests, contact us at:
              {'\n'}Email: shamse.code@gmail.com
              {'\n'}Website: https://lookout-salon-web.onrender.com
            </Section>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function Section({
  title,
  children,
  styles,
}: {
  title: string;
  children: React.ReactNode;
  styles: ReturnType<typeof createStyles>;
}) {
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{title}</Text>
      <Text style={styles.body}>{children}</Text>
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
      maxWidth: 820,
      gap: 14,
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
    card: {
      backgroundColor: colors.surface,
      borderRadius: radius.xl,
      borderWidth: 1,
      borderColor: colors.border,
      padding: 26,
      gap: 16,
      ...shadows.subtle,
    },
    eyebrow: {
      fontSize: 11.5,
      fontWeight: '700',
      letterSpacing: 1,
      color: colors.accent,
    },
    title: {
      fontFamily: fontFamily.display,
      fontSize: 30,
      fontWeight: '700',
      color: colors.ink,
    },
    updated: {
      fontSize: 13,
      color: colors.inkMuted,
    },
    section: {
      gap: 6,
      paddingTop: 6,
    },
    sectionTitle: {
      fontFamily: fontFamily.display,
      fontSize: 18,
      fontWeight: '700',
      color: colors.ink,
    },
    body: {
      fontSize: 14,
      lineHeight: 22,
      color: colors.inkSecondary,
    },
  });
