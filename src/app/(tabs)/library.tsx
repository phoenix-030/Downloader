import React, { useMemo } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Href, useRouter } from 'expo-router';
import {
  ChevronRight,
  Clock,
  Folder,
  Heart,
  Image as ImageIcon,
  Music,
  Search,
  Video,
} from 'lucide-react-native';
import { useAppTheme } from '@/theme/ThemeProvider';
import { useMediaStore } from '@/store/useMediaStore';
import { Radii, Spacing, Typography } from '@/theme/tokens';

export default function LibraryScreen() {
  const router = useRouter();
  const { colors } = useAppTheme();
  const items = useMediaStore((s) => s.items);

  const counts = useMemo(() => {
    const video = items.filter((i) => i.fileType === 'video').length;
    const audio = items.filter((i) => i.fileType === 'audio').length;
    const image = items.filter((i) => i.fileType === 'image').length;
    const other = items.filter((i) => i.fileType === 'other').length;
    const favorites = items.filter((i) => i.isFavorite).length;
    const recent = Math.min(items.length, 20);
    return { video, audio, image, other, all: items.length, recent, favorites };
  }, [items]);

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]} edges={['top']}>
      <View style={styles.header}>
        <Text style={[styles.title, { color: colors.text }]}>Library</Text>
        <Pressable
          onPress={() => router.push('/media/category/search' as Href)}
          hitSlop={10}
          style={styles.searchBtn}
        >
          <Search size={22} color={colors.text} />
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* 2x2 Category Grid */}
        <View style={styles.grid}>
          <CategoryCard
            title="Videos"
            count={counts.video}
            iconBg="#873BFF"
            icon={<Video size={22} color="#FFFFFF" />}
            onPress={() => router.push('/media/category/video' as Href)}
          />
          <CategoryCard
            title="Music"
            count={counts.audio}
            iconBg="#D9268E"
            icon={<Music size={22} color="#FFFFFF" />}
            onPress={() => router.push('/media/category/audio' as Href)}
          />
          <CategoryCard
            title="Images"
            count={counts.image}
            iconBg="#873BFF"
            icon={<ImageIcon size={22} color="#FFFFFF" />}
            onPress={() => router.push('/media/category/image' as Href)}
          />
          <CategoryCard
            title="Other"
            count={counts.other}
            iconBg="#FF8B35"
            icon={<Folder size={22} color="#080812" />}
            onPress={() => router.push('/media/category/other' as Href)}
          />
        </View>

        {/* Smart Lists */}
        <View style={styles.listGroup}>
          <SmartListRow
            title="All Files"
            count={counts.all}
            icon={<Folder size={20} color={colors.textSecondary} />}
            onPress={() => router.push('/media/category/all' as Href)}
          />
          <SmartListRow
            title="Recent"
            count={counts.recent}
            icon={<Clock size={20} color={colors.textSecondary} />}
            onPress={() => router.push('/media/category/recent' as Href)}
          />
          <SmartListRow
            title="Favorites"
            count={counts.favorites}
            icon={<Heart size={20} color={colors.textSecondary} />}
            onPress={() => router.push('/media/category/favorites' as Href)}
          />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function CategoryCard({
  title,
  count,
  iconBg,
  icon,
  onPress,
}: {
  title: string;
  count: number;
  iconBg: string;
  icon: React.ReactNode;
  onPress: () => void;
}) {
  const { colors } = useAppTheme();
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.gridCard,
        { backgroundColor: colors.card, borderColor: colors.border },
        pressed && { opacity: 0.8 },
      ]}
    >
      <View style={[styles.catIconBox, { backgroundColor: iconBg }]}>{icon}</View>
      <Text style={[styles.catTitle, { color: colors.text }]}>{title}</Text>
      <Text style={[styles.catCount, { color: colors.textSecondary }]}>
        {count} {count === 1 ? 'item' : 'items'}
      </Text>
    </Pressable>
  );
}

function SmartListRow({
  title,
  count,
  icon,
  onPress,
}: {
  title: string;
  count: number;
  icon: React.ReactNode;
  onPress: () => void;
}) {
  const { colors } = useAppTheme();
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.listRow,
        { backgroundColor: colors.card, borderColor: colors.border },
        pressed && { opacity: 0.8 },
      ]}
    >
      <View style={styles.listRowLeft}>
        {icon}
        <View>
          <Text style={[styles.rowTitle, { color: colors.text }]}>{title}</Text>
          <Text style={[styles.rowCount, { color: colors.textSecondary }]}>
            {count} {count === 1 ? 'item' : 'items'}
          </Text>
        </View>
      </View>
      <ChevronRight size={18} color={colors.textSecondary} />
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
  searchBtn: { padding: 4 },
  scrollContent: {
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.xxxl,
    gap: Spacing.xl,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: Spacing.md,
  },
  gridCard: {
    width: '48.2%',
    padding: Spacing.lg,
    borderRadius: Radii.xl,
    borderWidth: 1,
    gap: Spacing.sm,
  },
  catIconBox: {
    width: 44,
    height: 44,
    borderRadius: Radii.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.xs,
  },
  catTitle: { ...Typography.h3 },
  catCount: { ...Typography.caption },
  listGroup: {
    gap: Spacing.md,
  },
  listRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md + 2,
    borderRadius: Radii.xl,
    borderWidth: 1,
  },
  listRowLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  rowTitle: { ...Typography.bodySemibold },
  rowCount: { ...Typography.caption },
});
