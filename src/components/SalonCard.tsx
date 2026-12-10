import { Ionicons } from '@expo/vector-icons';
import React, { useMemo } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { useTheme } from '@/context/ThemeContext';
import { fontFamily, radius, shadows, ThemeColors } from '@/theme/tokens';
import { Salon } from '@/types/salon';
import { formatCurrency } from '@/utils/date';
import { formatDistance } from '@/utils/location';

interface SalonCardProps {
  salon: Salon;
  distanceKm?: number | null;
  isFavorite: boolean;
  onToggleFavorite: () => void;
  onPress: () => void;
}

export function SalonCard({
  salon,
  distanceKm,
  isFavorite,
  onToggleFavorite,
  onPress,
}: SalonCardProps) {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.card, pressed && styles.cardPressed]}
    >
      <View style={styles.imageWrap}>
        <Image source={{ uri: salon.imageUrl }} style={styles.image} resizeMode="cover" />
        <View style={styles.topRow}>
          <View style={[styles.statusBadge, salon.isOpenNow ? styles.openBadge : styles.closedBadge]}>
            <View
              style={[
                styles.statusDot,
                { backgroundColor: salon.isOpenNow ? colors.sage : colors.inkMuted },
              ]}
            />
            <Text
              style={[
                styles.statusText,
                { color: salon.isOpenNow ? colors.sage : colors.inkSecondary },
              ]}
            >
              {salon.isOpenNow ? 'Open now' : 'Opens tomorrow'}
            </Text>
          </View>

          <Pressable
            onPress={(e) => {
              e.stopPropagation();
              onToggleFavorite();
            }}
            hitSlop={10}
            style={styles.heartBtn}
            accessibilityLabel={isFavorite ? 'Remove from favorites' : 'Add to favorites'}
          >
            <Ionicons
              name={isFavorite ? 'heart' : 'heart-outline'}
              size={18}
              color={isFavorite ? colors.accent : colors.ink}
            />
          </Pressable>
        </View>

        <View style={styles.ratingPill}>
          <Ionicons name="star" size={13} color={colors.gold} />
          <Text style={styles.ratingVal}>{salon.rating.toFixed(1)}</Text>
          <Text style={styles.ratingCount}>({salon.reviewCount})</Text>
        </View>
      </View>

      <View style={styles.body}>
        <View style={styles.headerRow}>
          <Text style={styles.name} numberOfLines={1}>
            {salon.name}
          </Text>
          {salon.verified ? (
            <Ionicons name="checkmark-circle" size={16} color={colors.accent} />
          ) : null}
        </View>

        <Text style={styles.meta} numberOfLines={1}>
          {salon.neighborhood}, {salon.city}
          {typeof distanceKm === 'number' ? ` · ${formatDistance(distanceKm)} away` : ''} ·{' '}
          {salon.priceTier}
        </Text>

        <Text style={styles.tagline} numberOfLines={2}>
          {salon.tagline}
        </Text>

        <View style={styles.tagsRow}>
          {salon.categories.slice(0, 3).map((cat) => (
            <View key={cat} style={styles.catTag}>
              <Text style={styles.catTagText}>{cat}</Text>
            </View>
          ))}
        </View>

        <View style={styles.footer}>
          <View style={styles.availWrap}>
            <Ionicons name="time-outline" size={14} color={colors.sage} />
            <Text style={styles.availText}>{salon.nextAvailableLabel}</Text>
          </View>
          <Text style={styles.priceText}>
            From <Text style={styles.priceAmount}>{formatCurrency(salon.startingPrice)}</Text>
          </Text>
        </View>
      </View>
    </Pressable>
  );
}

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    card: {
      backgroundColor: colors.surface,
      borderRadius: radius.lg,
      borderWidth: 1,
      borderColor: colors.border,
      overflow: 'hidden',
      ...shadows.card,
    },
    cardPressed: {
      transform: [{ scale: 0.99 }],
      opacity: 0.96,
    },
    imageWrap: {
      width: '100%',
      height: 196,
      backgroundColor: colors.surfaceMuted,
      position: 'relative',
    },
    image: {
      width: '100%',
      height: '100%',
    },
    topRow: {
      position: 'absolute',
      top: 12,
      left: 12,
      right: 12,
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
    },
    statusBadge: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      paddingHorizontal: 10,
      paddingVertical: 5,
      borderRadius: radius.pill,
    },
    openBadge: {
      backgroundColor: colors.badgeSurface,
    },
    closedBadge: {
      backgroundColor: colors.badgeSurface,
    },
    statusDot: {
      width: 7,
      height: 7,
      borderRadius: 4,
    },
    statusText: {
      fontSize: 11.5,
      fontWeight: '700',
    },
    heartBtn: {
      width: 34,
      height: 34,
      borderRadius: 17,
      backgroundColor: colors.badgeSurface,
      alignItems: 'center',
      justifyContent: 'center',
    },
    ratingPill: {
      position: 'absolute',
      bottom: 12,
      left: 12,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
      backgroundColor: 'rgba(20, 18, 16, 0.86)',
      paddingHorizontal: 10,
      paddingVertical: 5,
      borderRadius: radius.pill,
    },
    ratingVal: {
      color: colors.white,
      fontSize: 12.5,
      fontWeight: '700',
    },
    ratingCount: {
      color: 'rgba(255,255,255,0.75)',
      fontSize: 11.5,
    },
    body: {
      padding: 16,
      gap: 6,
    },
    headerRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
    },
    name: {
      fontFamily: fontFamily.display,
      fontSize: 19,
      fontWeight: '700',
      color: colors.ink,
      flexShrink: 1,
    },
    meta: {
      fontSize: 12.5,
      color: colors.inkMuted,
      fontWeight: '500',
    },
    tagline: {
      fontSize: 13.5,
      color: colors.inkSecondary,
      lineHeight: 19,
      marginTop: 2,
    },
    tagsRow: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 6,
      marginTop: 6,
    },
    catTag: {
      backgroundColor: colors.surfaceMuted,
      paddingHorizontal: 9,
      paddingVertical: 4,
      borderRadius: radius.sm,
    },
    catTagText: {
      fontSize: 11.5,
      fontWeight: '600',
      color: colors.inkSecondary,
    },
    footer: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginTop: 10,
      paddingTop: 12,
      borderTopWidth: 1,
      borderTopColor: colors.border,
    },
    availWrap: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 5,
    },
    availText: {
      fontSize: 12.5,
      fontWeight: '600',
      color: colors.sage,
    },
    priceText: {
      fontSize: 12.5,
      color: colors.inkMuted,
    },
    priceAmount: {
      fontSize: 15,
      fontWeight: '700',
      color: colors.ink,
    },
  });
