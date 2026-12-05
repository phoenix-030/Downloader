import React from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Bookmark as BookmarkIcon, Trash2 } from 'lucide-react-native';
import { AppHeader } from '@/components/common/AppHeader';
import { EmptyState } from '@/components/common/EmptyState';
import { useAppTheme } from '@/theme/ThemeProvider';
import { useBrowserStore } from '@/store/useBrowserStore';
import { Radii, Spacing, Typography } from '@/theme/tokens';
import { extractDomain } from '@/utils/urlValidator';

export default function BookmarksScreen() {
  const router = useRouter();
  const { colors } = useAppTheme();
  const bookmarks = useBrowserStore((s) => s.bookmarks);
  const removeBookmark = useBrowserStore((s) => s.removeBookmark);
  const openNewTab = useBrowserStore((s) => s.openNewTab);

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <AppHeader title="Bookmarks" />
      {bookmarks.length === 0 ? (
        <EmptyState
          icon={<BookmarkIcon size={28} color={colors.primary} />}
          title="No Bookmarks Yet"
          subtitle="Tap the bookmark icon in the Built-in Browser to save your favorite sites."
          actionLabel="Open Browser"
          onAction={() => router.replace('/(tabs)/browser')}
        />
      ) : (
        <FlatList
          data={bookmarks}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.list}
          renderItem={({ item }) => (
            <Pressable
              onPress={() => {
                openNewTab(item.url, item.title);
                router.replace('/(tabs)/browser');
              }}
              style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}
            >
              <View style={[styles.iconBox, { backgroundColor: colors.secondaryBackground }]}>
                <BookmarkIcon size={18} color={colors.accentOrange} />
              </View>
              <View style={styles.info}>
                <Text style={[styles.title, { color: colors.text }]} numberOfLines={1}>
                  {item.title}
                </Text>
                <Text style={[styles.url, { color: colors.textSecondary }]} numberOfLines={1}>
                  {extractDomain(item.url)}
                </Text>
              </View>
              <Pressable onPress={() => removeBookmark(item.id)} hitSlop={10}>
                <Trash2 size={18} color={colors.textSecondary} />
              </Pressable>
            </Pressable>
          )}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  list: { padding: Spacing.lg, gap: Spacing.md },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    padding: Spacing.md,
    borderRadius: Radii.lg,
    borderWidth: 1,
  },
  iconBox: {
    width: 40,
    height: 40,
    borderRadius: Radii.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  info: { flex: 1, gap: 2 },
  title: { ...Typography.bodySemibold },
  url: { ...Typography.caption },
});
