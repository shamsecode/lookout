import { Ionicons } from '@expo/vector-icons';
import { Tabs } from 'expo-router';
import React from 'react';
import { View } from 'react-native';
import { WebTopNav } from '@/components/WebTopNav';
import { useBookings } from '@/context/BookingContext';
import { useTheme } from '@/context/ThemeContext';
import { useResponsive } from '@/hooks/useResponsive';
import { isBookingUpcoming } from '@/utils/date';

export default function TabsLayout() {
  const { isWide } = useResponsive();
  const { bookings } = useBookings();
  const { colors } = useTheme();
  const upcomingCount = bookings.filter(
    (b) => b.status === 'confirmed' && isBookingUpcoming(b.date, b.timeSlot)
  ).length;

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <WebTopNav />
      <Tabs
        screenOptions={{
          headerShown: false,
          tabBarActiveTintColor: colors.accent,
          tabBarInactiveTintColor: colors.inkMuted,
          tabBarStyle: isWide
            ? { display: 'none' }
            : {
                backgroundColor: colors.surface,
                borderTopColor: colors.border,
                borderTopWidth: 1,
                height: 64,
                paddingBottom: 8,
                paddingTop: 6,
              },
          tabBarLabelStyle: {
            fontSize: 11.5,
            fontWeight: '600',
          },
        }}
      >
        <Tabs.Screen
          name="index"
          options={{
            title: 'Explore',
            tabBarIcon: ({ color, size }) => (
              <Ionicons
                name="compass-outline"
                size={size}
                color={typeof color === 'string' ? color : colors.inkMuted}
              />
            ),
          }}
        />
        <Tabs.Screen
          name="bookings"
          options={{
            title: 'Appointments',
            tabBarBadge: upcomingCount > 0 ? upcomingCount : undefined,
            tabBarBadgeStyle: { backgroundColor: colors.accent, color: colors.white, fontSize: 10 },
            tabBarIcon: ({ color, size }) => (
              <Ionicons
                name="calendar-outline"
                size={size}
                color={typeof color === 'string' ? color : colors.inkMuted}
              />
            ),
          }}
        />
        <Tabs.Screen
          name="profile"
          options={{
            title: 'Profile',
            tabBarIcon: ({ color, size }) => (
              <Ionicons
                name="person-outline"
                size={size}
                color={typeof color === 'string' ? color : colors.inkMuted}
              />
            ),
          }}
        />
      </Tabs>
    </View>
  );
}
