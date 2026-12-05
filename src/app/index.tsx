import React, { useEffect } from "react";
import { ActivityIndicator, StyleSheet, Text, View } from "react-native";
import { Href, useRouter } from "expo-router";
import { LinearGradient } from "expo-linear-gradient";
import Svg, {
  Path,
  Defs,
  LinearGradient as SvgGrad,
  Stop,
} from "react-native-svg";
import { BrandLogo } from "@/components/common/BrandLogo";
import { useAppStore } from "@/store/useAppStore";
import { useSettingsStore } from "@/store/useSettingsStore";
import { DarkColors, Spacing, Typography } from "@/theme/tokens";

export default function SplashScreen() {
  const router = useRouter();
  const isHydrated = useAppStore((s) => s.isHydrated);
  const onboardingCompleted = useSettingsStore(
    (s) => s.settings.onboardingCompleted,
  );

  useEffect(() => {
    if (!isHydrated) return;
    const timer = setTimeout(() => {
      if (onboardingCompleted) {
        router.replace("/(tabs)" as Href);
      } else {
        router.replace("/onboarding" as Href);
      }
    }, 1100);
    return () => clearTimeout(timer);
  }, [isHydrated, onboardingCompleted, router]);

  return (
    <LinearGradient
      colors={[DarkColors.background, "#0F0F22", DarkColors.background]}
      style={styles.container}
    >
      <View style={styles.center}>
        <BrandLogo size={88} style={styles.logo} />
        <Text style={styles.title}>Universal{"\n"}Downloader</Text>
        <Text style={styles.subtitle}>
          Download Videos, Music & Images from the Web
        </Text>
      </View>

      <View style={styles.bottomWave}>
        <Svg
          height={110}
          width="100%"
          viewBox="0 0 360 110"
          preserveAspectRatio="none"
        >
          <Defs>
            <SvgGrad id="waveGrad" x1="0%" y1="0%" x2="100%" y2="0%">
              <Stop offset="0%" stopColor="#FF8B35" stopOpacity="0.65" />
              <Stop offset="50%" stopColor="#E12885" stopOpacity="0.55" />
              <Stop offset="100%" stopColor="#873BFF" stopOpacity="0.65" />
            </SvgGrad>
          </Defs>
          <Path
            d="M0,40 C90,5 180,75 360,25 L360,110 L0,110 Z"
            fill="url(#waveGrad)"
          />
        </Svg>
        <View style={styles.spinnerWrap}>
          <ActivityIndicator size="large" color="#B13CFF" />
        </View>
      </View>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: "space-between",
  },
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: Spacing.xxl,
  },
  logo: {
    marginBottom: Spacing.xl,
  },
  title: {
    ...Typography.hero,
    fontSize: 30,
    color: "#FFFFFF",
    textAlign: "center",
    lineHeight: 36,
    marginBottom: Spacing.md,
  },
  subtitle: {
    ...Typography.caption,
    color: DarkColors.textSecondary,
    textAlign: "center",
  },
  bottomWave: {
    height: 110,
    justifyContent: "flex-end",
  },
  spinnerWrap: {
    position: "absolute",
    bottom: 36,
    alignSelf: "center",
  },
});
