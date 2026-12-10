import { Ionicons } from '@expo/vector-icons';
import React, { useMemo } from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useTheme } from '@/context/ThemeContext';
import { UserLocationState } from '@/hooks/useUserLocation';
import { fontFamily, radius, shadows, ThemeColors } from '@/theme/tokens';
import { INDIAN_CITY_CENTERS } from '@/utils/location';

const RADIUS_OPTIONS = [
  { label: '5 km', value: 5 },
  { label: '15 km', value: 15 },
  { label: '25 km', value: 25 },
  { label: '50 km', value: 50 },
  { label: 'Any', value: 0 },
];

interface LocationPickerModalProps {
  visible: boolean;
  onClose: () => void;
  location: UserLocationState;
  detecting: boolean;
  locationError: string;
  onDetectGps: () => Promise<UserLocationState | null>;
  onSelectCity: (city: string) => void;
  onSelectAllIndia: () => void;
  onChangeRadius: (km: number) => void;
}

export function LocationPickerModal({
  visible,
  onClose,
  location,
  detecting,
  locationError,
  onDetectGps,
  onSelectCity,
  onSelectAllIndia,
  onChangeRadius,
}: LocationPickerModalProps) {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);

  const handleUseGps = async () => {
    const res = await onDetectGps();
    if (res) onClose();
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={styles.sheet}>
          <View style={styles.header}>
            <View>
              <Text style={styles.title}>Choose Your Location</Text>
              <Text style={styles.subtitle}>See nearby salons and live travel distances</Text>
            </View>
            <Pressable onPress={onClose} style={styles.closeBtn} hitSlop={8}>
              <Ionicons name="close" size={20} color={colors.ink} />
            </Pressable>
          </View>

          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.body}>
            {/* GPS Detection Button */}
            <Pressable
              onPress={handleUseGps}
              disabled={detecting}
              style={({ pressed }) => [styles.gpsBtn, pressed && { opacity: 0.88 }]}
            >
              {detecting ? (
                <ActivityIndicator size="small" color={colors.white} />
              ) : (
                <Ionicons name="locate" size={18} color={colors.white} />
              )}
              <View style={{ flex: 1 }}>
                <Text style={styles.gpsTitle}>
                  {detecting ? 'Detecting your location...' : 'Use Current GPS Location'}
                </Text>
                <Text style={styles.gpsSub}>
                  Automatically find the closest salons near you
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color={colors.white} />
            </Pressable>

            {locationError ? (
              <View style={styles.errorBox}>
                <Ionicons name="alert-circle-outline" size={16} color={colors.danger} />
                <Text style={styles.errorText}>{locationError}</Text>
              </View>
            ) : null}

            {/* Radius selector */}
            <View style={styles.section}>
              <Text style={styles.sectionLabel}>Nearby search radius</Text>
              <View style={styles.radiusRow}>
                {RADIUS_OPTIONS.map((opt) => {
                  const active = location.radiusKm === opt.value;
                  return (
                    <Pressable
                      key={opt.label}
                      onPress={() => onChangeRadius(opt.value)}
                      style={[styles.radiusPill, active && styles.radiusPillActive]}
                    >
                      <Text style={[styles.radiusText, active && styles.radiusTextActive]}>
                        {opt.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            {/* Cities list */}
            <View style={styles.section}>
              <Text style={styles.sectionLabel}>Browse by city</Text>

              <Pressable
                onPress={() => {
                  onSelectAllIndia();
                  onClose();
                }}
                style={[styles.cityRow, location.mode === 'all' && styles.cityRowActive]}
              >
                <Ionicons
                  name="globe-outline"
                  size={18}
                  color={location.mode === 'all' ? colors.accent : colors.inkSecondary}
                />
                <View style={{ flex: 1 }}>
                  <Text style={styles.cityName}>All India</Text>
                  <Text style={styles.cityState}>Show curated salons across all cities</Text>
                </View>
                {location.mode === 'all' ? (
                  <Ionicons name="checkmark-circle" size={20} color={colors.accent} />
                ) : null}
              </Pressable>

              <View style={styles.cityGrid}>
                {INDIAN_CITY_CENTERS.map((item) => {
                  const active = location.mode === 'city' && location.city === item.city;
                  return (
                    <Pressable
                      key={item.city}
                      onPress={() => {
                        onSelectCity(item.city);
                        onClose();
                      }}
                      style={[styles.cityTile, active && styles.cityTileActive]}
                    >
                      <View style={styles.cityTileTop}>
                        <Text style={[styles.cityTileName, active && styles.cityTileNameActive]}>
                          {item.city}
                        </Text>
                        {active ? (
                          <Ionicons name="checkmark-circle" size={16} color={colors.accent} />
                        ) : null}
                      </View>
                      <Text style={styles.cityTileState}>{item.state}</Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    backdrop: {
      flex: 1,
      backgroundColor: colors.overlay,
      alignItems: 'center',
      justifyContent: 'center',
      padding: 18,
    },
    sheet: {
      width: '100%',
      maxWidth: 520,
      maxHeight: '86%',
      backgroundColor: colors.surface,
      borderRadius: radius.xl,
      borderWidth: 1,
      borderColor: colors.border,
      overflow: 'hidden',
      ...shadows.elevated,
    },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      padding: 20,
      borderBottomWidth: 1,
      borderBottomColor: colors.border,
    },
    title: {
      fontFamily: fontFamily.display,
      fontSize: 22,
      fontWeight: '700',
      color: colors.ink,
    },
    subtitle: {
      fontSize: 13,
      color: colors.inkMuted,
      marginTop: 2,
    },
    closeBtn: {
      width: 34,
      height: 34,
      borderRadius: 17,
      backgroundColor: colors.surfaceMuted,
      alignItems: 'center',
      justifyContent: 'center',
    },
    body: {
      padding: 20,
      gap: 18,
    },
    gpsBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      backgroundColor: colors.accent,
      padding: 15,
      borderRadius: radius.lg,
    },
    gpsTitle: {
      color: colors.white,
      fontSize: 15,
      fontWeight: '700',
    },
    gpsSub: {
      color: 'rgba(255,255,255,0.86)',
      fontSize: 12.5,
      marginTop: 2,
    },
    errorBox: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      backgroundColor: colors.dangerSoft,
      padding: 12,
      borderRadius: radius.md,
    },
    errorText: {
      flex: 1,
      fontSize: 12.5,
      color: colors.danger,
      fontWeight: '600',
    },
    section: {
      gap: 10,
    },
    sectionLabel: {
      fontSize: 12,
      fontWeight: '700',
      color: colors.inkMuted,
      textTransform: 'uppercase',
      letterSpacing: 0.7,
    },
    radiusRow: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 8,
    },
    radiusPill: {
      paddingHorizontal: 14,
      paddingVertical: 8,
      borderRadius: radius.pill,
      backgroundColor: colors.bg,
      borderWidth: 1,
      borderColor: colors.borderStrong,
    },
    radiusPillActive: {
      backgroundColor: colors.ink,
      borderColor: colors.ink,
    },
    radiusText: {
      fontSize: 13,
      fontWeight: '600',
      color: colors.inkSecondary,
    },
    radiusTextActive: {
      color: colors.onInk,
    },
    cityRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      padding: 13,
      borderRadius: radius.lg,
      backgroundColor: colors.bg,
      borderWidth: 1,
      borderColor: colors.border,
    },
    cityRowActive: {
      borderColor: colors.accent,
      backgroundColor: colors.surfaceWarm,
    },
    cityName: {
      fontSize: 14.5,
      fontWeight: '700',
      color: colors.ink,
    },
    cityState: {
      fontSize: 12,
      color: colors.inkMuted,
      marginTop: 1,
    },
    cityGrid: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 10,
    },
    cityTile: {
      width: '48.2%',
      padding: 12,
      borderRadius: radius.lg,
      backgroundColor: colors.bg,
      borderWidth: 1,
      borderColor: colors.border,
      gap: 2,
    },
    cityTileActive: {
      borderColor: colors.accent,
      backgroundColor: colors.surfaceWarm,
    },
    cityTileTop: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    cityTileName: {
      fontSize: 14,
      fontWeight: '700',
      color: colors.ink,
    },
    cityTileNameActive: {
      color: colors.accent,
    },
    cityTileState: {
      fontSize: 12,
      color: colors.inkMuted,
    },
  });
