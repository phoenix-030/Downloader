import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { ChevronRight } from 'lucide-react-native';
import { AppHeader } from '@/components/common/AppHeader';
import { BrandLogo } from '@/components/common/BrandLogo';
import { useAppTheme } from '@/theme/ThemeProvider';
import { APP_CONFIG } from '@/constants/config';
import { Radii, Spacing, Typography } from '@/theme/tokens';

export default function AboutScreen() {
  const router = useRouter();
  const { colors } = useAppTheme();

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <AppHeader title="About" />
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.hero}>
          <BrandLogo size={76} />
          <Text style={[styles.name, { color: colors.text }]}>{APP_CONFIG.NAME}</Text>
          <Text style={[styles.version, { color: colors.textSecondary }]}>
            Version {APP_CONFIG.VERSION}
          </Text>
        </View>

        <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={[styles.body, { color: colors.textSecondary }]}>
            Universal Downloader is a mobile browser, authorized media downloader, and offline
            media manager built with React Native, Expo, and SQLite. It supports direct media URLs,
            HTTP Range resume, local media playback, and optional accounts.
          </Text>
        </View>

        <Pressable
          onPress={() => router.push('/about/privacy')}
          style={[styles.linkRow, { backgroundColor: colors.card, borderColor: colors.border }]}
        >
          <Text style={[styles.linkText, { color: colors.text }]}>Privacy Policy & Terms</Text>
          <ChevronRight size={18} color={colors.textSecondary} />
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: Spacing.lg, gap: Spacing.lg },
  hero: { alignItems: 'center', gap: Spacing.sm, paddingVertical: Spacing.xl },
  name: { ...Typography.h1, marginTop: Spacing.sm },
  version: { ...Typography.body },
  card: {
    borderRadius: Radii.lg,
    borderWidth: 1,
    padding: Spacing.lg,
  },
  body: { ...Typography.body, lineHeight: 22 },
  linkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: Spacing.lg,
    borderRadius: Radii.lg,
    borderWidth: 1,
  },
  linkText: { ...Typography.bodySemibold },
});
