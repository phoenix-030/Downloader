import React from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CheckCircle2, AlertCircle, Info } from 'lucide-react-native';
import { useAppStore } from '@/store/useAppStore';
import { useAppTheme } from '@/theme/ThemeProvider';
import { Radii, Spacing, Typography } from '@/theme/tokens';

export function ToastBanner() {
  const toast = useAppStore((s) => s.toast);
  const hideToast = useAppStore((s) => s.hideToast);
  const insets = useSafeAreaInsets();
  const { colors } = useAppTheme();

  if (!toast) return null;

  const accentColor =
    toast.type === 'success'
      ? colors.success
      : toast.type === 'error'
      ? colors.error
      : colors.primary;

  const Icon =
    toast.type === 'success'
      ? CheckCircle2
      : toast.type === 'error'
      ? AlertCircle
      : Info;

  return (
    <Pressable
      onPress={hideToast}
      style={[
        styles.container,
        {
          top: insets.top + Spacing.sm,
          backgroundColor: colors.cardElevated,
          borderColor: accentColor,
        },
      ]}
    >
      <Icon size={18} color={accentColor} />
      <Text style={[styles.text, { color: colors.text }]} numberOfLines={2}>
        {toast.title}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    left: Spacing.lg,
    right: Spacing.lg,
    zIndex: 9999,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    borderRadius: Radii.lg,
    borderWidth: 1,
    shadowColor: '#000',
    shadowOpacity: 0.35,
    shadowRadius: 10,
    elevation: 8,
  },
  text: {
    ...Typography.bodyMedium,
    flex: 1,
  },
});
