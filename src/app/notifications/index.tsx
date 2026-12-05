import React, { useEffect } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AlertCircle, Bell, CheckCircle2, Info } from 'lucide-react-native';
import { AppHeader } from '@/components/common/AppHeader';
import { EmptyState } from '@/components/common/EmptyState';
import { useAppTheme } from '@/theme/ThemeProvider';
import { useAppStore } from '@/store/useAppStore';
import { Radii, Spacing, Typography } from '@/theme/tokens';
import { formatRelativeTime } from '@/utils/formatters';

export default function NotificationCenterScreen() {
  const { colors } = useAppTheme();
  const notifications = useAppStore((s) => s.notifications);
  const markAllRead = useAppStore((s) => s.markAllNotificationsRead);
  const clearNotifications = useAppStore((s) => s.clearNotifications);

  useEffect(() => {
    markAllRead();
  }, [markAllRead]);

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <AppHeader
        title="Notifications"
        rightElement={
          notifications.length > 0 ? (
            <Pressable onPress={clearNotifications} hitSlop={10}>
              <Text style={{ color: colors.error, fontWeight: '600' }}>Clear</Text>
            </Pressable>
          ) : undefined
        }
      />

      {notifications.length === 0 ? (
        <EmptyState
          icon={<Bell size={28} color={colors.primary} />}
          title="No Notifications"
          subtitle="Download completions and alerts will appear here."
        />
      ) : (
        <FlatList
          data={notifications}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.list}
          renderItem={({ item }) => (
            <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
              {item.type === 'download_complete' ? (
                <CheckCircle2 size={20} color={colors.success} />
              ) : item.type === 'download_failed' ? (
                <AlertCircle size={20} color={colors.error} />
              ) : (
                <Info size={20} color={colors.primary} />
              )}
              <View style={styles.info}>
                <Text style={[styles.title, { color: colors.text }]}>{item.title}</Text>
                <Text style={[styles.msg, { color: colors.textSecondary }]}>{item.message}</Text>
                <Text style={[styles.time, { color: colors.textMuted }]}>
                  {formatRelativeTime(item.createdAt)}
                </Text>
              </View>
            </View>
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
    alignItems: 'flex-start',
    gap: Spacing.md,
    padding: Spacing.md,
    borderRadius: Radii.lg,
    borderWidth: 1,
  },
  info: { flex: 1, gap: 4 },
  title: { ...Typography.bodySemibold },
  msg: { ...Typography.caption, lineHeight: 19 },
  time: { ...Typography.small },
});
