import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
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
import { useAuth } from '@/context/AuthContext';
import { useTheme } from '@/context/ThemeContext';
import { useResponsive } from '@/hooks/useResponsive';
import {
  fetchMySalonApplications,
  submitSalonApplication,
} from '@/services/salonRepository';
import { fontFamily, radius, shadows, ThemeColors } from '@/theme/tokens';
import {
  BusinessRegType,
  SalonApplication,
  SalonService,
  ServiceCategory,
  Stylist,
} from '@/types/salon';
import { formatCurrency } from '@/utils/date';

const INDIAN_CITIES = [
  'Mumbai',
  'Bengaluru',
  'New Delhi',
  'Gurugram',
  'Hyderabad',
  'Pune',
  'Chennai',
  'Kolkata',
];

const CATEGORIES: Exclude<ServiceCategory, 'All'>[] = [
  'Haircuts',
  'Coloring',
  'Barber',
  'Nails',
  'Spa & Facial',
  'Styling',
];

const REG_TYPES: BusinessRegType[] = [
  'Shop & Establishment / Gumasta',
  'Trade License',
  'MSME / Udyam',
  'GST Registration',
];

const DEFAULT_AVATAR =
  'https://images.unsplash.com/photo-1580618672591-eb180b1a973f?auto=format&fit=crop&w=400&q=80';

interface DraftService {
  id: string;
  name: string;
  category: Exclude<ServiceCategory, 'All'>;
  durationMin: string;
  price: string;
}

interface DraftStylist {
  id: string;
  name: string;
  role: string;
  specialty: string;
  yearsExp: string;
}

export default function PartnerApplyScreen() {
  const { user } = useAuth();
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const { isWide, maxContainerWidth, horizontalPadding } = useResponsive();

  const [activeTab, setActiveTab] = useState<'apply' | 'mine'>('apply');
  const [applications, setApplications] = useState<SalonApplication[]>([]);
  const [appsLoading, setAppsLoading] = useState(false);

  // Studio & location fields
  const [salonName, setSalonName] = useState('');
  const [tagline, setTagline] = useState('');
  const [description, setDescription] = useState('');
  const [selectedCategories, setSelectedCategories] = useState<Exclude<ServiceCategory, 'All'>[]>([
    'Haircuts',
    'Styling',
  ]);
  const [city, setCity] = useState('Mumbai');
  const [neighborhood, setNeighborhood] = useState('');
  const [address, setAddress] = useState('');
  const [pincode, setPincode] = useState('');
  const [openHours, setOpenHours] = useState('10:00 AM – 8:30 PM');
  const [priceTier, setPriceTier] = useState<'₹' | '₹₹' | '₹₹₹'>('₹₹');
  const [imageUrl, setImageUrl] = useState('');

  // Services & stylists builder
  const [services, setServices] = useState<DraftService[]>([
    {
      id: 'srv-1',
      name: 'Signature Haircut & Blowdry',
      category: 'Haircuts',
      durationMin: '45',
      price: '999',
    },
  ]);
  const [stylists, setStylists] = useState<DraftStylist[]>([
    {
      id: 'st-1',
      name: '',
      role: 'Senior Stylist',
      specialty: 'Haircuts & Styling',
      yearsExp: '5',
    },
  ]);

  // Owner & India KYC fields
  const [ownerName, setOwnerName] = useState(user?.displayName ?? '');
  const [ownerEmail, setOwnerEmail] = useState(user?.email ?? '');
  const [ownerPhone, setOwnerPhone] = useState(user?.phone ?? '+91 ');
  const [businessRegType, setBusinessRegType] = useState<BusinessRegType>(
    'Shop & Establishment / Gumasta'
  );
  const [registrationNumber, setRegistrationNumber] = useState('');
  const [panNumber, setPanNumber] = useState('');
  const [gstin, setGstin] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const loadMyApps = useCallback(async () => {
    if (!user) return;
    setAppsLoading(true);
    try {
      const list = await fetchMySalonApplications(user);
      setApplications(list);
    } catch (err) {
      console.warn('Failed to load salon applications:', err);
    } finally {
      setAppsLoading(false);
    }
  }, [user]);

  useEffect(() => {
    let active = true;
    if (!user) return;
    fetchMySalonApplications(user)
      .then((list) => {
        if (active) setApplications(list);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [user]);

  const toggleCategory = (cat: Exclude<ServiceCategory, 'All'>) => {
    setSelectedCategories((prev) =>
      prev.includes(cat)
        ? prev.length > 1
          ? prev.filter((c) => c !== cat)
          : prev
        : [...prev, cat]
    );
  };

  const addServiceRow = () => {
    setServices((prev) => [
      ...prev,
      {
        id: `srv-${Date.now()}`,
        name: '',
        category: selectedCategories[0] ?? 'Haircuts',
        durationMin: '45',
        price: '799',
      },
    ]);
  };

  const updateService = (id: string, patch: Partial<DraftService>) => {
    setServices((prev) => prev.map((s) => (s.id === id ? { ...s, ...patch } : s)));
  };

  const removeService = (id: string) => {
    setServices((prev) => (prev.length > 1 ? prev.filter((s) => s.id !== id) : prev));
  };

  const addStylistRow = () => {
    setStylists((prev) => [
      ...prev,
      {
        id: `st-${Date.now()}`,
        name: '',
        role: 'Stylist',
        specialty: '',
        yearsExp: '3',
      },
    ]);
  };

  const updateStylist = (id: string, patch: Partial<DraftStylist>) => {
    setStylists((prev) => prev.map((st) => (st.id === id ? { ...st, ...patch } : st)));
  };

  const removeStylist = (id: string) => {
    setStylists((prev) => (prev.length > 1 ? prev.filter((st) => st.id !== id) : prev));
  };

  const handleSubmit = async () => {
    setErrorMsg('');
    setSuccessMsg('');

    if (!user) {
      router.push('/auth');
      return;
    }

    const cleanPin = pincode.trim();
    const cleanPan = panNumber.trim().toUpperCase();
    const cleanGstin = gstin.trim().toUpperCase();

    if (salonName.trim().length < 2) return setErrorMsg('Please enter your salon name.');
    if (tagline.trim().length < 3) return setErrorMsg('Please enter a short salon tagline.');
    if (description.trim().length < 10) {
      return setErrorMsg('Please enter a description (at least 10 characters).');
    }
    if (neighborhood.trim().length < 2 || address.trim().length < 4) {
      return setErrorMsg('Please enter your salon neighborhood and street address.');
    }
    if (!/^[1-9][0-9]{5}$/.test(cleanPin)) {
      return setErrorMsg('Please enter a valid 6-digit Indian PIN code (e.g., 400050).');
    }
    if (!ownerName.trim() || !ownerEmail.trim() || ownerPhone.trim().length < 8) {
      return setErrorMsg('Please complete owner name, email, and mobile number.');
    }
    if (registrationNumber.trim().length < 4) {
      return setErrorMsg('Please enter your business license / registration number.');
    }
    if (!/^[A-Z]{5}[0-9]{4}[A-Z]$/.test(cleanPan)) {
      return setErrorMsg('Please enter a valid 10-character PAN number (e.g., ABCDE1234F).');
    }
    if (cleanGstin && cleanGstin.length !== 15) {
      return setErrorMsg('GSTIN must be 15 characters (or leave blank if not GST-registered).');
    }

    const validServices: SalonService[] = services
      .filter((s) => s.name.trim().length > 0)
      .map((s, idx) => ({
        id: `srv-${idx + 1}-${Date.now()}`,
        name: s.name.trim(),
        category: s.category,
        description: `${s.name.trim()} at ${salonName.trim()}.`,
        durationMin: Math.max(15, Number(s.durationMin) || 45),
        price: Math.max(99, Number(s.price) || 499),
        popular: idx === 0,
      }));

    if (validServices.length === 0) {
      return setErrorMsg('Please add at least one service with INR pricing.');
    }

    const validStylists: Stylist[] = stylists
      .filter((st) => st.name.trim().length > 0)
      .map((st, idx) => ({
        id: `st-${idx + 1}-${Date.now()}`,
        name: st.name.trim(),
        role: st.role.trim() || 'Stylist',
        specialty: st.specialty.trim() || selectedCategories.join(' & '),
        rating: 4.9,
        yearsExp: Math.max(1, Number(st.yearsExp) || 3),
        avatarUrl: DEFAULT_AVATAR,
        serviceCategories: selectedCategories,
      }));

    if (validStylists.length === 0) {
      return setErrorMsg('Please add at least one stylist name.');
    }

    setSubmitting(true);
    try {
      const created = await submitSalonApplication(user, {
        ownerName: ownerName.trim(),
        ownerEmail: ownerEmail.trim(),
        ownerPhone: ownerPhone.trim(),
        salonName: salonName.trim(),
        tagline: tagline.trim(),
        description: description.trim(),
        category: selectedCategories[0],
        categories: selectedCategories,
        address: address.trim(),
        neighborhood: neighborhood.trim(),
        city,
        pincode: cleanPin,
        openHours: openHours.trim() || '10:00 AM – 8:00 PM',
        priceTier,
        imageUrl: imageUrl.trim(),
        highlights: ['Verified Indian partner studio', 'Transparent INR pricing'],
        services: validServices,
        stylists: validStylists,
        kyc: {
          businessRegType,
          registrationNumber: registrationNumber.trim(),
          gstin: cleanGstin,
          panNumber: cleanPan,
        },
      });
      setApplications((prev) => [created, ...prev]);
      setSuccessMsg(
        `${created.salonName} has been submitted for KYC & studio verification. An admin will review and publish your verified listing shortly.`
      );
      setSalonName('');
      setTagline('');
      setDescription('');
      setAddress('');
      setNeighborhood('');
      setPincode('');
      setRegistrationNumber('');
      setPanNumber('');
      setGstin('');
      setActiveTab('mine');
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Unable to submit application. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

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
          {/* Top Bar */}
          <View style={styles.topBar}>
            <Pressable
              onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}
              style={styles.backBtn}
            >
              <Ionicons name="arrow-back" size={18} color={colors.ink} />
              <Text style={styles.backText}>Back</Text>
            </Pressable>
          </View>

          {/* Header */}
          <View style={styles.heroCard}>
            <View style={styles.eyebrowPill}>
              <Ionicons name="storefront-outline" size={14} color={colors.accent} />
              <Text style={styles.eyebrowText}>LOOKOUT FOR SALON PARTNERS · INDIA</Text>
            </View>
            <Text style={styles.title}>List your salon & get verified</Text>
            <Text style={styles.subtitle}>
              Submit your studio profile, INR service menu, team, and Indian business KYC details.
              Once verified by our review team, your salon goes live across web and mobile with a
              Verified badge.
            </Text>
          </View>

          {!user ? (
            <View style={styles.authGate}>
              <Ionicons name="lock-closed-outline" size={32} color={colors.accent} />
              <Text style={styles.gateTitle}>Sign in to list your salon</Text>
              <Text style={styles.gateSub}>
                Your account becomes the verified owner once your salon application is approved.
              </Text>
              <View style={styles.gateBtns}>
                <Button title="Sign In / Create Account" onPress={() => router.push('/auth')} />
              </View>
            </View>
          ) : (
            <>
              {/* Segmented Tabs */}
              <View style={styles.tabsRow}>
                <Pressable
                  onPress={() => setActiveTab('apply')}
                  style={[styles.tabBtn, activeTab === 'apply' && styles.tabBtnActive]}
                >
                  <Text style={[styles.tabText, activeTab === 'apply' && styles.tabTextActive]}>
                    New Application
                  </Text>
                </Pressable>
                <Pressable
                  onPress={() => {
                    setActiveTab('mine');
                    loadMyApps();
                  }}
                  style={[styles.tabBtn, activeTab === 'mine' && styles.tabBtnActive]}
                >
                  <Text style={[styles.tabText, activeTab === 'mine' && styles.tabTextActive]}>
                    My Applications ({applications.length})
                  </Text>
                </Pressable>
              </View>

              {successMsg ? (
                <View style={styles.successBox}>
                  <Ionicons name="checkmark-circle" size={20} color={colors.sage} />
                  <Text style={styles.successText}>{successMsg}</Text>
                </View>
              ) : null}

              {activeTab === 'mine' ? (
                <View style={styles.appsList}>
                  {appsLoading ? (
                    <ActivityIndicator size="large" color={colors.accent} style={{ margin: 32 }} />
                  ) : applications.length === 0 ? (
                    <View style={styles.emptyApps}>
                      <Ionicons name="document-text-outline" size={34} color={colors.inkMuted} />
                      <Text style={styles.emptyTitle}>No salon applications yet</Text>
                      <Text style={styles.emptySub}>
                        Submit your first salon studio to start receiving bookings on Lookout.
                      </Text>
                      <Button
                        title="Start Application"
                        onPress={() => setActiveTab('apply')}
                        style={{ marginTop: 8 }}
                      />
                    </View>
                  ) : (
                    applications.map((app) => (
                      <ApplicationStatusCard key={app.id} application={app} />
                    ))
                  )}
                </View>
              ) : (
                <View style={styles.formStack}>
                  {/* Section 1: Studio Details */}
                  <View style={styles.card}>
                    <SectionHeading
                      step="1"
                      title="Studio Profile & Location"
                      subtitle="How customers discover your salon on Lookout"
                    />

                    <Field label="Salon Name *">
                      <TextInput
                        value={salonName}
                        onChangeText={setSalonName}
                        placeholder="e.g., Noir & Scissors Hair Lounge"
                        placeholderTextColor={colors.inkMuted}
                        style={styles.input}
                      />
                    </Field>

                    <Field label="Short Tagline *">
                      <TextInput
                        value={tagline}
                        onChangeText={setTagline}
                        placeholder="e.g., Precision cuts, Keratin rituals & bridal styling"
                        placeholderTextColor={colors.inkMuted}
                        style={styles.input}
                      />
                    </Field>

                    <Field label="About Your Salon *">
                      <TextInput
                        value={description}
                        onChangeText={setDescription}
                        placeholder="Describe your ambience, products used, and specialties..."
                        placeholderTextColor={colors.inkMuted}
                        multiline
                        numberOfLines={3}
                        style={[styles.input, styles.textArea]}
                      />
                    </Field>

                    <Field label="Service Categories *">
                      <View style={styles.chipsWrap}>
                        {CATEGORIES.map((cat) => {
                          const active = selectedCategories.includes(cat);
                          return (
                            <Pressable
                              key={cat}
                              onPress={() => toggleCategory(cat)}
                              style={[styles.chip, active && styles.chipActive]}
                            >
                              <Text style={[styles.chipText, active && styles.chipTextActive]}>
                                {cat}
                              </Text>
                            </Pressable>
                          );
                        })}
                      </View>
                    </Field>

                    <Field label="City *">
                      <View style={styles.chipsWrap}>
                        {INDIAN_CITIES.map((c) => {
                          const active = city === c;
                          return (
                            <Pressable
                              key={c}
                              onPress={() => setCity(c)}
                              style={[styles.chip, active && styles.chipActive]}
                            >
                              <Text style={[styles.chipText, active && styles.chipTextActive]}>
                                {c}
                              </Text>
                            </Pressable>
                          );
                        })}
                      </View>
                    </Field>

                    <View style={styles.twoCol}>
                      <View style={{ flex: 1 }}>
                        <Field label="Neighborhood / Area *">
                          <TextInput
                            value={neighborhood}
                            onChangeText={setNeighborhood}
                            placeholder="e.g., Bandra West"
                            placeholderTextColor={colors.inkMuted}
                            style={styles.input}
                          />
                        </Field>
                      </View>
                      <View style={{ width: 150 }}>
                        <Field label="PIN Code *">
                          <TextInput
                            value={pincode}
                            onChangeText={setPincode}
                            placeholder="400050"
                            keyboardType="number-pad"
                            maxLength={6}
                            placeholderTextColor={colors.inkMuted}
                            style={styles.input}
                          />
                        </Field>
                      </View>
                    </View>

                    <Field label="Full Street Address *">
                      <TextInput
                        value={address}
                        onChangeText={setAddress}
                        placeholder="Shop / Floor, Building Name, Street"
                        placeholderTextColor={colors.inkMuted}
                        style={styles.input}
                      />
                    </Field>

                    <View style={styles.twoCol}>
                      <View style={{ flex: 1 }}>
                        <Field label="Working Hours *">
                          <TextInput
                            value={openHours}
                            onChangeText={setOpenHours}
                            placeholder="10:00 AM – 8:30 PM"
                            placeholderTextColor={colors.inkMuted}
                            style={styles.input}
                          />
                        </Field>
                      </View>
                      <View style={{ width: 170 }}>
                        <Field label="Price Tier">
                          <View style={styles.tierRow}>
                            {(['₹', '₹₹', '₹₹₹'] as const).map((tier) => (
                              <Pressable
                                key={tier}
                                onPress={() => setPriceTier(tier)}
                                style={[styles.tierBtn, priceTier === tier && styles.tierBtnActive]}
                              >
                                <Text
                                  style={[
                                    styles.tierText,
                                    priceTier === tier && styles.tierTextActive,
                                  ]}
                                >
                                  {tier}
                                </Text>
                              </Pressable>
                            ))}
                          </View>
                        </Field>
                      </View>
                    </View>

                    <Field label="Studio Cover Photo URL (optional)">
                      <TextInput
                        value={imageUrl}
                        onChangeText={setImageUrl}
                        placeholder="https://..."
                        autoCapitalize="none"
                        placeholderTextColor={colors.inkMuted}
                        style={styles.input}
                      />
                    </Field>
                  </View>

                  {/* Section 2: Services & Stylists */}
                  <View style={styles.card}>
                    <SectionHeading
                      step="2"
                      title="Services Menu (INR) & Stylists"
                      subtitle="Add your core services and team specialists"
                    />

                    <View style={styles.subGroupHeader}>
                      <Text style={styles.subGroupTitle}>Services ({services.length})</Text>
                      <Pressable onPress={addServiceRow} style={styles.addRowBtn}>
                        <Ionicons name="add" size={16} color={colors.accent} />
                        <Text style={styles.addRowText}>Add Service</Text>
                      </Pressable>
                    </View>

                    {services.map((srv, index) => (
                      <View key={srv.id} style={styles.builderRow}>
                        <View style={styles.builderRowTop}>
                          <Text style={styles.builderIndex}>Service {index + 1}</Text>
                          {services.length > 1 ? (
                            <Pressable onPress={() => removeService(srv.id)}>
                              <Text style={styles.removeText}>Remove</Text>
                            </Pressable>
                          ) : null}
                        </View>
                        <TextInput
                          value={srv.name}
                          onChangeText={(val) => updateService(srv.id, { name: val })}
                          placeholder="Service name (e.g., Haircut & Wash)"
                          placeholderTextColor={colors.inkMuted}
                          style={styles.input}
                        />
                        <View style={styles.twoCol}>
                          <View style={{ flex: 1 }}>
                            <Text style={styles.miniLabel}>Price (₹)</Text>
                            <TextInput
                              value={srv.price}
                              onChangeText={(val) => updateService(srv.id, { price: val })}
                              keyboardType="number-pad"
                              placeholder="999"
                              placeholderTextColor={colors.inkMuted}
                              style={styles.input}
                            />
                          </View>
                          <View style={{ flex: 1 }}>
                            <Text style={styles.miniLabel}>Duration (min)</Text>
                            <TextInput
                              value={srv.durationMin}
                              onChangeText={(val) => updateService(srv.id, { durationMin: val })}
                              keyboardType="number-pad"
                              placeholder="45"
                              placeholderTextColor={colors.inkMuted}
                              style={styles.input}
                            />
                          </View>
                        </View>
                      </View>
                    ))}

                    <View style={[styles.subGroupHeader, { marginTop: 10 }]}>
                      <Text style={styles.subGroupTitle}>Stylists ({stylists.length})</Text>
                      <Pressable onPress={addStylistRow} style={styles.addRowBtn}>
                        <Ionicons name="add" size={16} color={colors.accent} />
                        <Text style={styles.addRowText}>Add Stylist</Text>
                      </Pressable>
                    </View>

                    {stylists.map((st, index) => (
                      <View key={st.id} style={styles.builderRow}>
                        <View style={styles.builderRowTop}>
                          <Text style={styles.builderIndex}>Stylist {index + 1}</Text>
                          {stylists.length > 1 ? (
                            <Pressable onPress={() => removeStylist(st.id)}>
                              <Text style={styles.removeText}>Remove</Text>
                            </Pressable>
                          ) : null}
                        </View>
                        <View style={styles.twoCol}>
                          <View style={{ flex: 1 }}>
                            <TextInput
                              value={st.name}
                              onChangeText={(val) => updateStylist(st.id, { name: val })}
                              placeholder="Stylist full name *"
                              placeholderTextColor={colors.inkMuted}
                              style={styles.input}
                            />
                          </View>
                          <View style={{ flex: 1 }}>
                            <TextInput
                              value={st.role}
                              onChangeText={(val) => updateStylist(st.id, { role: val })}
                              placeholder="Role (e.g., Master Barber)"
                              placeholderTextColor={colors.inkMuted}
                              style={styles.input}
                            />
                          </View>
                        </View>
                        <View style={styles.twoCol}>
                          <View style={{ flex: 1 }}>
                            <TextInput
                              value={st.specialty}
                              onChangeText={(val) => updateStylist(st.id, { specialty: val })}
                              placeholder="Specialty (e.g., Balayage & Curls)"
                              placeholderTextColor={colors.inkMuted}
                              style={styles.input}
                            />
                          </View>
                          <View style={{ width: 110 }}>
                            <TextInput
                              value={st.yearsExp}
                              onChangeText={(val) => updateStylist(st.id, { yearsExp: val })}
                              keyboardType="number-pad"
                              placeholder="Yrs exp"
                              placeholderTextColor={colors.inkMuted}
                              style={styles.input}
                            />
                          </View>
                        </View>
                      </View>
                    ))}
                  </View>

                  {/* Section 3: Owner & India KYC */}
                  <View style={styles.card}>
                    <SectionHeading
                      step="3"
                      title="Owner Details & India Business KYC"
                      subtitle="Kept strictly private — visible only to Lookout verification admins"
                    />

                    <View style={styles.twoCol}>
                      <View style={{ flex: 1 }}>
                        <Field label="Owner Full Name *">
                          <TextInput
                            value={ownerName}
                            onChangeText={setOwnerName}
                            placeholder="Owner name"
                            placeholderTextColor={colors.inkMuted}
                            style={styles.input}
                          />
                        </Field>
                      </View>
                      <View style={{ flex: 1 }}>
                        <Field label="Business Mobile (+91) *">
                          <TextInput
                            value={ownerPhone}
                            onChangeText={setOwnerPhone}
                            placeholder="+91 98201 12345"
                            keyboardType="phone-pad"
                            placeholderTextColor={colors.inkMuted}
                            style={styles.input}
                          />
                        </Field>
                      </View>
                    </View>

                    <Field label="Owner Email *">
                      <TextInput
                        value={ownerEmail}
                        onChangeText={setOwnerEmail}
                        placeholder="owner@salon.in"
                        autoCapitalize="none"
                        keyboardType="email-address"
                        placeholderTextColor={colors.inkMuted}
                        style={styles.input}
                      />
                    </Field>

                    <Field label="Business Registration Document Type *">
                      <View style={styles.chipsWrap}>
                        {REG_TYPES.map((rt) => {
                          const active = businessRegType === rt;
                          return (
                            <Pressable
                              key={rt}
                              onPress={() => setBusinessRegType(rt)}
                              style={[styles.chip, active && styles.chipActive]}
                            >
                              <Text style={[styles.chipText, active && styles.chipTextActive]}>
                                {rt}
                              </Text>
                            </Pressable>
                          );
                        })}
                      </View>
                    </Field>

                    <Field label="Registration / License Number *">
                      <TextInput
                        value={registrationNumber}
                        onChangeText={setRegistrationNumber}
                        placeholder="e.g., MH/MUM/SE/2024/88412 or UDYAM-MH-19-0012345"
                        autoCapitalize="characters"
                        placeholderTextColor={colors.inkMuted}
                        style={styles.input}
                      />
                    </Field>

                    <View style={styles.twoCol}>
                      <View style={{ flex: 1 }}>
                        <Field label="Owner / Business PAN *">
                          <TextInput
                            value={panNumber}
                            onChangeText={setPanNumber}
                            placeholder="ABCDE1234F"
                            autoCapitalize="characters"
                            maxLength={10}
                            placeholderTextColor={colors.inkMuted}
                            style={styles.input}
                          />
                        </Field>
                      </View>
                      <View style={{ flex: 1 }}>
                        <Field label="GSTIN (Optional)">
                          <TextInput
                            value={gstin}
                            onChangeText={setGstin}
                            placeholder="27ABCDE1234F1Z5"
                            autoCapitalize="characters"
                            maxLength={15}
                            placeholderTextColor={colors.inkMuted}
                            style={styles.input}
                          />
                        </Field>
                      </View>
                    </View>

                    {errorMsg ? (
                      <View style={styles.errorBox}>
                        <Ionicons name="alert-circle-outline" size={18} color={colors.danger} />
                        <Text style={styles.errorText}>{errorMsg}</Text>
                      </View>
                    ) : null}

                    <Button
                      title="Submit Salon for Verification"
                      size="lg"
                      loading={submitting}
                      onPress={handleSubmit}
                      style={{ marginTop: 6 }}
                    />
                  </View>
                </View>
              )}
            </>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function SectionHeading({
  step,
  title,
  subtitle,
}: {
  step: string;
  title: string;
  subtitle: string;
}) {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  return (
    <View style={styles.stepHeader}>
      <View style={styles.stepNum}>
        <Text style={styles.stepNumText}>{step}</Text>
      </View>
      <View style={{ flex: 1 }}>
        <Text style={styles.stepTitle}>{title}</Text>
        <Text style={styles.stepSub}>{subtitle}</Text>
      </View>
    </View>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      {children}
    </View>
  );
}

function ApplicationStatusCard({ application }: { application: SalonApplication }) {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const badge =
    application.status === 'approved'
      ? { bg: colors.sageSoft, color: colors.sage, label: 'Verified & Live' }
      : application.status === 'rejected'
        ? { bg: colors.dangerSoft, color: colors.danger, label: 'Changes Requested' }
        : { bg: colors.goldSoft, color: colors.gold, label: 'Pending Verification' };

  const minPrice =
    application.services.length > 0
      ? Math.min(...application.services.map((s) => s.price))
      : 0;

  return (
    <View style={styles.appCard}>
      <View style={styles.appCardTop}>
        <View style={{ flex: 1 }}>
          <Text style={styles.appName}>{application.salonName}</Text>
          <Text style={styles.appLoc}>
            {application.neighborhood}, {application.city} · PIN {application.pincode}
          </Text>
        </View>
        <View style={[styles.statusBadge, { backgroundColor: badge.bg }]}>
          <Text style={[styles.statusBadgeText, { color: badge.color }]}>{badge.label}</Text>
        </View>
      </View>

      <Text style={styles.appMeta}>
        {application.services.length} services (from {formatCurrency(minPrice)}) ·{' '}
        {application.stylists.length} stylists · {application.kyc.businessRegType}
      </Text>

      {application.reviewNotes ? (
        <View style={styles.reviewNoteBox}>
          <Text style={styles.reviewNoteLabel}>Reviewer Feedback:</Text>
          <Text style={styles.reviewNoteText}>{application.reviewNotes}</Text>
        </View>
      ) : null}

      {application.status === 'approved' && application.approvedSalonId ? (
        <Button
          title="View Live Salon Page"
          size="sm"
          onPress={() => router.push(`/salon/${application.approvedSalonId}`)}
          style={{ alignSelf: 'flex-start' }}
        />
      ) : null}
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
    maxWidth: 860,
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
  heroCard: {
    backgroundColor: colors.surfaceWarm,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.warmBorder,
    padding: 24,
    gap: 8,
  },
  eyebrowPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'flex-start',
    backgroundColor: colors.surface,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
  },
  eyebrowText: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.7,
    color: colors.accent,
  },
  title: {
    fontFamily: fontFamily.display,
    fontSize: 30,
    fontWeight: '700',
    color: colors.ink,
  },
  subtitle: {
    fontSize: 14.5,
    lineHeight: 21,
    color: colors.inkSecondary,
  },
  authGate: {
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
  },
  gateSub: {
    fontSize: 14,
    color: colors.inkSecondary,
    textAlign: 'center',
    maxWidth: 420,
  },
  gateBtns: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginTop: 8,
  },
  tabsRow: {
    flexDirection: 'row',
    backgroundColor: colors.surfaceMuted,
    padding: 4,
    borderRadius: radius.pill,
    alignSelf: 'flex-start',
  },
  tabBtn: {
    paddingVertical: 9,
    paddingHorizontal: 18,
    borderRadius: radius.pill,
  },
  tabBtnActive: {
    backgroundColor: colors.surface,
    ...shadows.subtle,
  },
  tabText: {
    fontSize: 13.5,
    fontWeight: '600',
    color: colors.inkSecondary,
  },
  tabTextActive: {
    color: colors.ink,
    fontWeight: '700',
  },
  successBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    backgroundColor: colors.sageSoft,
    padding: 16,
    borderRadius: radius.lg,
  },
  successText: {
    flex: 1,
    fontSize: 14,
    lineHeight: 20,
    color: colors.sage,
    fontWeight: '600',
  },
  formStack: {
    gap: 20,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 22,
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
    fontSize: 20,
    fontWeight: '700',
    color: colors.ink,
  },
  stepSub: {
    fontSize: 13,
    color: colors.inkMuted,
  },
  field: {
    gap: 6,
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.ink,
  },
  miniLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.inkSecondary,
    marginBottom: 4,
  },
  input: {
    backgroundColor: colors.bg,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    paddingHorizontal: 13,
    paddingVertical: 11,
    fontSize: 14,
    color: colors.ink,
  },
  textArea: {
    minHeight: 82,
    textAlignVertical: 'top',
  },
  twoCol: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  chipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: radius.pill,
    backgroundColor: colors.bg,
    borderWidth: 1,
    borderColor: colors.borderStrong,
  },
  chipActive: {
    backgroundColor: colors.ink,
    borderColor: colors.ink,
  },
  chipText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.inkSecondary,
  },
  chipTextActive: {
    color: colors.onInk,
  },
  tierRow: {
    flexDirection: 'row',
    gap: 6,
  },
  tierBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    backgroundColor: colors.bg,
    alignItems: 'center',
  },
  tierBtnActive: {
    backgroundColor: colors.ink,
    borderColor: colors.ink,
  },
  tierText: {
    fontSize: 13.5,
    fontWeight: '700',
    color: colors.inkSecondary,
  },
  tierTextActive: {
    color: colors.onInk,
  },
  subGroupHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  subGroupTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.ink,
  },
  addRowBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radius.pill,
    backgroundColor: colors.accentSoft,
  },
  addRowText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: colors.accent,
  },
  builderRow: {
    backgroundColor: colors.bg,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 14,
    gap: 10,
  },
  builderRowTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  builderIndex: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.inkMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  removeText: {
    fontSize: 12.5,
    fontWeight: '600',
    color: colors.danger,
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.dangerSoft,
    padding: 13,
    borderRadius: radius.md,
  },
  errorText: {
    flex: 1,
    fontSize: 13.5,
    color: colors.danger,
    fontWeight: '600',
  },
  appsList: {
    gap: 14,
  },
  emptyApps: {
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
  },
  appCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 20,
    gap: 10,
    ...shadows.subtle,
  },
  appCardTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 10,
  },
  appName: {
    fontFamily: fontFamily.display,
    fontSize: 20,
    fontWeight: '700',
    color: colors.ink,
  },
  appLoc: {
    fontSize: 13.5,
    color: colors.inkSecondary,
    marginTop: 2,
  },
  statusBadge: {
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: radius.pill,
  },
  statusBadgeText: {
    fontSize: 12,
    fontWeight: '700',
  },
  appMeta: {
    fontSize: 13,
    color: colors.inkMuted,
  },
  reviewNoteBox: {
    backgroundColor: colors.bg,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 12,
    gap: 3,
  },
  reviewNoteLabel: {
    fontSize: 11.5,
    fontWeight: '700',
    color: colors.inkMuted,
  },
  reviewNoteText: {
    fontSize: 13.5,
    color: colors.ink,
  },
});
