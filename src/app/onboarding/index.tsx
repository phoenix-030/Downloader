import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Href, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { ArrowRight, Download, FolderHeart, Globe, Image as ImageIcon, Music, Play } from 'lucide-react-native';
import { useSettingsStore } from '@/store/useSettingsStore';
import { useAppTheme } from '@/theme/ThemeProvider';
import { Gradients, Radii, Spacing, Typography } from '@/theme/tokens';
import { GradientButton } from '@/components/common/GradientButton';

const SLIDES = [
  {
    id: 'platforms',
    title: 'Download from\nAll Platforms',
    subtitle: 'Save videos, music and images from your favorite websites and direct links.',
  },
  {
    id: 'browser',
    title: 'Fast Built-in\nMedia Browser',
    subtitle: 'Browse with tabs, bookmarks, and automatic detection of supported media.',
  },
  {
    id: 'library',
    title: 'Play & Organize\nOffline',
    subtitle: 'Watch videos, listen to music, and manage your downloaded files anytime.',
  },
];

export default function OnboardingScreen() {
  const router = useRouter();
  const updateSetting = useSettingsStore((s) => s.updateSetting);
  const { colors } = useAppTheme();
  const [step, setStep] = useState(0);

  const finishOnboarding = async () => {
    await updateSetting('onboardingCompleted', true);
    router.replace('/(tabs)' as Href);
  };

  const handleNext = () => {
    if (step < SLIDES.length - 1) {
      setStep((s) => s + 1);
    } else {
      finishOnboarding();
    }
  };

  const current = SLIDES[step];

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={styles.topRow}>
        <Pressable onPress={() => router.push('/auth' as Href)} hitSlop={10}>
          <Text style={[styles.skipText, { color: colors.textSecondary }]}>Sign In</Text>
        </Pressable>
        <Pressable onPress={finishOnboarding} hitSlop={10}>
          <Text style={[styles.skipText, { color: colors.textSecondary }]}>Skip</Text>
        </Pressable>
      </View>

      <View style={styles.illustrationArea}>
        <LinearGradient
          colors={['#2B1C54', '#16142C']}
          style={[styles.phoneMockup, { borderColor: colors.border }]}
        >
          <View style={styles.phoneBar} />
          <LinearGradient colors={[...Gradients.brandLogo]} style={styles.centerBadge}>
            {step === 0 ? (
              <Play size={28} color="#FFFFFF" fill="#FFFFFF" />
            ) : step === 1 ? (
              <Globe size={28} color="#FFFFFF" />
            ) : (
              <FolderHeart size={28} color="#FFFFFF" />
            )}
          </LinearGradient>
          <View style={styles.phoneLineWide} />
          <View style={styles.phoneLineShort} />
        </LinearGradient>

        <LinearGradient colors={['#FF6B1A', '#E12885']} style={[styles.floatIcon, styles.floatTopLeft]}>
          <Play size={18} color="#FFFFFF" fill="#FFFFFF" />
        </LinearGradient>
        <LinearGradient colors={['#873BFF', '#E12885']} style={[styles.floatIcon, styles.floatTopRight]}>
          <Music size={18} color="#FFFFFF" />
        </LinearGradient>
        <View style={[styles.floatIcon, styles.floatBottomLeft, { backgroundColor: colors.card, borderColor: colors.border, borderWidth: 1 }]}>
          <ImageIcon size={18} color={colors.textSecondary} />
        </View>
        <View style={[styles.floatIcon, styles.floatBottomRight, { backgroundColor: '#2A1D1B', borderColor: '#5B3324', borderWidth: 1 }]}>
          <Download size={18} color={colors.accentOrange} />
        </View>
      </View>

      <View style={styles.textBlock}>
        <Text style={[styles.title, { color: colors.text }]}>{current.title}</Text>
        <Text style={[styles.subtitle, { color: colors.textSecondary }]}>{current.subtitle}</Text>

        <View style={styles.dots}>
          {SLIDES.map((s, idx) => (
            <View
              key={s.id}
              style={[
                styles.dot,
                idx === step
                  ? { width: 24, backgroundColor: colors.primary }
                  : { width: 8, backgroundColor: colors.border },
              ]}
            />
          ))}
        </View>
      </View>

      <View style={styles.footer}>
        <GradientButton
          title={step === SLIDES.length - 1 ? 'Get Started' : 'Continue'}
          onPress={handleNext}
          icon={<ArrowRight size={18} color="#FFFFFF" />}
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: Spacing.xl,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: Spacing.md,
  },
  skipText: {
    ...Typography.bodyMedium,
  },
  illustrationArea: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  phoneMockup: {
    width: 170,
    height: 245,
    borderRadius: 28,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.lg,
    gap: Spacing.md,
  },
  phoneBar: {
    width: 44,
    height: 5,
    borderRadius: Radii.pill,
    backgroundColor: 'rgba(255,255,255,0.16)',
    marginBottom: Spacing.sm,
  },
  centerBadge: {
    width: 68,
    height: 68,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  phoneLineWide: {
    width: '80%',
    height: 8,
    borderRadius: Radii.pill,
    backgroundColor: 'rgba(255,255,255,0.12)',
    marginTop: Spacing.sm,
  },
  phoneLineShort: {
    width: '55%',
    height: 8,
    borderRadius: Radii.pill,
    backgroundColor: 'rgba(255,255,255,0.08)',
  },
  floatIcon: {
    position: 'absolute',
    width: 52,
    height: 46,
    borderRadius: Radii.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  floatTopLeft: {
    top: '22%',
    left: '14%',
  },
  floatTopRight: {
    top: '30%',
    right: '12%',
  },
  floatBottomLeft: {
    bottom: '22%',
    left: '15%',
  },
  floatBottomRight: {
    bottom: '20%',
    right: '14%',
  },
  textBlock: {
    alignItems: 'center',
    paddingHorizontal: Spacing.md,
    marginBottom: Spacing.xxl,
  },
  title: {
    ...Typography.hero,
    textAlign: 'center',
    lineHeight: 34,
    marginBottom: Spacing.md,
  },
  subtitle: {
    ...Typography.body,
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: Spacing.xl,
  },
  dots: {
    flexDirection: 'row',
    gap: Spacing.sm,
    alignItems: 'center',
  },
  dot: {
    height: 6,
    borderRadius: Radii.pill,
  },
  footer: {
    paddingBottom: Spacing.xxl,
  },
});
