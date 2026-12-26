import React from 'react';
import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../../src/lib/theme';

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerStyle: { backgroundColor: colors.navy },
        headerTintColor: '#FFFFFF',
        headerTitleStyle: { fontWeight: '800' },
        tabBarActiveTintColor: colors.green,
        tabBarInactiveTintColor: colors.muted,
        tabBarStyle: { height: 62, paddingBottom: 8, paddingTop: 6 },
      }}>
      <Tabs.Screen
        name="index"
        options={{
          title: 'CivicAlert',
          tabBarLabel: 'Home',
          tabBarIcon: ({ color, size }) => <Ionicons name="home" color={color as string} size={size} />,
        }}
      />
      <Tabs.Screen
        name="reports"
        options={{
          title: 'Public reports',
          tabBarLabel: 'Reports',
          tabBarIcon: ({ color, size }) => <Ionicons name="list" color={color as string} size={size} />,
        }}
      />
      <Tabs.Screen
        name="report"
        options={{
          title: 'Report an issue',
          tabBarLabel: 'Report',
          tabBarIcon: ({ color, size }) => <Ionicons name="add-circle" color={color as string} size={size + 4} />,
        }}
      />
      <Tabs.Screen
        name="track"
        options={{
          title: 'Track a report',
          tabBarLabel: 'Track',
          tabBarIcon: ({ color, size }) => <Ionicons name="search" color={color as string} size={size} />,
        }}
      />
      <Tabs.Screen
        name="more"
        options={{
          title: 'More',
          tabBarLabel: 'More',
          tabBarIcon: ({ color, size }) => <Ionicons name="menu" color={color as string} size={size} />,
        }}
      />
    </Tabs>
  );
}
