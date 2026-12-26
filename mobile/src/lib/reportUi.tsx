import React from 'react';
import { Image, Linking, StyleSheet, Text, View } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { PhotoFile, PublicReport, ReporterReport, StaffReport, externalMapsUrl, formatDate } from './api';
import { Body, Button, Card, DemoPill, Small, StatusPill } from './ui';
import { colors, radius, spacing } from './theme';

export function ReportCard({
  report,
  onPress,
}: {
  report: PublicReport | ReporterReport | StaffReport;
  onPress?: () => void;
}) {
  return (
    <Card onPress={onPress}>
      <View style={styles.row}>
        <Text style={styles.category}>{report.category.label}</Text>
        {report.isDemo ? <DemoPill /> : null}
        <StatusPill status={report.status} />
      </View>
      <Text style={styles.title}>{report.title}</Text>
      <Small>
        {report.publicId} · {report.state}
        {report.lga ? ` · ${report.lga}` : ''} · {formatDate(report.createdAt)}
      </Small>
      {'visibility' in report ? <Small>Visibility: {report.visibility.replace(/_/g, ' ')}</Small> : null}
    </Card>
  );
}

export function EventsTimeline({ report }: { report: PublicReport | StaffReport }) {
  if (!report.events?.length) return <Small>No public updates yet.</Small>;
  return (
    <View style={{ gap: spacing.sm }}>
      {report.events.map((e, i) => (
        <View key={i} style={styles.event}>
          <Text style={styles.eventTitle}>
            {e.toStatus ? e.toStatus.replace(/_/g, ' ') : e.eventType.replace(/_/g, ' ')} · {e.actorLabel}
          </Text>
          {e.publicNote ? <Body>{e.publicNote}</Body> : null}
          <Small>{formatDate(e.occurredAt)}</Small>
        </View>
      ))}
    </View>
  );
}

export function PublicPin({ report }: { report: PublicReport }) {
  if (!report.publicLocation) {
    return <Small>Public location pin hidden by moderators. Area: {report.state}{report.lga ? `, ${report.lga}` : ''}.</Small>;
  }
  const { lat, lng } = report.publicLocation;
  return (
    <View style={{ gap: spacing.sm }}>
      <Small>
        Approximate public pin (grid-snapped, not the exact spot): {lat.toFixed(3)}, {lng.toFixed(3)}
      </Small>
      <Button
        label="Open in Maps"
        kind="ghost"
        onPress={() => void Linking.openURL(externalMapsUrl(lat, lng, report.title))}
      />
    </View>
  );
}

export function PhotoThumbs({ uris }: { uris: string[] }) {
  if (!uris.length) return null;
  return (
    <View style={styles.thumbs}>
      {uris.map((uri) => (
        <Image key={uri} source={{ uri }} style={styles.thumb} />
      ))}
    </View>
  );
}

/** Camera/gallery picker. Returns [] when cancelled or permission denied (caller shows message). */
export async function pickPhotos(
  source: 'camera' | 'gallery',
  max = 5,
): Promise<{ photos: PhotoFile[]; error?: string }> {
  if (source === 'camera') {
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    if (!perm.granted) return { photos: [], error: 'Camera permission was not granted.' };
    const result = await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], quality: 0.8 });
    if (result.canceled) return { photos: [] };
    return { photos: result.assets.map(toPhotoFile) };
  }
  const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!perm.granted) return { photos: [], error: 'Photo library permission was not granted.' };
  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    quality: 0.8,
    allowsMultipleSelection: max > 1,
    selectionLimit: max,
  });
  if (result.canceled) return { photos: [] };
  return { photos: result.assets.slice(0, max).map(toPhotoFile) };
}

function toPhotoFile(asset: ImagePicker.ImagePickerAsset): PhotoFile {
  const ext = asset.uri.split('.').pop()?.toLowerCase();
  const type = asset.mimeType ?? (ext === 'png' ? 'image/png' : ext === 'webp' ? 'image/webp' : 'image/jpeg');
  return {
    uri: asset.uri,
    name: asset.fileName ?? `evidence-${Date.now()}.${type === 'image/png' ? 'png' : 'jpg'}`,
    type,
  };
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, flexWrap: 'wrap' },
  category: { fontSize: 12, fontWeight: '800', color: colors.green, textTransform: 'uppercase' },
  title: { fontSize: 17, fontWeight: '700', color: colors.navy },
  event: {
    borderLeftWidth: 3,
    borderLeftColor: colors.green,
    paddingLeft: spacing.md,
    gap: 2,
  },
  eventTitle: { fontSize: 14, fontWeight: '700', color: colors.navy, textTransform: 'capitalize' },
  thumbs: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  thumb: { width: 84, height: 84, borderRadius: radius.md, backgroundColor: colors.mint },
});
