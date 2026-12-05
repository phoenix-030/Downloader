import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Href, useRouter } from 'expo-router';
import { openMediaItem } from '@/utils/navigation';
import { Image } from 'expo-image';
import * as Clipboard from 'expo-clipboard';
import {
  Bell,
  Bookmark,
  ClipboardPaste,
  Film,
  Globe,
  Headphones,
  Image as ImageIcon,
  ChevronRight,
  File as FileIcon,
  Music,
  Search,
} from 'lucide-react-native';
import { PlatformIcon } from '@/components/common/PlatformIcon';
import { BrandLogo } from '@/components/common/BrandLogo';
import { GradientButton } from '@/components/common/GradientButton';
import { useAppTheme } from '@/theme/ThemeProvider';
import { PLATFORM_SHORTCUTS, PlatformShortcut, SEARCH_ENGINES } from '@/constants/platforms';
import { Radii, Spacing, Typography } from '@/theme/tokens';
import { useAppStore } from '@/store/useAppStore';
import { useBrowserStore } from '@/store/useBrowserStore';
import { useMediaStore } from '@/store/useMediaStore';
import { useSettingsStore } from '@/store/useSettingsStore';
import { getVideoSource } from '@/services/YtDlpService';
import { MediaDetectionService } from '@/services/MediaDetectionService';
import { isDirectMediaUrl, resolveBrowserInput, validateHttpUrl } from '@/utils/urlValidator';
import { formatBytes, formatDuration } from '@/utils/formatters';

export default function HomeScreen() {
  const router = useRouter();
  const { colors } = useAppTheme();
  const showToast = useAppStore((s) => s.showToast);
  const setPendingDownloadMedia = useAppStore((s) => s.setPendingDownloadMedia);
  const unreadCount = useAppStore((s) => s.notifications.filter((n) => !n.read).length);
  const searchEngine = useSettingsStore((s) => s.settings.defaultSearchEngine);

  const openNewTab = useBrowserStore((s) => s.openNewTab);
  const mediaItems = useMediaStore((s) => s.items);
  const recentMedia = useMemo(() => mediaItems.slice(0, 4), [mediaItems]);

  const [query, setQuery] = useState('');
  const [inspecting, setInspecting] = useState(false);

  const inspectAndPromptDownload = async (rawUrl: string) => {
    setInspecting(true);
    try {
      const detected = await MediaDetectionService.inspectUrl(rawUrl);
      setPendingDownloadMedia(detected);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to inspect URL.', 'error');
    } finally {
      setInspecting(false);
    }
  };

  const handleSearchSubmit = async () => {
    const trimmed = query.trim();
    if (!trimmed) {
      router.push('/(tabs)/browser');
      return;
    }

    const urlCheck = validateHttpUrl(trimmed);
    if (urlCheck.valid && urlCheck.url && (isDirectMediaUrl(urlCheck.url) || getVideoSource(urlCheck.url))) {
      await inspectAndPromptDownload(urlCheck.url);
      return;
    }

    const resolved = resolveBrowserInput(trimmed, searchEngine);
    openNewTab(resolved.normalizedUrl, trimmed);
    setQuery('');
    router.push('/(tabs)/browser');
  };

  const handlePasteAndDownload = async () => {
    try {
      const text = (await Clipboard.getStringAsync()).trim();
      if (!text) {
        showToast('Clipboard is empty. Copy a media URL first.', 'info');
        return;
      }
      setQuery(text);
      const urlCheck = validateHttpUrl(text);
      if (!urlCheck.valid || !urlCheck.url) {
        showToast(urlCheck.error || 'Clipboard text is not a valid URL.', 'error');
        return;
      }
      await inspectAndPromptDownload(urlCheck.url);
    } catch {
      showToast('Unable to read clipboard.', 'error');
    }
  };

  const handlePlatformPress = (item: PlatformShortcut) => {
    openNewTab(item.iconName === 'more' ? SEARCH_ENGINES[searchEngine].homeUrl : item.url, item.name);
    router.push('/(tabs)/browser');
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]} edges={['top']}>
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.brandRow}>
            <BrandLogo size={36} />
            <Text style={[styles.appTitle, { color: colors.text }]}>Universal Downloader</Text>
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={unreadCount ? "Notifications, " + unreadCount + " unread" : "Notifications"}
            onPress={() => router.push('/notifications' as Href)}
            style={[styles.iconButton, { backgroundColor: colors.card, borderColor: colors.border }]}
          >
            <Bell size={20} color={colors.text} />
            {unreadCount > 0 && <View style={[styles.badgeDot, { backgroundColor: colors.accentOrange }]} />}
          </Pressable>
        </View>

        {/* Search / Paste URL Input */}
        <View
          style={[
            styles.searchBar,
            { backgroundColor: colors.card, borderColor: colors.border },
          ]}
        >
          <Search size={18} color={colors.textSecondary} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            onSubmitEditing={handleSearchSubmit}
            returnKeyType="go"
            placeholder="Search or paste URL"
            placeholderTextColor={colors.textMuted}
            autoCapitalize="none"
            autoCorrect={false}
            style={[styles.searchInput, { color: colors.text }]}
          />
          {inspecting ? (
            <ActivityIndicator size="small" color={colors.primary} />
          ) : (
            <Pressable accessibilityRole="button" accessibilityLabel="Paste link from clipboard" onPress={handlePasteAndDownload} hitSlop={8}>
              <ClipboardPaste size={18} color={colors.textSecondary} />
            </Pressable>
          )}
        </View>

        {/* Platform Shortcuts 4x2 Grid */}
        <View style={styles.platformGrid}>
          {PLATFORM_SHORTCUTS.map((item) => (
            <Pressable
              key={item.id}
              accessibilityRole="button"
              accessibilityLabel={item.description}
              onPress={() => handlePlatformPress(item)}
              style={({ pressed }) => [styles.platformItem, pressed && { opacity: 0.75 }]}
            >
              <View style={[styles.platformIconBox, { backgroundColor: item.iconBg }]}>
                <PlatformIcon name={item.iconName} />
              </View>
              <Text style={[styles.platformLabel, { color: colors.textSecondary }]} numberOfLines={1}>
                {item.name}
              </Text>
            </Pressable>
          ))}
        </View>

        {/* Primary Action Buttons */}
        <View style={styles.ctaRow}>
          <GradientButton
            title={'Browse\nWebsites'}
            variant="purple"
            onPress={() => router.push('/(tabs)/browser')}
            icon={<Globe size={20} color="#FFFFFF" />}
            style={styles.ctaBtn}
          />
          <GradientButton
            title={'Paste &\nDownload'}
            variant="orange"
            loading={inspecting}
            onPress={handlePasteAndDownload}
            icon={<ClipboardPaste size={20} color="#080812" />}
            style={styles.ctaBtn}
          />
        </View>

        {/* Quick Media Categories */}
        <View style={styles.quickRow}>
          <Pressable
            onPress={() => router.push('/media/category/video' as Href)}
            style={[styles.quickChip, { backgroundColor: colors.card, borderColor: colors.border }]}
          >
            <Film size={15} color={colors.primary} />
            <Text style={[styles.quickLabel, { color: colors.text }]}>Videos</Text>
          </Pressable>
          <Pressable
            onPress={() => router.push('/media/category/audio' as Href)}
            style={[styles.quickChip, { backgroundColor: colors.card, borderColor: colors.border }]}
          >
            <Headphones size={15} color={colors.secondaryPurple} />
            <Text style={[styles.quickLabel, { color: colors.text }]}>Music</Text>
          </Pressable>
          <Pressable
            onPress={() => router.push('/bookmarks' as Href)}
            style={[styles.quickChip, { backgroundColor: colors.card, borderColor: colors.border }]}
          >
            <Bookmark size={15} color={colors.accentOrange} />
            <Text style={[styles.quickLabel, { color: colors.text }]}>Bookmarks</Text>
          </Pressable>
        </View>

        {/* Recent Downloads */}
        <View style={styles.sectionHeader}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>Recent Downloads</Text>
          <Pressable onPress={() => router.push('/(tabs)/downloads')}>
            <Text style={[styles.seeAll, { color: colors.secondaryPurple }]}>See All</Text>
          </Pressable>
        </View>

        {recentMedia.length === 0 ? (
          <View style={[styles.emptyRecent, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Text style={[styles.emptyRecentTitle, { color: colors.text }]}>No downloads yet</Text>
            <Text style={[styles.emptyRecentSub, { color: colors.textSecondary }]}>
              Paste a direct media URL or use the Built-in Browser to save videos, music, and images.
            </Text>
          </View>
        ) : (
          <View style={styles.recentList}>
            {recentMedia.map((item) => (
              <Pressable
                key={item.id}
                onPress={() => openMediaItem(router, item)}
                style={[styles.recentCard, { backgroundColor: colors.card, borderColor: colors.border }]}
              >
                <View style={styles.recentThumbWrap}>
                  {item.thumbnailUri ? (
                    <Image source={{ uri: item.thumbnailUri }} style={styles.recentThumb} contentFit="cover" />
                  ) : (
                    <View style={[styles.recentThumbFallback, { backgroundColor: colors.secondaryBackground }]}>
                      {item.fileType === 'audio' ? (
                        <Music size={22} color={colors.secondaryPurple} />
                      ) : item.fileType === 'image' ? (
                        <ImageIcon size={22} color={colors.primary} />
                      ) : item.fileType === 'other' ? (
                        <FileIcon size={22} color={colors.textSecondary} />
                      ) : (
                        <Film size={22} color={colors.primary} />
                      )}
                    </View>
                  )}
                  {item.durationSeconds ? (
                    <View style={styles.durationBadge}>
                      <Text style={styles.durationText}>{formatDuration(item.durationSeconds)}</Text>
                    </View>
                  ) : null}
                </View>

                <View style={styles.recentInfo}>
                  <Text style={[styles.recentTitle, { color: colors.text }]} numberOfLines={1}>
                    {item.fileName}
                  </Text>
                  <Text style={[styles.recentMeta, { color: colors.textSecondary }]}>
                    {item.format} • {formatBytes(item.fileSize)}
                  </Text>
                </View>
                <ChevronRight size={16} color={colors.textMuted} />
              </Pressable>
            ))}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scrollContent: {
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.xxxl,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: Spacing.md,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  appTitle: {
    ...Typography.h2,
  },
  iconButton: {
    width: 40,
    height: 40,
    borderRadius: Radii.pill,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeDot: {
    position: 'absolute',
    top: 8,
    right: 9,
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    borderRadius: Radii.pill,
    borderWidth: 1,
    paddingHorizontal: Spacing.lg,
    height: 48,
    marginTop: Spacing.sm,
    marginBottom: Spacing.xl,
  },
  searchInput: {
    flex: 1,
    ...Typography.body,
  },
  platformGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: Spacing.lg,
    marginBottom: Spacing.xl,
  },
  platformItem: {
    width: '23%',
    alignItems: 'center',
    gap: Spacing.xs + 2,
  },
  platformIconBox: {
    width: 54,
    height: 54,
    borderRadius: Radii.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  platformLabel: {
    ...Typography.small,
  },
  ctaRow: {
    flexDirection: 'row',
    gap: Spacing.md,
    marginBottom: Spacing.lg,
  },
  ctaBtn: {
    flex: 1,
    borderRadius: Radii.lg,
  },
  quickRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
    marginBottom: Spacing.xl,
  },
  quickChip: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.xs + 2,
    paddingVertical: Spacing.sm + 2,
    borderRadius: Radii.md,
    borderWidth: 1,
  },
  quickLabel: {
    ...Typography.captionMedium,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: Spacing.md,
  },
  sectionTitle: {
    ...Typography.h3,
  },
  seeAll: {
    ...Typography.captionMedium,
  },
  emptyRecent: {
    padding: Spacing.lg,
    borderRadius: Radii.lg,
    borderWidth: 1,
    gap: 4,
  },
  emptyRecentTitle: {
    ...Typography.bodySemibold,
  },
  emptyRecentSub: {
    ...Typography.caption,
    lineHeight: 19,
  },
  recentList: {
    gap: Spacing.md,
  },
  recentCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    padding: Spacing.sm + 2,
    borderRadius: Radii.lg,
    borderWidth: 1,
  },
  recentThumbWrap: {
    width: 96,
    height: 58,
    borderRadius: Radii.md,
    overflow: 'hidden',
  },
  recentThumb: {
    width: '100%',
    height: '100%',
  },
  recentThumbFallback: {
    width: '100%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  durationBadge: {
    position: 'absolute',
    right: 4,
    bottom: 4,
    backgroundColor: 'rgba(0,0,0,0.75)',
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: 4,
  },
  durationText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '600',
  },
  recentInfo: {
    flex: 1,
    gap: 4,
  },
  recentTitle: {
    ...Typography.bodySemibold,
  },
  recentMeta: {
    ...Typography.caption,
  },
});
