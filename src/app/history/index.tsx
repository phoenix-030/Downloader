import React, { useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Clock, Trash2 } from 'lucide-react-native';
import { AppHeader } from '@/components/common/AppHeader';
import { EmptyState } from '@/components/common/EmptyState';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { useAppTheme } from '@/theme/ThemeProvider';
import { useBrowserStore } from '@/store/useBrowserStore';
import { Radii, Spacing, Typography } from '@/theme/tokens';
import { formatRelativeTime } from '@/utils/formatters';

export default function HistoryScreen() {
  const router = useRouter();
  const { colors } = useAppTheme();
  const history = useBrowserStore((s) => s.history);
  const removeHistoryItem = useBrowserStore((s) => s.removeHistoryItem);
  const clearHistory = useBrowserStore((s) => s.clearHistory);
  const openNewTab = useBrowserStore((s) => s.openNewTab);

  const [confirmVisible, setConfirmVisible] = useState(false);

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <AppHeader
        title="Browser History"
        rightElement={
          history.length > 0 ? (
            <Pressable onPress={() => setConfirmVisible(true)} hitSlop={10}>
              <Text style={[styles.clearText, { color: colors.error }]}>Clear All</Text>
            </Pressable>
          ) : undefined
        }
      />

      {history.length === 0 ? (
        <EmptyState
          icon={<Clock size={28} color={colors.primary} />}
          title="No History"
          subtitle="Websites you visit in the Built-in Browser will appear here."
        />
      ) : (
        <FlatList
          data={history}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.list}
          renderItem={({ item }) => (
            <Pressable
              onPress={() => {
                openNewTab(item.pageUrl, item.pageTitle);
                router.replace('/(tabs)/browser');
              }}
              style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}
            >
              <View style={styles.info}>
                <Text style={[styles.title, { color: colors.text }]} numberOfLines={1}>
                  {item.pageTitle}
                </Text>
                <Text style={[styles.url, { color: colors.textSecondary }]} numberOfLines={1}>
                  {item.pageUrl} • {formatRelativeTime(item.visitedAt)}
                </Text>
              </View>
              <Pressable onPress={() => removeHistoryItem(item.id)} hitSlop={10}>
                <Trash2 size={18} color={colors.textSecondary} />
              </Pressable>
            </Pressable>
          )}
        />
      )}

      <ConfirmDialog
        visible={confirmVisible}
        title="Clear Browser History"
        message="This will permanently delete your saved browsing history."
        confirmLabel="Clear"
        destructive
        onCancel={() => setConfirmVisible(false)}
        onConfirm={async () => {
          setConfirmVisible(false);
          await clearHistory();
        }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  clearText: { ...Typography.bodySemibold },
  list: { padding: Spacing.lg, gap: Spacing.md },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    padding: Spacing.md,
    borderRadius: Radii.lg,
    borderWidth: 1,
  },
  info: { flex: 1, gap: 4 },
  title: { ...Typography.bodySemibold },
  url: { ...Typography.caption },
});
