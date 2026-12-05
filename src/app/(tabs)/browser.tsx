import React, { useRef, useState } from "react";
import {
  ActivityIndicator,
  Modal,
  Platform,
  Pressable,
  Share,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Href, useRouter } from "expo-router";
import {
  WebView as RNWebView,
  WebViewMessageEvent,
  WebViewNavigation,
  WebViewProps,
} from "react-native-webview";
import { LinearGradient } from "expo-linear-gradient";
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  Clock,
  Copy,
  Download,
  FileSearch,
  Home,
  Layers,
  Lock,
  Menu,
  Monitor,
  MoreVertical,
  PlusSquare,
  RotateCw,
  Settings,
  Share2,
  X,
} from "lucide-react-native";
import { useAppTheme } from "@/theme/ThemeProvider";
import { useBrowserStore } from "@/store/useBrowserStore";
import { useSettingsStore } from "@/store/useSettingsStore";
import { useAppStore } from "@/store/useAppStore";
import { Gradients, Radii, Spacing, Typography } from "@/theme/tokens";
import { resolveBrowserInput } from "@/utils/urlValidator";
import {
  MediaDetectionService,
  WEBVIEW_MEDIA_DETECTOR_SCRIPT,
  WebPageExtractedPayload,
} from "@/services/MediaDetectionService";
import { getVideoSource } from "@/services/YtDlpService";
import { SEARCH_ENGINES } from "@/constants/platforms";

const WebView = RNWebView as unknown as React.ComponentType<
  WebViewProps & { ref?: React.Ref<RNWebView> }
>;

const DESKTOP_USER_AGENT =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36";

export default function BrowserScreen() {
  const router = useRouter();
  const { colors } = useAppTheme();
  const webViewRef = useRef<RNWebView>(null);

  const tabs = useBrowserStore((s) => s.tabs);
  const activeTabId = useBrowserStore((s) => s.activeTabId);
  const bookmarks = useBrowserStore((s) => s.bookmarks);
  const updateTab = useBrowserStore((s) => s.updateTab);
  const setTabDetectedMedia = useBrowserStore((s) => s.setTabDetectedMedia);
  const toggleBookmark = useBrowserStore((s) => s.toggleBookmark);
  const recordHistory = useBrowserStore((s) => s.recordHistory);
  const findInPageVisible = useBrowserStore((s) => s.findInPageVisible);
  const findInPageQuery = useBrowserStore((s) => s.findInPageQuery);
  const setFindInPageVisible = useBrowserStore((s) => s.setFindInPageVisible);
  const setFindInPageQuery = useBrowserStore((s) => s.setFindInPageQuery);

  const settings = useSettingsStore((s) => s.settings);
  const updateSetting = useSettingsStore((s) => s.updateSetting);
  const showToast = useAppStore((s) => s.showToast);
  const setPendingDownloadMedia = useAppStore((s) => s.setPendingDownloadMedia);

  const activeTab = tabs.find((t) => t.id === activeTabId) || tabs[0];
  const [editingAddress, setEditingAddress] = useState(false);
  const [draftAddress, setDraftAddress] = useState(activeTab.url);
  const [lookingUp, setLookingUp] = useState(false);
  const [menuVisible, setMenuVisible] = useState(false);

  const addressValue = editingAddress ? draftAddress : activeTab.url;

  const isBookmarked = bookmarks.some((b) => b.url === activeTab.url);

  const handleNavigate = (input: string) => {
    const resolved = resolveBrowserInput(input, settings.defaultSearchEngine);
    updateTab(activeTab.id, { url: resolved.normalizedUrl, detectedMedia: [] });
    setEditingAddress(false);
  };

  const handleNavigationStateChange = (navState: WebViewNavigation) => {
    updateTab(activeTab.id, {
      ...(navState.url !== activeTab.url ? { detectedMedia: [] } : {}),
      url: navState.url,
      title: navState.title || navState.url,
      canGoBack: navState.canGoBack,
      canGoForward: navState.canGoForward,
      isLoading: navState.loading,
    });
    if (!navState.loading && settings.saveHistory && navState.url) {
      recordHistory(navState.title || navState.url, navState.url);
    }
  };

  const handleWebMessage = (event: WebViewMessageEvent) => {
    try {
      const parsed = JSON.parse(event.nativeEvent.data);
      if (parsed?.type === "MEDIA_DETECTED" && parsed.payload) {
        const detected = MediaDetectionService.buildFromWebViewPayload(
          { ...parsed.payload, pageUrl: event.nativeEvent.url } as WebPageExtractedPayload,
        );
        setTabDetectedMedia(activeTab.id, detected);
      }
    } catch {
      // Ignore malformed messages from third-party scripts
    }
  };

  const handleDownloadFabPress = async () => {
    if (!getVideoSource(activeTab.url) && activeTab.detectedMedia[0]?.isAuthorized) {
      setPendingDownloadMedia(activeTab.detectedMedia[0]);
      return;
    }
    if (lookingUp) return;
    setLookingUp(true);
    try {
      const inspected = await MediaDetectionService.inspectUrl(activeTab.url);
      setPendingDownloadMedia(inspected);
    } catch {
      showToast('Unable to inspect this page.', 'error');
    } finally {
      setLookingUp(false);
    }
  };

  const handleToggleBookmark = async () => {
    const added = await toggleBookmark(activeTab.title, activeTab.url);
    showToast(
      added ? "Added to Bookmarks" : "Removed from Bookmarks",
      "success",
    );
  };

  const handleSharePage = async () => {
    setMenuVisible(false);
    try {
      await Share.share({
        title: activeTab.title,
        message: `${activeTab.title}\n${activeTab.url}`,
        url: activeTab.url,
      });
    } catch {
      showToast("Unable to share webpage.", "error");
    }
  };

  const handleFindInPage = (query: string) => {
    setFindInPageQuery(query);
    if (query.trim()) {
      webViewRef.current?.injectJavaScript(
        `window.find(${JSON.stringify(query)}); true;`,
      );
    }
  };

  const detectedCount = activeTab.detectedMedia.reduce(
    (sum, item) => sum + (item.isAuthorized ? item.formats.length : 0),
    0,
  );

  return (
    <SafeAreaView
      style={[styles.container, { backgroundColor: colors.background }]}
      edges={["top"]}
    >
      {/* Address Bar */}
      <View style={[styles.topBar, { borderBottomColor: colors.border }]}>
        <View
          style={[
            styles.urlBox,
            { backgroundColor: colors.card, borderColor: colors.border },
          ]}
        >
          <Lock size={14} color={colors.textSecondary} />
          <TextInput
            value={addressValue}
            onFocus={() => {
              setDraftAddress(activeTab.url);
              setEditingAddress(true);
            }}
            onBlur={() => setEditingAddress(false)}
            onChangeText={setDraftAddress}
            onSubmitEditing={() => handleNavigate(draftAddress)}
            selectTextOnFocus
            autoCapitalize="none"
            autoCorrect={false}
            returnKeyType="go"
            placeholder="Search or enter URL"
            placeholderTextColor={colors.textMuted}
            style={[styles.urlInput, { color: colors.text }]}
          />
          <Pressable onPress={handleToggleBookmark} hitSlop={8}>
            <Bookmark
              size={16}
              color={isBookmarked ? colors.accentOrange : colors.textSecondary}
              fill={isBookmarked ? colors.accentOrange : "transparent"}
            />
          </Pressable>
        </View>

        <Pressable
          onPress={() => webViewRef.current?.reload()}
          hitSlop={8}
          style={styles.topIcon}
        >
          <RotateCw size={19} color={colors.text} />
        </Pressable>
        <Pressable
          onPress={() => setMenuVisible(true)}
          hitSlop={8}
          style={styles.topIcon}
        >
          <MoreVertical size={19} color={colors.text} />
        </Pressable>
      </View>

      {/* Find in Page Bar */}
      {findInPageVisible && (
        <View
          style={[
            styles.findBar,
            { backgroundColor: colors.card, borderBottomColor: colors.border },
          ]}
        >
          <FileSearch size={16} color={colors.textSecondary} />
          <TextInput
            value={findInPageQuery}
            onChangeText={handleFindInPage}
            placeholder="Find in page..."
            placeholderTextColor={colors.textMuted}
            autoFocus
            style={[styles.findInput, { color: colors.text }]}
          />
          <Pressable onPress={() => setFindInPageVisible(false)} hitSlop={8}>
            <X size={18} color={colors.textSecondary} />
          </Pressable>
        </View>
      )}

      {/* WebView */}
      <View style={styles.webWrap}>
        {Platform.OS === "web" ? (
          <View style={styles.webFallback}>
            <Text style={[styles.webFallbackText, { color: colors.textSecondary }]}>
              Built-in WebView browser runs natively on Android/iOS. Current URL:{" "}
              {activeTab.url}
            </Text>
          </View>
        ) : (
          <WebView
            key={activeTab.id}
            ref={webViewRef}
            source={{ uri: activeTab.url }}
            userAgent={settings.desktopMode ? DESKTOP_USER_AGENT : undefined}
            onNavigationStateChange={handleNavigationStateChange}
            onLoadEnd={() =>
              webViewRef.current?.injectJavaScript(WEBVIEW_MEDIA_DETECTOR_SCRIPT)
            }
            onMessage={handleWebMessage}
            onFileDownload={({
              nativeEvent,
            }: {
              nativeEvent: { downloadUrl: string };
            }) => {
              MediaDetectionService.inspectUrl(nativeEvent.downloadUrl).then(
                setPendingDownloadMedia,
              );
            }}
            allowsFullscreenVideo
            javaScriptEnabled
            domStorageEnabled
            style={{ flex: 1, backgroundColor: colors.background }}
          />
        )}

        {/* Floating Download FAB */}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Show download options"
          disabled={lookingUp}
          onPress={handleDownloadFabPress}
          style={({ pressed }) => [
            styles.fabWrap,
            pressed && { transform: [{ scale: 0.94 }] },
          ]}
        >
          <LinearGradient colors={[...Gradients.brandLogo]} style={styles.fab}>
            {lookingUp ? <ActivityIndicator color="#FFFFFF" /> : <Download size={24} color="#FFFFFF" />}
            {detectedCount > 0 && (
              <View
                style={[styles.fabBadge, { backgroundColor: colors.success }]}
              >
                <Text style={styles.fabBadgeText}>{detectedCount}</Text>
              </View>
            )}
          </LinearGradient>
        </Pressable>
      </View>

      {/* Bottom Browser Toolbar */}
      <View
        style={[
          styles.toolbar,
          {
            backgroundColor: colors.secondaryBackground,
            borderTopColor: colors.border,
          },
        ]}
      >
        <Pressable
          onPress={() => activeTab.canGoBack && webViewRef.current?.goBack()}
          disabled={!activeTab.canGoBack}
          style={styles.toolBtn}
        >
          <ArrowLeft
            size={20}
            color={activeTab.canGoBack ? colors.text : colors.textMuted}
          />
        </Pressable>
        <Pressable
          onPress={() =>
            activeTab.canGoForward && webViewRef.current?.goForward()
          }
          disabled={!activeTab.canGoForward}
          style={styles.toolBtn}
        >
          <ArrowRight
            size={20}
            color={activeTab.canGoForward ? colors.text : colors.textMuted}
          />
        </Pressable>
        <Pressable
          onPress={() =>
            handleNavigate(SEARCH_ENGINES[settings.defaultSearchEngine].homeUrl)
          }
          style={styles.toolBtn}
        >
          <Home size={20} color={colors.text} />
        </Pressable>
        <Pressable
          onPress={() => router.push("/browser/tabs")}
          style={styles.toolBtn}
        >
          <View style={[styles.tabCountBox, { borderColor: colors.text }]}>
            <Text style={[styles.tabCountText, { color: colors.text }]}>
              {tabs.length}
            </Text>
          </View>
        </Pressable>
        <Pressable onPress={() => setMenuVisible(true)} style={styles.toolBtn}>
          <Menu size={20} color={colors.text} />
        </Pressable>
      </View>

      {/* Browser Menu Bottom Sheet */}
      <Modal
        visible={menuVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setMenuVisible(false)}
      >
        <Pressable
          style={[styles.modalBackdrop, { backgroundColor: colors.overlay }]}
          onPress={() => setMenuVisible(false)}
        >
          <Pressable
            style={[
              styles.menuSheet,
              { backgroundColor: colors.card, borderColor: colors.border },
            ]}
            onPress={(e) => e.stopPropagation()}
          >
            <View style={styles.menuGrid}>
              <MenuAction
                icon={<Bookmark size={22} color={colors.text} />}
                label="Bookmarks"
                onPress={() => {
                  setMenuVisible(false);
                  router.push("/bookmarks" as Href);
                }}
              />
              <MenuAction
                icon={<Clock size={22} color={colors.text} />}
                label="History"
                onPress={() => {
                  setMenuVisible(false);
                  router.push("/history" as Href);
                }}
              />
              <MenuAction
                icon={<Download size={22} color={colors.text} />}
                label="Downloads"
                onPress={() => {
                  setMenuVisible(false);
                  router.push("/(tabs)/downloads");
                }}
              />
              <MenuAction
                icon={<Layers size={22} color={colors.text} />}
                label="Tabs"
                onPress={() => {
                  setMenuVisible(false);
                  router.push("/browser/tabs");
                }}
              />
              <MenuAction
                icon={<PlusSquare size={22} color={colors.text} />}
                label="Add Bookmark"
                onPress={async () => {
                  setMenuVisible(false);
                  await handleToggleBookmark();
                }}
              />
              <MenuAction
                icon={<Share2 size={22} color={colors.text} />}
                label="Share"
                onPress={handleSharePage}
              />
              <MenuAction
                icon={<FileSearch size={22} color={colors.text} />}
                label="Find In Page"
                onPress={() => {
                  setMenuVisible(false);
                  setFindInPageVisible(true);
                }}
              />
              <MenuAction
                icon={
                  <Monitor
                    size={22}
                    color={settings.desktopMode ? colors.primary : colors.text}
                  />
                }
                label="Desktop Site"
                active={settings.desktopMode}
                onPress={async () => {
                  setMenuVisible(false);
                  await updateSetting("desktopMode", !settings.desktopMode);
                  webViewRef.current?.reload();
                }}
              />
            </View>

            <View
              style={[styles.menuDivider, { backgroundColor: colors.border }]}
            />

            <Pressable
              onPress={() => {
                setMenuVisible(false);
                router.push("/browser/settings");
              }}
              style={styles.menuSettingsRow}
            >
              <Settings size={20} color={colors.textSecondary} />
              <Text style={[styles.menuSettingsText, { color: colors.text }]}>
                Browser Settings
              </Text>
              <Copy size={0} color="transparent" />
            </Pressable>
          </Pressable>
        </Pressable>
      </Modal>
    </SafeAreaView>
  );
}

function MenuAction({
  icon,
  label,
  onPress,
  active = false,
}: {
  icon: React.ReactNode;
  label: string;
  onPress: () => void;
  active?: boolean;
}) {
  const { colors } = useAppTheme();
  return (
    <Pressable onPress={onPress} style={styles.menuItem}>
      {icon}
      <Text
        style={[
          styles.menuItemLabel,
          { color: active ? colors.primary : colors.textSecondary },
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
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderBottomWidth: 1,
  },
  urlBox: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
    borderRadius: Radii.pill,
    borderWidth: 1,
    paddingHorizontal: Spacing.md,
    height: 40,
  },
  urlInput: {
    flex: 1,
    fontSize: 13,
  },
  topIcon: {
    padding: 4,
  },
  findBar: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
    borderBottomWidth: 1,
  },
  findInput: {
    flex: 1,
    ...Typography.body,
  },
  webWrap: {
    flex: 1,
    position: "relative",
  },
  webFallback: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: Spacing.xl,
  },
  webFallbackText: {
    ...Typography.body,
    textAlign: "center",
  },
  fabWrap: {
    position: "absolute",
    right: Spacing.lg,
    bottom: Spacing.lg,
  },
  fab: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#873BFF",
    shadowOpacity: 0.45,
    shadowRadius: 10,
    elevation: 8,
  },
  fabBadge: {
    position: "absolute",
    top: -2,
    right: -2,
    minWidth: 20,
    height: 20,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 4,
  },
  fabBadgeText: {
    color: "#FFFFFF",
    fontSize: 11,
    fontWeight: "700",
  },
  toolbar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-around",
    height: 48,
    borderTopWidth: 1,
  },
  toolBtn: {
    padding: Spacing.sm,
  },
  tabCountBox: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 1.8,
    alignItems: "center",
    justifyContent: "center",
  },
  tabCountText: {
    fontSize: 11,
    fontWeight: "700",
  },
  modalBackdrop: {
    flex: 1,
    justifyContent: "flex-end",
  },
  menuSheet: {
    borderTopLeftRadius: Radii.xxl,
    borderTopRightRadius: Radii.xxl,
    borderTopWidth: 1,
    padding: Spacing.xl,
  },
  menuGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    rowGap: Spacing.xl,
  },
  menuItem: {
    width: "25%",
    alignItems: "center",
    gap: Spacing.sm,
  },
  menuItemLabel: {
    ...Typography.small,
  },
  menuDivider: {
    height: 1,
    marginVertical: Spacing.lg,
  },
  menuSettingsRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.md,
    paddingVertical: Spacing.xs,
  },
  menuSettingsText: {
    ...Typography.bodySemibold,
  },
});
