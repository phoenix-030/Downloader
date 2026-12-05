import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { AppHeader } from '@/components/common/AppHeader';
import { ProgressBar } from '@/components/common/ProgressBar';
import { GradientButton } from '@/components/common/GradientButton';
import { useAppTheme } from '@/theme/ThemeProvider';
import { useDownloadStore } from '@/store/useDownloadStore';
import { DownloadQueueService } from '@/services/DownloadQueueService';
import { Radii, Spacing, Typography } from '@/theme/tokens';
import { formatBytes } from '@/utils/formatters';

export default function DownloadDetailsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { colors } = useAppTheme();
  const task = useDownloadStore((s) => s.tasks.find((t) => t.id === id));

  if (!task) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
        <AppHeader title="Download Details" />
        <View style={styles.empty}>
          <Text style={[styles.value, { color: colors.textSecondary }]}>Download task not found.</Text>
        </View>
      </SafeAreaView>
    );
  }

  const progress = task.fileSize > 0 ? task.downloadedSize / task.fileSize : 0;

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <AppHeader title="Download Details" />
      <ScrollView contentContainerStyle={styles.content}>
        <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={[styles.fileName, { color: colors.text }]}>{task.fileName}</Text>
          <ProgressBar progress={progress} height={6} />
          <Text style={[styles.sub, { color: colors.textSecondary }]}>
            Status: {task.status.toUpperCase()} • {formatBytes(task.downloadedSize)}
            {task.fileSize > 0 ? ` / ${formatBytes(task.fileSize)}` : ''}
          </Text>
          {task.errorMessage ? (
            <Text style={[styles.error, { color: colors.error }]}>{task.errorMessage}</Text>
          ) : null}
        </View>

        <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <DetailRow label="Source URL" value={task.sourceUrl} />
          <DetailRow label="Local Path" value={task.filePath} />
          <DetailRow label="Format" value={`${task.format} (${task.fileType})`} />
          <DetailRow label="Resume Support" value={task.supportsRange ? 'Supported (HTTP Range)' : 'Single-stream'} />
          <DetailRow label="Created" value={new Date(task.createdAt).toLocaleString()} />
          {task.completedAt ? (
            <DetailRow label="Completed" value={new Date(task.completedAt).toLocaleString()} />
          ) : null}
        </View>

        <View style={styles.actions}>
          {task.status === 'downloading' ? (
            <GradientButton title="Pause Download" onPress={() => DownloadQueueService.pause(task.id)} />
          ) : task.status === 'paused' ? (
            <GradientButton title="Resume Download" onPress={() => DownloadQueueService.resume(task.id)} />
          ) : task.status === 'failed' ? (
            <GradientButton title="Retry Download" onPress={() => DownloadQueueService.retry(task.id)} />
          ) : null}

          {task.status !== 'completed' && (
            <GradientButton
              title="Cancel & Remove"
              variant="danger"
              onPress={async () => {
                await DownloadQueueService.cancel(task.id);
                router.back();
              }}
            />
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function DetailRow({ label, value }: { label: string; value: string }) {
  const { colors } = useAppTheme();
  return (
    <View style={styles.detailRow}>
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
  fileName: { ...Typography.h3 },
  sub: { ...Typography.caption },
  error: { ...Typography.caption },
  detailRow: { gap: 4 },
  label: { ...Typography.small },
  value: { ...Typography.body },
  actions: { gap: Spacing.md },
});
