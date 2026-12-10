import { Ionicons } from '@expo/vector-icons';
import React, { useMemo } from 'react';
import { Pressable, ScrollView, StyleSheet, Text } from 'react-native';
import { useTheme } from '@/context/ThemeContext';
import { SERVICE_CATEGORIES } from '@/data/seedSalons';
import { radius, ThemeColors } from '@/theme/tokens';
import { ServiceCategory } from '@/types/salon';

const CATEGORY_ICONS: Record<ServiceCategory, keyof typeof Ionicons.glyphMap> = {
  All: 'grid-outline',
  Haircuts: 'cut-outline',
  Coloring: 'color-palette-outline',
  Barber: 'man-outline',
  Nails: 'hand-left-outline',
  'Spa & Facial': 'leaf-outline',
  Styling: 'ribbon-outline',
};

interface CategoryStripProps {
  selected: ServiceCategory;
  onSelect: (category: ServiceCategory) => void;
}

export function CategoryStrip({ selected, onSelect }: CategoryStripProps) {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.container}
    >
      {SERVICE_CATEGORIES.map((category) => {
        const active = selected === category;
        return (
          <Pressable
            key={category}
            onPress={() => onSelect(category)}
            style={({ pressed }) => [
              styles.chip,
              active && styles.chipActive,
              pressed && { opacity: 0.85 },
            ]}
          >
            <Ionicons
              name={CATEGORY_ICONS[category]}
              size={15}
              color={active ? colors.onInk : colors.inkSecondary}
            />
            <Text style={[styles.chipText, active && styles.chipTextActive]}>{category}</Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    container: {
      gap: 8,
      paddingVertical: 4,
    },
    chip: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      paddingHorizontal: 15,
      paddingVertical: 10,
      borderRadius: radius.pill,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
    },
    chipActive: {
      backgroundColor: colors.ink,
      borderColor: colors.ink,
    },
    chipText: {
      fontSize: 13.5,
      fontWeight: '600',
      color: colors.inkSecondary,
    },
    chipTextActive: {
      color: colors.onInk,
    },
  });
