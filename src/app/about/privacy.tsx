import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AppHeader } from '@/components/common/AppHeader';
import { useAppTheme } from '@/theme/ThemeProvider';
import { APP_CONFIG } from '@/constants/config';
import { Radii, Spacing, Typography } from '@/theme/tokens';

export default function PrivacyPolicyScreen() {
  const { colors } = useAppTheme();

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <AppHeader title="Privacy Policy" />
      <ScrollView contentContainerStyle={styles.content}>
        <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={[styles.heading, { color: colors.text }]}>
            Last Updated: {APP_CONFIG.PRIVACY_POLICY_UPDATED}
          </Text>
          <Text style={[styles.paragraph, { color: colors.textSecondary }]}>
            1. Local-First Storage: Files are saved in the app’s document directory. SQLite stores your library, bookmarks, and browsing history. You can clear browsing history and
            downloaded files at any time.
          </Text>
          <Text style={[styles.paragraph, { color: colors.textSecondary }]}>
            2. Video downloads. For YouTube and Vimeo, the app sends the video identifier to the configured media server. The server contacts the provider to look up formats and stream the selected file.
          </Text>
          <Text style={[styles.paragraph, { color: colors.textSecondary }]}>
            3. Optional accounts. Signing in or registering sends your email and password to the configured account server. The app saves your session token in secure storage on Android and iOS.
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: Spacing.lg },
  card: {
    borderRadius: Radii.lg,
    borderWidth: 1,
    padding: Spacing.lg,
    gap: Spacing.md,
  },
  heading: { ...Typography.bodySemibold },
  paragraph: { ...Typography.body, lineHeight: 22 },
});
