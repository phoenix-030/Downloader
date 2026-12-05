import React, { useMemo, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { openMediaItem } from '@/utils/navigation';
import { Image } from 'expo-image';
import {
  ArrowUpDown,
  File as FileIcon,
  Film,
  FolderOpen,
  Grid,
  List,
  MoreVertical,
  Music,
  Search,
} from 'lucide-react-native';
import { AppHeader } from '@/components/common/AppHeader';
import { EmptyState } from '@/components/common/EmptyState';
import { FileActionSheet } from '@/components/media/FileActionSheet';
import { useAppTheme } from '@/theme/ThemeProvider';
import { MediaSortBy, useMediaStore } from '@/store/useMediaStore';
import { Radii, Spacing, Typography } from '@/theme/tokens';
import { formatBytes } from '@/utils/formatters';
import { MediaItem } from '@/types';

const TITLE_MAP: Record<string, string> = {
  video: 'Videos',
  audio: 'Music',
  image: 'Images',
  other: 'Other Files',
  all: 'All Files',
  recent: 'Recent',
  favorites: 'Favorites',
  search: 'Search Library',
};

export default function MediaCategoryScreen() {
  const { type } = useLocalSearchParams<{ type: string }>();
  const router = useRouter();
  const { colors } = useAppTheme();

  const items = useMediaStore((s) => s.items);
  const viewMode = useMediaStore((s) => s.viewMode);
  const sortBy = useMediaStore((s) => s.sortBy);
  const setViewMode = useMediaStore((s) => s.setViewMode);
  const setSortBy = useMediaStore((s) => s.setSortBy);

  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<MediaItem | null>(null);

  const filtered = useMemo(() => {
    let list = [...items];
    if (type === 'video' || type === 'audio' || type === 'image' || type === 'other') {
      list = list.filter((i) => i.fileType === type);
    } else if (type === 'favorites') {
      list = list.filter((i) => i.isFavorite);
    } else if (type === 'recent') {
      list = list.slice(0, 20);
    }

    if (query.trim()) {
      const q = query.trim().toLowerCase();
      list = list.filter(
        (i) =>
          i.fileName.toLowerCase().includes(q) ||
          i.format.toLowerCase().includes(q)
      );
    }

    list.sort((a, b) => {
      if (sortBy === 'name') return a.fileName.localeCompare(b.fileName);
      if (sortBy === 'size') return b.fileSize - a.fileSize;
      return b.createdAt - a.createdAt;
    });

    return list;
  }, [items, type, query, sortBy]);

  const cycleSort = () => {
    const order: MediaSortBy[] = ['date', 'name', 'size'];
    const next = order[(order.indexOf(sortBy) + 1) % order.length];
    setSortBy(next);
  };

  const openMedia = (item: MediaItem) => {
    openMediaItem(router, item);
  };

  const renderThumb = (item: MediaItem, size: number) => {
    if (item.thumbnailUri || item.fileType === 'image') {
      return (
        <Image
          source={{ uri: item.thumbnailUri || item.filePath }}
          style={{ width: size, height: size, borderRadius: Radii.md }}
          contentFit="cover"
        />
      );
    }
    return (
      <View
        style={[
          styles.thumbPlaceholder,
          { width: size, height: size, backgroundColor: colors.secondaryBackground },
        ]}
      >
        {item.fileType === 'audio' ? (
          <Music size={22} color={colors.secondaryPurple} />
        ) : item.fileType === 'video' ? (
          <Film size={22} color={colors.primary} />
        ) : (
          <FileIcon size={22} color={colors.accentOrange} />
        )}
      </View>
    );
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <AppHeader
        title={TITLE_MAP[type || 'all'] || 'Files'}
        rightElement={
          <View style={styles.headerActions}>
            <Pressable onPress={cycleSort} hitSlop={8} style={styles.sortPill}>
              <ArrowUpDown size={14} color={colors.textSecondary} />
              <Text style={[styles.sortText, { color: colors.textSecondary }]}>
                {sortBy.toUpperCase()}
              </Text>
            </Pressable>
            <Pressable
              onPress={() => setViewMode(viewMode === 'list' ? 'grid' : 'list')}
              hitSlop={8}
            >
              {viewMode === 'list' ? (
                <Grid size={20} color={colors.text} />
              ) : (
                <List size={20} color={colors.text} />
              )}
            </Pressable>
          </View>
        }
      />

      <View
        style={[
          styles.searchWrap,
          { backgroundColor: colors.card, borderColor: colors.border },
        ]}
      >
        <Search size={16} color={colors.textSecondary} />
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="Search files..."
          placeholderTextColor={colors.textMuted}
          autoFocus={type === 'search'}
          style={[styles.searchInput, { color: colors.text }]}
        />
      </View>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<FolderOpen size={28} color={colors.primary} />}
          title="No Files Found"
          subtitle="Downloaded files matching this category will appear here."
        />
      ) : (
        <FlatList
          key={viewMode}
          numColumns={viewMode === 'grid' ? 2 : 1}
          data={filtered}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.list}
          columnWrapperStyle={viewMode === 'grid' ? { gap: Spacing.md } : undefined}
          renderItem={({ item }) =>
            viewMode === 'grid' ? (
              <Pressable
                onPress={() => openMedia(item)}
                onLongPress={() => setSelected(item)}
                style={[styles.gridCard, { backgroundColor: colors.card, borderColor: colors.border }]}
              >
                {renderThumb(item, 120)}
                <Text style={[styles.itemTitle, { color: colors.text }]} numberOfLines={1}>
                  {item.fileName}
                </Text>
                <Text style={[styles.itemMeta, { color: colors.textSecondary }]}>
                  {formatBytes(item.fileSize)} • {item.format}
                </Text>
              </Pressable>
            ) : (
              <Pressable
                onPress={() => openMedia(item)}
                style={[styles.listCard, { backgroundColor: colors.card, borderColor: colors.border }]}
              >
                {renderThumb(item, 52)}
                <View style={styles.itemInfo}>
                  <Text style={[styles.itemTitle, { color: colors.text }]} numberOfLines={1}>
                    {item.fileName}
                  </Text>
                  <Text style={[styles.itemMeta, { color: colors.textSecondary }]}>
                    {formatBytes(item.fileSize)} • {item.format}
                  </Text>
                </View>
                <Pressable onPress={() => setSelected(item)} hitSlop={10}>
                  <MoreVertical size={18} color={colors.textSecondary} />
                </Pressable>
              </Pressable>
            )
          }
        />
      )}

      <FileActionSheet item={selected} onClose={() => setSelected(null)} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  sortPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  sortText: { fontSize: 11, fontWeight: '700' },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    marginHorizontal: Spacing.lg,
    marginBottom: Spacing.md,
    paddingHorizontal: Spacing.md,
    height: 44,
    borderRadius: Radii.pill,
    borderWidth: 1,
  },
  searchInput: { flex: 1, ...Typography.body },
  list: {
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.xxxl,
    gap: Spacing.md,
  },
  listCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    padding: Spacing.md,
    borderRadius: Radii.lg,
    borderWidth: 1,
  },
  gridCard: {
    flex: 1,
    alignItems: 'center',
    padding: Spacing.md,
    borderRadius: Radii.lg,
    borderWidth: 1,
    gap: Spacing.sm,
  },
  thumbPlaceholder: {
    borderRadius: Radii.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  itemInfo: { flex: 1, gap: 4 },
  itemTitle: { ...Typography.bodySemibold },
  itemMeta: { ...Typography.caption },
});
