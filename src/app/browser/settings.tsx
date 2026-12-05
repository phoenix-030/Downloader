import React from 'react';
import { Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AppHeader } from '@/components/common/AppHeader';
import { useAppTheme } from '@/theme/ThemeProvider';
import { useSettingsStore } from '@/store/useSettingsStore';
import { useBrowserStore } from '@/store/useBrowserStore';
import { useAppStore } from '@/store/useAppStore';
import { Radii, Spacing, Typography } from '@/theme/tokens';
import { SEARCH_ENGINES } from '@/constants/platforms';

export default function BrowserSettingsScreen() {
  const { colors } = useAppTheme();
  const settings = useSettingsStore((s) => s.settings);
  const updateSetting = useSettingsStore((s) => s.updateSetting);
  const clearHistory = useBrowserStore((s) => s.clearHistory);
  const showToast = useAppStore((s) => s.showToast);

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <AppHeader title="Browser Settings" />
      <ScrollView contentContainerStyle={styles.content}>
        <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <View style={styles.row}>
            <View style={styles.rowText}>
              <Text style={[styles.rowTitle, { color: colors.text }]}>Desktop Site Mode</Text>
              <Text style={[styles.rowSub, { color: colors.textSecondary }]}>
                Request desktop versions of websites by default
              </Text>
            </View>
            <Switch
              value={settings.desktopMode}
              onValueChange={(v) => updateSetting('desktopMode', v)}
              trackColor={{ true: colors.primary, false: colors.border }}
              thumbColor="#FFFFFF"
            />
          </View>

          <View style={[styles.divider, { backgroundColor: colors.border }]} />

          <View style={styles.row}>
            <View style={styles.rowText}>
              <Text style={[styles.rowTitle, { color: colors.text }]}>Save Browser History</Text>
              <Text style={[styles.rowSub, { color: colors.textSecondary }]}>
                Keep a local log of visited pages
              </Text>
            </View>
            <Switch
              value={settings.saveHistory}
              onValueChange={(v) => updateSetting('saveHistory', v)}
              trackColor={{ true: colors.primary, false: colors.border }}
              thumbColor="#FFFFFF"
            />
          </View>
        </View>

        <Text style={[styles.sectionLabel, { color: colors.textSecondary }]}>
          Default Search Engine
        </Text>
        <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
          {(Object.keys(SEARCH_ENGINES) as (keyof typeof SEARCH_ENGINES)[]).map((key, idx) => {
            const active = settings.defaultSearchEngine === key;
            return (
              <React.Fragment key={key}>
                {idx > 0 && <View style={[styles.divider, { backgroundColor: colors.border }]} />}
                <Pressable
                  onPress={() => updateSetting('defaultSearchEngine', key)}
                  style={styles.row}
                >
                  <Text style={[styles.rowTitle, { color: colors.text }]}>
                    {SEARCH_ENGINES[key].name}
                  </Text>
                  <View
                    style={[
                      styles.radio,
                      { borderColor: active ? colors.primary : colors.textMuted },
                    ]}
                  >
                    {active && <View style={[styles.radioDot, { backgroundColor: colors.primary }]} />}
                  </View>
                </Pressable>
              </React.Fragment>
            );
          })}
        </View>

        <Pressable
          onPress={async () => {
            await clearHistory();
            showToast('Browser history cleared', 'success');
          }}
          style={[styles.dangerBtn, { backgroundColor: colors.card, borderColor: colors.error }]}
        >
          <Text style={[styles.dangerText, { color: colors.error }]}>Clear Browsing History</Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: Spacing.lg, gap: Spacing.lg },
  sectionLabel: { ...Typography.captionMedium, marginLeft: 4 },
  card: {
    borderRadius: Radii.lg,
    borderWidth: 1,
    paddingHorizontal: Spacing.lg,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: Spacing.md + 2,
    gap: Spacing.md,
  },
  rowText: { flex: 1, gap: 2 },
  rowTitle: { ...Typography.bodySemibold },
  rowSub: { ...Typography.caption },
  divider: { height: 1 },
  radio: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  dangerBtn: {
    paddingVertical: Spacing.md + 2,
    borderRadius: Radii.lg,
    borderWidth: 1,
    alignItems: 'center',
  },
  dangerText: { ...Typography.bodySemibold },
});
