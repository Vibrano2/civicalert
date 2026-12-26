import React, { useCallback, useEffect, useState } from 'react';
import { Text } from 'react-native';
import { useRouter } from 'expo-router';
import { NotificationItem, api, apiErrorText, formatDate } from '../src/lib/api';
import { useAuth } from '../src/lib/auth';
import { Body, Button, Card, Empty, ErrorNote, Loading, Screen, Small, UnconfiguredBanner } from '../src/lib/ui';
import { colors } from '../src/lib/theme';

export default function NotificationsScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [unread, setUnread] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!user) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const data = await api.notifications();
      setItems(data.results);
      setUnread(data.unread);
      setError(null);
    } catch (err) {
      setError(apiErrorText(err));
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    void load();
  }, [load]);

  async function markRead(item: NotificationItem) {
    try {
      await api.notificationRead(item.id);
      await load();
    } catch (err) {
      setError(apiErrorText(err));
    }
  }

  async function markAll() {
    try {
      await api.notificationsReadAll();
      await load();
    } catch (err) {
      setError(apiErrorText(err));
    }
  }

  if (!user) {
    return (
      <Screen>
        <UnconfiguredBanner />
        <Body>Sign in to see notifications. Push notifications are not enabled in this build; these are in-app only.</Body>
        <Button label="Sign in" onPress={() => router.push('/login')} />
      </Screen>
    );
  }

  return (
    <Screen>
      <UnconfiguredBanner />
      <Small>
        {unread} unread · in-app notifications only (no push in this build)
      </Small>
      <ErrorNote error={error} />
      {loading ? (
        <Loading />
      ) : items.length === 0 ? (
        <Empty text="No notifications yet." />
      ) : (
        items.map((n) => (
          <Card key={n.id} onPress={() => void markRead(n)}>
            <Text style={{ fontWeight: n.readAt ? '600' : '800', color: colors.navy }}>{n.title}</Text>
            <Body>{n.body}</Body>
            <Small>
              {formatDate(n.createdAt)}
              {n.reportPublicId ? ` · ${n.reportPublicId}` : ''}
              {n.readAt ? ' · read' : ' · tap to mark read'}
            </Small>
          </Card>
        ))
      )}
      {unread > 0 && <Button label="Mark all read" kind="ghost" onPress={() => void markAll()} />}
      <Button label="Refresh" kind="ghost" onPress={() => void load()} />
    </Screen>
  );
}
