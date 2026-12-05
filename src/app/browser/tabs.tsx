import React from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Globe, Plus, X } from 'lucide-react-native';
import { AppHeader } from '@/components/common/AppHeader';
import { useAppTheme } from '@/theme/ThemeProvider';
import { useBrowserStore } from '@/store/useBrowserStore';
import { Radii, Spacing, Typography } from '@/theme/tokens';
import { extractDomain } from '@/utils/urlValidator';

export default function TabManagerScreen() {
  const router = useRouter();
  const { colors } = useAppTheme();
  const tabs = useBrowserStore((s) => s.tabs);
  const activeTabId = useBrowserStore((s) => s.activeTabId);
  const setActiveTab = useBrowserStore((s) => s.setActiveTab);
  const closeTab = useBrowserStore((s) => s.closeTab);
  const openNewTab = useBrowserStore((s) => s.openNewTab);

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <AppHeader
        title={`Tabs (${tabs.length})`}
        rightElement={
          <Pressable
            onPress={() => {
              openNewTab();
              router.back();
            }}
            style={[styles.newTabBtn, { backgroundColor: colors.primary }]}
          >
            <Plus size={18} color="#FFFFFF" />
            <Text style={styles.newTabText}>New Tab</Text>
          </Pressable>
        }
      />

      <FlatList
        data={tabs}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        renderItem={({ item }) => {
          const isActive = item.id === activeTabId;
          return (
            <Pressable
              onPress={() => {
                setActiveTab(item.id);
                router.back();
              }}
              style={[
                styles.tabCard,
                {
                  backgroundColor: colors.card,
                  borderColor: isActive ? colors.primary : colors.border,
                },
              ]}
            >
              <View style={[styles.iconWrap, { backgroundColor: colors.secondaryBackground }]}>
                <Globe size={20} color={isActive ? colors.primary : colors.textSecondary} />
              </View>
              <View style={styles.tabInfo}>
                <Text style={[styles.tabTitle, { color: colors.text }]} numberOfLines={1}>
                  {item.title || 'New Tab'}
                </Text>
                <Text style={[styles.tabUrl, { color: colors.textSecondary }]} numberOfLines={1}>
                  {extractDomain(item.url)}
                </Text>
              </View>
              <Pressable onPress={() => closeTab(item.id)} hitSlop={10}>
                <X size={18} color={colors.textSecondary} />
              </Pressable>
            </Pressable>
          );
        }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  newTabBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs + 2,
    borderRadius: Radii.pill,
  },
  newTabText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '600',
  },
  list: {
    padding: Spacing.lg,
    gap: Spacing.md,
  },
  tabCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    padding: Spacing.md,
    borderRadius: Radii.lg,
    borderWidth: 1.5,
  },
  iconWrap: {
    width: 42,
    height: 42,
    borderRadius: Radii.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabInfo: {
    flex: 1,
    gap: 2,
  },
  tabTitle: {
    ...Typography.bodySemibold,
  },
  tabUrl: {
    ...Typography.caption,
  },
});
