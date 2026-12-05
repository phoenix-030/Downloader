import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Href, useRouter } from 'expo-router';
import {
  ChevronRight,
  Download,
  Folder,
  Globe,
  HardDrive,
  Info,
  LogOut,
  Moon,
  Shield,
  User,
  UserPlus,
} from 'lucide-react-native';
import * as SecureStore from 'expo-secure-store';
import { useAppTheme } from '@/theme/ThemeProvider';
import { useSettingsStore } from '@/store/useSettingsStore';
import { useMediaStore } from '@/store/useMediaStore';
import { useBrowserStore } from '@/store/useBrowserStore';
import { useAppStore } from '@/store/useAppStore';
import { FileStorageService } from '@/services/FileStorageService';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { APP_CONFIG } from '@/constants/config';
import { Radii, Spacing, Typography } from '@/theme/tokens';
import { formatBytes } from '@/utils/formatters';

export default function SettingsScreen() {
  const router = useRouter();
  const { colors } = useAppTheme();
  const settings = useSettingsStore((s) => s.settings);
  const updateSetting = useSettingsStore((s) => s.updateSetting);
  const items = useMediaStore((s) => s.items);
  const clearHistory = useBrowserStore((s) => s.clearHistory);
  const showToast = useAppStore((s) => s.showToast);
  const user = useAppStore((s) => s.user);
  const setUser = useAppStore((s) => s.setUser);

  const [confirmClearHistory, setConfirmClearHistory] = useState(false);

  const storageSummary = useMemo(() => {
    const used = items.reduce((sum, i) => sum + i.fileSize, 0);
    const free = FileStorageService.getAvailableDiskBytes();
    return { used, free };
  }, [items]);

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]} edges={['top']}>
      <View style={styles.header}>
        <Text style={[styles.title, { color: colors.text }]}>Settings</Text>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Appearance */}
        <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <View style={styles.rowLeft}>
            <View style={[styles.iconCircle, { backgroundColor: colors.secondaryBackground }]}>
              <Moon size={19} color={colors.textSecondary} />
            </View>
            <View style={styles.textCol}>
              <Text style={[styles.rowTitle, { color: colors.text }]}>Appearance</Text>
              <Text style={[styles.rowSub, { color: colors.textSecondary }]}>
                {settings.theme === 'dark' ? 'Dark' : 'Light'}
              </Text>
            </View>
          </View>
          <Switch
            value={settings.theme === 'dark'}
            onValueChange={(isDark) => updateSetting('theme', isDark ? 'dark' : 'light')}
            trackColor={{ true: colors.primary, false: colors.border }}
            thumbColor="#FFFFFF"
          />
        </View>

        {/* Download Settings */}
        <Pressable
          onPress={() => updateSetting('wifiOnlyDownloads', !settings.wifiOnlyDownloads)}
          style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}
        >
          <View style={styles.rowLeft}>
            <View style={[styles.iconCircle, { backgroundColor: colors.secondaryBackground }]}>
              <Download size={19} color={colors.textSecondary} />
            </View>
            <View style={styles.textCol}>
              <Text style={[styles.rowTitle, { color: colors.text }]}>Download Settings</Text>
              <Text style={[styles.rowSub, { color: colors.textSecondary }]}>
                {settings.wifiOnlyDownloads ? 'Wi-Fi only' : 'All networks'}
              </Text>
            </View>
          </View>
          <ChevronRight size={18} color={colors.textSecondary} />
        </Pressable>

        {/* Download Location */}
        <Pressable
          onPress={() => router.push('/storage' as Href)}
          style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}
        >
          <View style={styles.rowLeft}>
            <View style={[styles.iconCircle, { backgroundColor: colors.secondaryBackground }]}>
              <Folder size={19} color={colors.textSecondary} />
            </View>
            <View style={styles.textCol}>
              <Text style={[styles.rowTitle, { color: colors.text }]}>Download Location</Text>
              <Text style={[styles.rowSub, { color: colors.textSecondary }]} numberOfLines={1}>
                {settings.downloadLocationLabel}
              </Text>
            </View>
          </View>
          <ChevronRight size={18} color={colors.textSecondary} />
        </Pressable>

        {/* Browser Settings */}
        <Pressable
          onPress={() => router.push('/browser/settings')}
          style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}
        >
          <View style={styles.rowLeft}>
            <View style={[styles.iconCircle, { backgroundColor: colors.secondaryBackground }]}>
              <Globe size={19} color={colors.textSecondary} />
            </View>
            <View style={styles.textCol}>
              <Text style={[styles.rowTitle, { color: colors.text }]}>Browser Settings</Text>
              <Text style={[styles.rowSub, { color: colors.textSecondary }]}>
                History, Search engine, Desktop site
              </Text>
            </View>
          </View>
          <ChevronRight size={18} color={colors.textSecondary} />
        </Pressable>

        {/* Privacy */}
        <Pressable
          onPress={() => setConfirmClearHistory(true)}
          style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}
        >
          <View style={styles.rowLeft}>
            <View style={[styles.iconCircle, { backgroundColor: colors.secondaryBackground }]}>
              <Shield size={19} color={colors.textSecondary} />
            </View>
            <View style={styles.textCol}>
              <Text style={[styles.rowTitle, { color: colors.text }]}>Privacy</Text>
              <Text style={[styles.rowSub, { color: colors.textSecondary }]}>
                Clear saved browsing history
              </Text>
            </View>
          </View>
          <ChevronRight size={18} color={colors.textSecondary} />
        </Pressable>

        {/* Storage */}
        <Pressable
          onPress={() => router.push('/storage' as Href)}
          style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}
        >
          <View style={styles.rowLeft}>
            <View style={[styles.iconCircle, { backgroundColor: colors.secondaryBackground }]}>
              <HardDrive size={19} color={colors.textSecondary} />
            </View>
            <View style={styles.textCol}>
              <Text style={[styles.rowTitle, { color: colors.text }]}>Storage</Text>
              <Text style={[styles.rowSub, { color: colors.textSecondary }]}>
                {formatBytes(storageSummary.used)} downloaded
                {storageSummary.free > 0 ? ` • ${formatBytes(storageSummary.free)} free` : ''}
              </Text>
            </View>
          </View>
          <ChevronRight size={18} color={colors.textSecondary} />
        </Pressable>

        {/* Account / Sign Up & Sign In */}
        {user ? (
          <Pressable
            onPress={async () => {
              if (await SecureStore.isAvailableAsync()) await SecureStore.deleteItemAsync('auth_token');
              setUser(null);
              showToast('Signed out', 'info');
            }}
            style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}
          >
            <View style={styles.rowLeft}>
              <View style={[styles.iconCircle, { backgroundColor: colors.secondaryBackground }]}>
                <User size={19} color={colors.primary} />
              </View>
              <View style={styles.textCol}>
                <Text style={[styles.rowTitle, { color: colors.text }]}>{user.email}</Text>
                <Text style={[styles.rowSub, { color: colors.textSecondary }]}>
                  Signed in • Tap to sign out
                </Text>
              </View>
            </View>
            <LogOut size={18} color={colors.error} />
          </Pressable>
        ) : (
          <>
            <Pressable
              onPress={() => router.push('/auth?mode=signup' as Href)}
              style={[styles.card, { backgroundColor: colors.card, borderColor: colors.primary }]}
            >
              <View style={styles.rowLeft}>
                <View style={[styles.iconCircle, { backgroundColor: colors.primary }]}>
                  <UserPlus size={19} color="#FFFFFF" />
                </View>
                <View style={styles.textCol}>
                  <Text style={[styles.rowTitle, { color: colors.text }]}>Sign Up</Text>
                  <Text style={[styles.rowSub, { color: colors.textSecondary }]}>
                    Create a Universal Downloader account
                  </Text>
                </View>
              </View>
              <ChevronRight size={18} color={colors.primary} />
            </Pressable>

            <Pressable
              onPress={() => router.push('/auth?mode=signin' as Href)}
              style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}
            >
              <View style={styles.rowLeft}>
                <View style={[styles.iconCircle, { backgroundColor: colors.secondaryBackground }]}>
                  <User size={19} color={colors.textSecondary} />
                </View>
                <View style={styles.textCol}>
                  <Text style={[styles.rowTitle, { color: colors.text }]}>Sign In</Text>
                  <Text style={[styles.rowSub, { color: colors.textSecondary }]}>
                    Already have an account? Sign in
                  </Text>
                </View>
              </View>
              <ChevronRight size={18} color={colors.textSecondary} />
            </Pressable>
          </>
        )}

        {/* About */}
        <Pressable
          onPress={() => router.push('/about' as Href)}
          style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}
        >
          <View style={styles.rowLeft}>
            <View style={[styles.iconCircle, { backgroundColor: colors.secondaryBackground }]}>
              <Info size={19} color={colors.textSecondary} />
            </View>
            <View style={styles.textCol}>
              <Text style={[styles.rowTitle, { color: colors.text }]}>About</Text>
              <Text style={[styles.rowSub, { color: colors.textSecondary }]}>
                Version {APP_CONFIG.VERSION}
              </Text>
            </View>
          </View>
          <ChevronRight size={18} color={colors.textSecondary} />
        </Pressable>
      </ScrollView>

      <ConfirmDialog
        visible={confirmClearHistory}
        title="Clear History"
        message="Clear all saved browser history from this device?"
        confirmLabel="Clear"
        destructive
        onCancel={() => setConfirmClearHistory(false)}
        onConfirm={async () => {
          setConfirmClearHistory(false);
          await clearHistory();
          showToast('Browser history cleared', 'success');
        }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
  },
  title: { ...Typography.h1 },
  scrollContent: {
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.xxxl,
    gap: Spacing.md,
  },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md + 2,
    borderRadius: Radii.xl,
    borderWidth: 1,
    gap: Spacing.md,
  },
  rowLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    flex: 1,
  },
  iconCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textCol: { flex: 1, gap: 2 },
  rowTitle: { ...Typography.bodySemibold },
  rowSub: { ...Typography.caption },
});
