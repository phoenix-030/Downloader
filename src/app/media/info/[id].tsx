import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import * as Sharing from 'expo-sharing';
import { AppHeader } from '@/components/common/AppHeader';
import { GradientButton } from '@/components/common/GradientButton';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { useAppTheme } from '@/theme/ThemeProvider';
import { useMediaStore } from '@/store/useMediaStore';
import { useAppStore } from '@/store/useAppStore';
import { FileStorageService } from '@/services/FileStorageService';
import { MediaConversionService } from '@/services/MediaConversionService';
import { Radii, Spacing, Typography } from '@/theme/tokens';
import { formatBytes, formatDuration } from '@/utils/formatters';

export default function FileInfoScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { colors } = useAppTheme();
  const item = useMediaStore((s) => s.items.find((i) => i.id === id));
  const deleteMedia = useMediaStore((s) => s.deleteMedia);
  const showToast = useAppStore((s) => s.showToast);

  const [confirmDelete, setConfirmDelete] = useState(false);

  if (!item) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
        <AppHeader title="File Information" />
        <View style={styles.empty}>
          <Text style={{ color: colors.textSecondary }}>File not found.</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <AppHeader title="File Information" />
      <ScrollView contentContainerStyle={styles.content}>
        <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <InfoRow label="File Name" value={item.fileName} />
          <InfoRow label="Type" value={`${item.fileType.toUpperCase()} (${item.format})`} />
          <InfoRow label="Size" value={formatBytes(item.fileSize)} />
          {item.durationSeconds ? (
            <InfoRow label="Duration" value={formatDuration(item.durationSeconds)} />
          ) : null}
          <InfoRow label="Folder" value={item.folderName} />
          <InfoRow label="Created" value={new Date(item.createdAt).toLocaleString()} />
          <InfoRow label="Local Path" value={item.filePath} />
        </View>

        <View style={styles.actions}>
          <GradientButton
            title="Share File"
            onPress={async () => {
              if (await Sharing.isAvailableAsync()) {
                await Sharing.shareAsync(item.filePath);
              }
            }}
          />
          {item.fileType === 'video' && (
            <GradientButton
              title="Extract Audio (MP3)"
              variant="secondary"
              onPress={async () => {
                const res = await MediaConversionService.extractAudioFromVideo(item, 'mp3');
                showToast(res.message, res.success ? 'success' : 'info');
              }}
            />
          )}
          <GradientButton
            title="Delete File"
            variant="danger"
            onPress={() => setConfirmDelete(true)}
          />
        </View>
      </ScrollView>

      <ConfirmDialog
        visible={confirmDelete}
        title="Delete File"
        message={`Permanently delete "${item.fileName}"?`}
        confirmLabel="Delete"
        destructive
        onCancel={() => setConfirmDelete(false)}
        onConfirm={async () => {
          setConfirmDelete(false);
          FileStorageService.deleteFile(item.filePath);
          await deleteMedia(item.id);
          router.back();
        }}
      />
    </SafeAreaView>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  const { colors } = useAppTheme();
  return (
    <View style={styles.row}>
      <Text style={[styles.label, { color: colors.textSecondary }]}>{label}</Text>
      <Text style={[styles.value, { color: colors.text }]}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  content: { padding: Spacing.lg, gap: Spacing.lg },
  card: {
    borderRadius: Radii.lg,
    borderWidth: 1,
    padding: Spacing.lg,
    gap: Spacing.md,
  },
  row: { gap: 4 },
  label: { ...Typography.small },
  value: { ...Typography.body },
  actions: { gap: Spacing.md },
});
