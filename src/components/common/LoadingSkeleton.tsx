import React, { useEffect, useState } from 'react';
import { Animated, StyleSheet, View } from 'react-native';
import { useAppTheme } from '@/theme/ThemeProvider';
import { Radii, Spacing } from '@/theme/tokens';

export function LoadingSkeleton({ count = 4 }: { count?: number }) {
  const { colors } = useAppTheme();
  const [opacity] = useState(() => new Animated.Value(0.4));

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, { toValue: 0.85, duration: 750, useNativeDriver: true }),
        Animated.timing(opacity, { toValue: 0.4, duration: 750, useNativeDriver: true }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [opacity]);

  return (
    <View style={styles.container}>
      {Array.from({ length: count }).map((_, idx) => (
        <Animated.View
          key={idx}
          style={[
            styles.card,
            { backgroundColor: colors.card, borderColor: colors.border, opacity },
          ]}
        >
          <View style={[styles.thumb, { backgroundColor: colors.border }]} />
          <View style={styles.lines}>
            <View style={[styles.lineWide, { backgroundColor: colors.border }]} />
            <View style={[styles.lineShort, { backgroundColor: colors.border }]} />
          </View>
        </Animated.View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: Spacing.md,
    paddingHorizontal: Spacing.lg,
  },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    padding: Spacing.md,
    borderRadius: Radii.lg,
    borderWidth: 1,
  },
  thumb: {
    width: 56,
    height: 44,
    borderRadius: Radii.md,
  },
  lines: {
    flex: 1,
    gap: Spacing.sm,
  },
  lineWide: {
    height: 14,
    width: '75%',
    borderRadius: Radii.sm,
  },
  lineShort: {
    height: 10,
    width: '45%',
    borderRadius: Radii.sm,
  },
});
