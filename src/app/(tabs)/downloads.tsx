import React, { useMemo, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Href, useRouter } from 'expo-router';
import { openMediaItem } from '@/utils/navigation';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  Film,
  Image as ImageIcon,
  MoreVertical,
  Music,
  Pause,
  Play,
  RotateCw,
  Trash2,
  X,
} from 'lucide-react-native';
import { useAppTheme } from '@/theme/ThemeProvider';
import { useDownloadStore } from '@/store/useDownloadStore';
import { useMediaStore } from '@/store/useMediaStore';
import { Gradients, Radii, Spacing, Typography } from '@/theme/tokens';
import { formatBytes, formatSpeed } from '@/utils/formatters';
import { ProgressBar } from '@/components/common/ProgressBar';
import { EmptyState } from '@/components/common/EmptyState';
import { DownloadQueueService } from '@/services/DownloadQueueService';
import { FileActionSheet } from '@/components/media/FileActionSheet';
import { DownloadTask, MediaItem } from '@/types';

type TabKey = 'downloading' | 'completed' | 'failed';

export default function DownloadsScreen() {
  const router = useRouter();
  const { colors } = useAppTheme();
  const tasks = useDownloadStore((s) => s.tasks);
  const removeTask = useDownloadStore((s) => s.removeTask);
  const mediaItems = useMediaStore((s) => s.items);

  const [activeTab, setActiveTab] = useState<TabKey>('downloading');
  const [selectedMedia, setSelectedMedia] = useState<MediaItem | null>(null);

  const downloadingTasks = useMemo(
    () =>
      tasks.filter(
        (t) => t.status === 'downloading' || t.status === 'queued' || t.status === 'paused'
      ),
    [tasks]
  );
  const completedTasks = useMemo(
    () => tasks.filter((t) => t.status === 'completed'),
    [tasks]
  );
  const failedTasks = useMemo(
    () => tasks.filter((t) => t.status === 'failed' || t.status === 'cancelled'),
    [tasks]
  );

  const currentList =
    activeTab === 'downloading'
      ? downloadingTasks
      : activeTab === 'completed'
      ? completedTasks
      : failedTasks;

  const openCompletedItem = (task: DownloadTask) => {
    const match = mediaItems.find((m) => m.filePath === task.filePath);
    if (match) {
      openMediaItem(router, match);
    } else {
      router.push({ pathname: '/download/[id]', params: { id: task.id } } as Href);
    }
  };

  const renderThumb = (task: DownloadTask) => {
    if (task.thumbnailUri) {
      return <Image source={{ uri: task.thumbnailUri }} style={styles.thumbImg} contentFit="cover" />;
    }
    if (task.fileType === 'audio') {
      return (
        <LinearGradient colors={[...Gradients.audioArtwork]} style={styles.thumbBox}>
          <Music size={22} color="#FFFFFF" />
        </LinearGradient>
      );
    }
    return (
      <View style={[styles.thumbBox, { backgroundColor: colors.secondaryBackground }]}>
        {task.fileType === 'image' ? (
          <ImageIcon size={22} color={colors.primary} />
        ) : (
          <Film size={22} color={colors.primary} />
        )}
      </View>
    );
  };

  const renderItem = ({ item }: { item: DownloadTask }) => {
    const progress =
      item.fileSize > 0 ? Math.min(1, item.downloadedSize / item.fileSize) : 0;

    if (activeTab === 'downloading') {
      const isPaused = item.status === 'paused';
      return (
        <Pressable
          onPress={() => router.push({ pathname: '/download/[id]', params: { id: item.id } } as Href)}
          style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}
        >
          {renderThumb(item)}
          <View style={styles.info}>
            <Text style={[styles.fileName, { color: colors.text }]} numberOfLines={1}>
              {item.fileName}
            </Text>
            <ProgressBar progress={progress} />
            <Text style={[styles.metaText, { color: colors.textSecondary }]} numberOfLines={1}>
              {formatBytes(item.downloadedSize)}
              {item.fileSize > 0 ? ` / ${formatBytes(item.fileSize)}` : ''}
              {' • '}
              {isPaused
                ? 'Paused'
                : item.status === 'queued'
                ? 'Queued'
                : formatSpeed(item.speedBytesPerSec)}
            </Text>
          </View>
          <View style={styles.rowActions}>
            <Pressable
              onPress={() =>
                isPaused
                  ? DownloadQueueService.resume(item.id)
                  : DownloadQueueService.pause(item.id)
              }
              style={[styles.circleBtn, { backgroundColor: colors.secondaryBackground }]}
            >
              {isPaused ? (
                <Play size={16} color={colors.text} />
              ) : (
                <Pause size={16} color={colors.text} />
              )}
            </Pressable>
            <Pressable
              onPress={() => DownloadQueueService.cancel(item.id)}
              hitSlop={8}
              style={styles.cancelBtn}
            >
              <X size={16} color={colors.textSecondary} />
            </Pressable>
          </View>
        </Pressable>
      );
    }

    if (activeTab === 'completed') {
      return (
        <Pressable
          onPress={() => openCompletedItem(item)}
          style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}
        >
          {renderThumb(item)}
          <View style={styles.info}>
            <Text style={[styles.fileName, { color: colors.text }]} numberOfLines={1}>
              {item.fileName}
            </Text>
            <Text style={[styles.metaText, { color: colors.textSecondary }]}>
              {formatBytes(item.fileSize)} • {item.format}
            </Text>
          </View>
          <Pressable
            onPress={() => {
              const mediaMatch = mediaItems.find((m) => m.filePath === item.filePath);
              if (mediaMatch) {
                setSelectedMedia(mediaMatch);
              } else {
                router.push({ pathname: '/download/[id]', params: { id: item.id } } as Href);
              }
            }}
            hitSlop={10}
          >
            <MoreVertical size={18} color={colors.textSecondary} />
          </Pressable>
        </Pressable>
      );
    }

    return (
      <Pressable
        onPress={() => router.push({ pathname: '/download/[id]', params: { id: item.id } } as Href)}
        style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}
      >
        {renderThumb(item)}
        <View style={styles.info}>
          <Text style={[styles.fileName, { color: colors.text }]} numberOfLines={1}>
            {item.fileName}
          </Text>
          <Text style={[styles.metaText, { color: colors.error }]} numberOfLines={2}>
            {item.errorMessage || 'Download failed'}
          </Text>
        </View>
        <View style={styles.rowActions}>
          <Pressable
            onPress={() => DownloadQueueService.retry(item.id)}
            style={[styles.circleBtn, { backgroundColor: colors.primary }]}
          >
            <RotateCw size={15} color="#FFFFFF" />
          </Pressable>
          <Pressable onPress={() => removeTask(item.id)} hitSlop={8}>
            <Trash2 size={17} color={colors.textSecondary} />
          </Pressable>
        </View>
      </Pressable>
    );
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]} edges={['top']}>
      <View style={styles.header}>
        <Text style={[styles.title, { color: colors.text }]}>Downloads</Text>
        <Pressable onPress={() => DownloadQueueService.processQueue()} hitSlop={10}>
          <RotateCw size={20} color={colors.textSecondary} />
        </Pressable>
      </View>

      {/* Segmented Tabs */}
      <View style={[styles.segmentBar, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <SegmentTab
          label={`Downloading (${downloadingTasks.length})`}
          active={activeTab === 'downloading'}
          onPress={() => setActiveTab('downloading')}
        />
        <SegmentTab
          label={`Completed (${completedTasks.length})`}
          active={activeTab === 'completed'}
          onPress={() => setActiveTab('completed')}
        />
        <SegmentTab
          label={`Failed (${failedTasks.length})`}
          active={activeTab === 'failed'}
          onPress={() => setActiveTab('failed')}
        />
      </View>

      {currentList.length === 0 ? (
        <EmptyState
          icon={
            activeTab === 'downloading' ? (
              <Download size={28} color={colors.primary} />
            ) : activeTab === 'completed' ? (
              <CheckCircle2 size={28} color={colors.success} />
            ) : (
              <AlertTriangle size={28} color={colors.error} />
            )
          }
          title={
            activeTab === 'downloading'
              ? 'No Active Downloads'
              : activeTab === 'completed'
              ? 'No Completed Downloads'
              : 'No Failed Downloads'
          }
          subtitle={
            activeTab === 'downloading'
              ? 'Paste a direct media URL or browse websites to start downloading.'
              : activeTab === 'completed'
              ? 'Finished downloads will appear here and in your Library.'
              : 'Interrupted or unsupported downloads appear here for quick retry.'
          }
          actionLabel={activeTab === 'downloading' ? 'Browse Web' : undefined}
          onAction={activeTab === 'downloading' ? () => router.push('/(tabs)/browser') : undefined}
        />
      ) : (
        <FlatList
          data={currentList}
          keyExtractor={(item) => item.id}
          renderItem={renderItem}
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
        />
      )}

      <FileActionSheet item={selectedMedia} onClose={() => setSelectedMedia(null)} />
    </SafeAreaView>
  );
}

function SegmentTab({
  label,
  active,
  onPress,
}: {
  label: string;
  active: boolean;
  onPress: () => void;
}) {
  const { colors } = useAppTheme();
  return (
    <Pressable
      onPress={onPress}
      style={[
        styles.segmentTab,
        active && { backgroundColor: colors.primary },
      ]}
    >
      <Text
        style={[
          styles.segmentLabel,
          { color: active ? '#FFFFFF' : colors.textSecondary },
        ]}
        numberOfLines={1}
      >
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
  },
  title: { ...Typography.h1 },
  segmentBar: {
    flexDirection: 'row',
    marginHorizontal: Spacing.lg,
    marginBottom: Spacing.lg,
    padding: 4,
    borderRadius: Radii.pill,
    borderWidth: 1,
  },
  segmentTab: {
    flex: 1,
    paddingVertical: Spacing.sm + 1,
    borderRadius: Radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  segmentLabel: {
    fontSize: 12,
    fontWeight: '600',
  },
  list: {
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.xxxl,
    gap: Spacing.md,
  },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    padding: Spacing.md,
    borderRadius: Radii.lg,
    borderWidth: 1,
  },
  thumbImg: {
    width: 68,
    height: 48,
    borderRadius: Radii.md,
  },
  thumbBox: {
    width: 68,
    height: 48,
    borderRadius: Radii.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  info: {
    flex: 1,
    gap: 6,
  },
  fileName: {
    ...Typography.bodySemibold,
  },
  metaText: {
    ...Typography.caption,
  },
  rowActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  circleBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelBtn: {
    padding: 4,
  },
});
