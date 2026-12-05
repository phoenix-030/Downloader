import React, { useEffect } from "react";
import { NetworkStateType, useNetworkState } from "expo-network";
import { DownloadQueueService } from "@/services/DownloadQueueService";
import * as SecureStore from "expo-secure-store";
import { APP_CONFIG } from "@/constants/config";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { ThemeProvider } from "@/theme/ThemeProvider";
import { DarkColors, LightColors } from "@/theme/tokens";
import { ToastBanner } from "@/components/common/ToastBanner";
import { DownloadOptionsSheet } from "@/components/downloads/DownloadOptionsSheet";
import { useSettingsStore } from "@/store/useSettingsStore";
import { useDownloadStore } from "@/store/useDownloadStore";
import { useMediaStore } from "@/store/useMediaStore";
import { useBrowserStore } from "@/store/useBrowserStore";
import { useAppStore } from "@/store/useAppStore";

export default function RootLayout() {
  const network = useNetworkState();
  const wifiOnly = useSettingsStore((s) => s.settings.wifiOnlyDownloads);
  useEffect(() => {
    DownloadQueueService.updateNetwork(network.type === NetworkStateType.WIFI && network.isConnected !== false);
  }, [network.type, network.isConnected, wifiOnly]);
  const themeMode = useSettingsStore((s) => s.settings.theme);
  const loadSettings = useSettingsStore((s) => s.loadSettings);
  const loadDownloads = useDownloadStore((s) => s.loadDownloads);
  const loadMedia = useMediaStore((s) => s.loadMedia);
  const loadBookmarksAndHistory = useBrowserStore(
    (s) => s.loadBookmarksAndHistory,
  );
  const loadNotifications = useAppStore((s) => s.loadNotifications);
  useEffect(() => {
    const controller = new AbortController();
    async function restoreSession() {
      if (!(await SecureStore.isAvailableAsync())) return;
      const token = await SecureStore.getItemAsync("auth_token");
      if (!token || controller.signal.aborted) return;
      const response = await fetch(APP_CONFIG.API_BASE_URL + "/auth/me", {
        headers: { Authorization: "Bearer " + token }, signal: controller.signal,
      });
      if (!response.ok) return;
      const { user } = await response.json();
      if (await SecureStore.getItemAsync("auth_token") === token && !controller.signal.aborted) {
        useAppStore.getState().setUser({ id: user.id, email: user.email, token });
      }
    }
    void restoreSession().catch(() => { /* Offline startup still opens the local library. */ });
    return () => controller.abort();
  }, []);

  const setHydrated = useAppStore((s) => s.setHydrated);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        await Promise.all([
          loadSettings(),
          loadDownloads(),
          loadMedia(),
          loadBookmarksAndHistory(),
          loadNotifications(),
        ]);
      } catch (err) {
        console.warn("Database hydration warning:", err);
      } finally {
        if (mounted) {
          setHydrated(true);
        }
      }
    })();
    return () => {
      mounted = false;
    };
  }, [
    loadSettings,
    loadDownloads,
    loadMedia,
    loadBookmarksAndHistory,
    loadNotifications,
    setHydrated,
  ]);

  const bgColor =
    themeMode === "dark" ? DarkColors.background : LightColors.background;

  return (
    <SafeAreaProvider>
      <ThemeProvider mode={themeMode}>
        <StatusBar style={themeMode === "dark" ? "light" : "dark"} />
        <Stack
          screenOptions={{
            headerShown: false,
            contentStyle: { backgroundColor: bgColor },
            animation: "fade",
          }}
        >
          <Stack.Screen name="index" />
          <Stack.Screen name="(tabs)" />
          <Stack.Screen
            name="browser/tabs"
            options={{ presentation: "modal" }}
          />
        </Stack>
        <ToastBanner />
        <DownloadOptionsSheet />
      </ThemeProvider>
    </SafeAreaProvider>
  );
}
