import React from 'react';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { AuthProvider } from '../src/lib/auth';
import { colors } from '../src/lib/theme';

export default function RootLayout() {
  return (
    <AuthProvider>
      <StatusBar style="light" />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: colors.navy },
          headerTintColor: '#FFFFFF',
          headerTitleStyle: { fontWeight: '800' },
          contentStyle: { backgroundColor: colors.bg },
        }}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="report/[id]" options={{ title: 'Report details' }} />
        <Stack.Screen name="map" options={{ title: 'Report map' }} />
        <Stack.Screen name="authorities" options={{ title: 'Authorities' }} />
        <Stack.Screen name="pilot" options={{ title: 'Pilot request' }} />
        <Stack.Screen name="contact" options={{ title: 'Contact' }} />
        <Stack.Screen name="law" options={{ title: 'Know the law' }} />
        <Stack.Screen name="about" options={{ title: 'About CivicAlert' }} />
        <Stack.Screen name="privacy" options={{ title: 'Privacy' }} />
        <Stack.Screen name="terms" options={{ title: 'Terms' }} />
        <Stack.Screen name="login" options={{ title: 'Sign in' }} />
        <Stack.Screen name="register" options={{ title: 'Create account' }} />
        <Stack.Screen name="otp" options={{ title: 'Email code sign-in' }} />
        <Stack.Screen name="totp" options={{ title: 'Two-factor (staff)' }} />
        <Stack.Screen name="my-reports" options={{ title: 'My reports' }} />
        <Stack.Screen name="notifications" options={{ title: 'Notifications' }} />
        <Stack.Screen name="moderation/index" options={{ title: 'Moderation queue' }} />
        <Stack.Screen name="moderation/[id]" options={{ title: 'Moderate report' }} />
        <Stack.Screen name="agency/index" options={{ title: 'Agency dashboard' }} />
        <Stack.Screen name="agency/[id]" options={{ title: 'Agency report' }} />
        <Stack.Screen name="admin" options={{ title: 'Admin' }} />
        <Stack.Screen name="settings" options={{ title: 'Settings' }} />
      </Stack>
    </AuthProvider>
  );
}
