import React from 'react';
import { Tabs } from 'expo-router';
import { Download, Folder, Globe, Home, Settings } from 'lucide-react-native';
import { useAppTheme } from '@/theme/ThemeProvider';
import { useDownloadStore } from '@/store/useDownloadStore';

export default function TabsLayout() {
  const { colors } = useAppTheme();
  const activeCount = useDownloadStore(
    (s) => s.tasks.filter((t) => t.status === 'downloading' || t.status === 'queued').length
  );

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.secondaryPurple,
        tabBarInactiveTintColor: colors.textSecondary,
        tabBarStyle: {
          backgroundColor: colors.tabBarBackground,
          borderTopColor: colors.border,
          borderTopWidth: 1,
          paddingTop: 6,
        },
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '600',
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Home',
          tabBarIcon: ({ color, size }) => <Home size={(size ?? 22) - 1} color={color} />,
        }}
      />
      <Tabs.Screen
        name="browser"
        options={{
          title: 'Browser',
          tabBarIcon: ({ color, size }) => <Globe size={(size ?? 22) - 1} color={color} />,
        }}
      />
      <Tabs.Screen
        name="downloads"
        options={{
          title: 'Downloads',
          tabBarBadge: activeCount > 0 ? activeCount : undefined,
          tabBarBadgeStyle: {
            backgroundColor: colors.primary,
            color: '#FFFFFF',
            fontSize: 10,
          },
          tabBarIcon: ({ color, size }) => <Download size={(size ?? 22) - 1} color={color} />,
        }}
      />
      <Tabs.Screen
        name="library"
        options={{
          title: 'Library',
          tabBarIcon: ({ color, size }) => <Folder size={(size ?? 22) - 1} color={color} />,
        }}
      />
      <Tabs.Screen
        name="settings"
        options={{
          title: 'Settings',
          tabBarIcon: ({ color, size }) => <Settings size={(size ?? 22) - 1} color={color} />,
        }}
      />
    </Tabs>
  );
}
