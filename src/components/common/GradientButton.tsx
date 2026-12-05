import React from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
  ViewStyle,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Gradients, Radii, Spacing, Typography } from '@/theme/tokens';
import { useAppTheme } from '@/theme/ThemeProvider';

interface GradientButtonProps {
  title: string;
  onPress: () => void;
  variant?: 'purple' | 'orange' | 'secondary' | 'danger';
  icon?: React.ReactNode;
  loading?: boolean;
  disabled?: boolean;
  style?: ViewStyle;
}

export function GradientButton({
  title,
  onPress,
  variant = 'purple',
  icon,
  loading = false,
  disabled = false,
  style,
}: GradientButtonProps) {
  const { colors } = useAppTheme();
  const isDisabled = disabled || loading;

  const content = (
    <View style={styles.inner}>
      {loading ? (
        <ActivityIndicator size="small" color="#FFFFFF" />
      ) : (
        <>
          {icon}
          <Text
            style={[
              styles.label,
              variant === 'orange' && styles.darkLabel,
              variant === 'secondary' && { color: colors.text },
            ]}
          >
            {title}
          </Text>
        </>
      )}
    </View>
  );

  if (variant === 'purple' || variant === 'orange') {
    const gradientColors =
      variant === 'purple' ? Gradients.primaryButton : Gradients.orangeButton;

    return (
      <Pressable
        onPress={onPress}
        disabled={isDisabled}
        style={({ pressed }) => [
          styles.wrapper,
          pressed && styles.pressed,
          isDisabled && styles.disabled,
          style,
        ]}
      >
        <LinearGradient
          colors={gradientColors}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={styles.gradient}
        >
          {content}
        </LinearGradient>
      </Pressable>
    );
  }

  return (
    <Pressable
      onPress={onPress}
      disabled={isDisabled}
      style={({ pressed }) => [
        styles.wrapper,
        styles.solid,
        {
          backgroundColor: variant === 'danger' ? colors.error : colors.card,
          borderColor: variant === 'danger' ? colors.error : colors.border,
          borderWidth: 1,
        },
        pressed && styles.pressed,
        isDisabled && styles.disabled,
        style,
      ]}
    >
      {content}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    borderRadius: Radii.pill,
    overflow: 'hidden',
  },
  gradient: {
    paddingVertical: Spacing.md + 2,
    paddingHorizontal: Spacing.xl,
    alignItems: 'center',
    justifyContent: 'center',
  },
  solid: {
    paddingVertical: Spacing.md + 2,
    paddingHorizontal: Spacing.xl,
    alignItems: 'center',
    justifyContent: 'center',
  },
  inner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
  },
  label: {
    ...Typography.bodySemibold,
    color: '#FFFFFF',
  },
  darkLabel: {
    color: '#080812',
    fontWeight: '700',
  },
  pressed: {
    opacity: 0.85,
    transform: [{ scale: 0.99 }],
  },
  disabled: {
    opacity: 0.5,
  },
});
