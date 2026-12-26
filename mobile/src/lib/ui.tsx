import React from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { colors, radius, spacing } from './theme';
import { isApiConfigured, statusLabel } from './api';

export function Screen({ children, scroll = true }: { children: React.ReactNode; scroll?: boolean }) {
  if (!scroll) return <View style={styles.screen}>{children}</View>;
  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      {children}
    </ScrollView>
  );
}

export function UnconfiguredBanner() {
  if (isApiConfigured()) return null;
  return (
    <View style={[styles.banner, { backgroundColor: colors.warnBg }]}>
      <Text style={[styles.bannerText, { color: colors.warn }]}>
        Demo / unconfigured build: no CivicAlert API is connected
        (EXPO_PUBLIC_API_BASE_URL unset). You can browse content, but reports and
        messages cannot be sent and nothing is transmitted.
      </Text>
    </View>
  );
}

export function Card({ children, onPress }: { children: React.ReactNode; onPress?: () => void }) {
  if (onPress) {
    return (
      <Pressable style={({ pressed }) => [styles.card, pressed && { opacity: 0.85 }]} onPress={onPress}>
        {children}
      </Pressable>
    );
  }
  return <View style={styles.card}>{children}</View>;
}

export function H1({ children }: { children: React.ReactNode }) {
  return <Text style={styles.h1}>{children}</Text>;
}
export function H2({ children }: { children: React.ReactNode }) {
  return <Text style={styles.h2}>{children}</Text>;
}
export function Body({ children, muted }: { children: React.ReactNode; muted?: boolean }) {
  return <Text style={[styles.body, muted && { color: colors.muted }]}>{children}</Text>;
}
export function Small({ children }: { children: React.ReactNode }) {
  return <Text style={styles.small}>{children}</Text>;
}

export function StatusPill({ status }: { status: string }) {
  const good = status === 'resolved' || status === 'public';
  const bad = status === 'rejected' || status === 'hidden';
  return (
    <View
      style={[
        styles.pill,
        { backgroundColor: good ? colors.mint : bad ? colors.dangerBg : colors.infoBg },
      ]}>
      <Text style={[styles.pillText, { color: good ? colors.green : bad ? colors.danger : colors.navy }]}>
        {statusLabel(status)}
      </Text>
    </View>
  );
}

export function DemoPill() {
  return (
    <View style={[styles.pill, { backgroundColor: colors.warnBg }]}>
      <Text style={[styles.pillText, { color: colors.warn }]}>DEMO</Text>
    </View>
  );
}

export function Button({
  label,
  onPress,
  kind = 'primary',
  disabled,
  busy,
}: {
  label: string;
  onPress: () => void;
  kind?: 'primary' | 'navy' | 'ghost' | 'danger';
  disabled?: boolean;
  busy?: boolean;
}) {
  const bg =
    kind === 'primary' ? colors.green : kind === 'navy' ? colors.navy : kind === 'danger' ? colors.danger : 'transparent';
  const fg = kind === 'ghost' ? colors.green : '#FFFFFF';
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled || busy}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        { backgroundColor: bg, borderColor: kind === 'ghost' ? colors.green : bg },
        (disabled || busy) && { opacity: 0.5 },
        pressed && { opacity: 0.85 },
      ]}>
      {busy ? <ActivityIndicator color={fg} /> : <Text style={[styles.buttonText, { color: fg }]}>{label}</Text>}
    </Pressable>
  );
}

export function Field({
  label,
  value,
  onChangeText,
  placeholder,
  secure,
  multiline,
  keyboardType,
  autoCapitalize,
  hint,
}: {
  label: string;
  value: string;
  onChangeText: (v: string) => void;
  placeholder?: string;
  secure?: boolean;
  multiline?: boolean;
  keyboardType?: 'default' | 'email-address' | 'numeric' | 'decimal-pad' | 'phone-pad';
  autoCapitalize?: 'none' | 'sentences' | 'words' | 'characters';
  hint?: string;
}) {
  return (
    <View style={styles.fieldWrap}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        style={[styles.input, multiline && styles.inputMultiline]}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.muted}
        secureTextEntry={secure}
        multiline={multiline}
        keyboardType={keyboardType ?? 'default'}
        autoCapitalize={autoCapitalize ?? (keyboardType === 'email-address' ? 'none' : 'sentences')}
        autoCorrect={false}
      />
      {hint ? <Text style={styles.hint}>{hint}</Text> : null}
    </View>
  );
}

export function Toggle({
  label,
  value,
  onValueChange,
}: {
  label: string;
  value: boolean;
  onValueChange: (v: boolean) => void;
}) {
  return (
    <View style={styles.toggleRow}>
      <Text style={[styles.body, { flex: 1 }]}>{label}</Text>
      <Switch value={value} onValueChange={onValueChange} trackColor={{ true: colors.green }} />
    </View>
  );
}

export function Chip({
  label,
  selected,
  onPress,
}: {
  label: string;
  selected?: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={[styles.chip, selected && { backgroundColor: colors.green, borderColor: colors.green }]}>
      <Text style={[styles.chipText, selected && { color: '#FFFFFF' }]}>{label}</Text>
    </Pressable>
  );
}

export function ErrorNote({ error }: { error: string | null }) {
  if (!error) return null;
  return (
    <View style={[styles.banner, { backgroundColor: colors.dangerBg }]}>
      <Text style={[styles.bannerText, { color: colors.danger }]}>{error}</Text>
    </View>
  );
}

export function Notice({ text }: { text: string | null }) {
  if (!text) return null;
  return (
    <View style={[styles.banner, { backgroundColor: colors.mint }]}>
      <Text style={[styles.bannerText, { color: colors.greenDark }]}>{text}</Text>
    </View>
  );
}

export function Loading({ label = 'Loading…' }: { label?: string }) {
  return (
    <View style={styles.loading}>
      <ActivityIndicator color={colors.green} size="large" />
      <Text style={styles.small}>{label}</Text>
    </View>
  );
}

export function Empty({ text }: { text: string }) {
  return (
    <Card>
      <Body muted>{text}</Body>
    </Card>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  content: { padding: spacing.lg, gap: spacing.md, paddingBottom: spacing.xl * 2 },
  card: {
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    gap: spacing.sm,
  },
  h1: { fontSize: 26, fontWeight: '800', color: colors.navy },
  h2: { fontSize: 18, fontWeight: '700', color: colors.navy },
  body: { fontSize: 15, lineHeight: 21, color: colors.text },
  small: { fontSize: 13, lineHeight: 18, color: colors.muted },
  banner: { borderRadius: radius.md, padding: spacing.md },
  bannerText: { fontSize: 14, lineHeight: 20 },
  pill: { alignSelf: 'flex-start', borderRadius: radius.pill, paddingHorizontal: 10, paddingVertical: 3 },
  pillText: { fontSize: 12, fontWeight: '700' },
  button: {
    borderRadius: radius.md,
    borderWidth: 1,
    paddingVertical: 13,
    paddingHorizontal: spacing.lg,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 48,
  },
  buttonText: { fontSize: 16, fontWeight: '700' },
  fieldWrap: { gap: 6 },
  label: { fontSize: 14, fontWeight: '600', color: colors.navy },
  input: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: 11,
    fontSize: 15,
    color: colors.text,
  },
  inputMultiline: { minHeight: 96, textAlignVertical: 'top' },
  hint: { fontSize: 12, color: colors.muted },
  toggleRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: spacing.xs },
  chip: {
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: '#FFFFFF',
    borderRadius: radius.pill,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  chipText: { fontSize: 13, fontWeight: '600', color: colors.navy },
  loading: { alignItems: 'center', gap: spacing.sm, padding: spacing.xl },
});
