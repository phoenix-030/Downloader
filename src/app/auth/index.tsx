import React, { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Href, useLocalSearchParams, useRouter } from 'expo-router';
import { ArrowLeft, Eye, EyeOff } from 'lucide-react-native';
import * as SecureStore from 'expo-secure-store';
import { BrandLogo } from '@/components/common/BrandLogo';
import { GradientButton } from '@/components/common/GradientButton';
import { useAppTheme } from '@/theme/ThemeProvider';
import { useAppStore } from '@/store/useAppStore';
import { useSettingsStore } from '@/store/useSettingsStore';
import { APP_CONFIG } from '@/constants/config';
import { Radii, Spacing, Typography } from '@/theme/tokens';

export default function AuthScreen() {
  const router = useRouter();
  const { mode } = useLocalSearchParams<{ mode?: string }>();
  const { colors } = useAppTheme();
  const showToast = useAppStore((s) => s.showToast);
  const setUser = useAppStore((s) => s.setUser);

  const [isSignIn, setIsSignIn] = useState(mode === 'signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const enterApp = async () => {
    await useSettingsStore.getState().updateSetting('onboardingCompleted', true);
    router.replace('/(tabs)' as Href);
  };

  const handleSubmit = async () => {
    const trimmedEmail = email.trim();
    if (!trimmedEmail.includes('@') || password.length < 6) {
      showToast('Enter a valid email and password (min 6 characters).', 'error');
      return;
    }

    setLoading(true);
    try {
      const endpoint = isSignIn ? '/auth/login' : '/auth/register';
      const res = await fetch(`${APP_CONFIG.API_BASE_URL}${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: trimmedEmail, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.message || 'Authentication failed.');
      }

      if (data.token && await SecureStore.isAvailableAsync()) {
        await SecureStore.setItemAsync('auth_token', data.token);
      }
      setUser({ id: data.user.id, email: data.user.email, token: data.token });
      showToast(isSignIn ? 'Signed in successfully' : 'Account created', 'success');
      await enterApp();
    } catch (err) {
      showToast(
        err instanceof Error
          ? `${err.message} (You can also Skip to use offline)`
          : 'Could not reach sync server.',
        'error'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={styles.header}>
          <Pressable onPress={() => router.back()} hitSlop={10}>
            <ArrowLeft size={22} color={colors.text} />
          </Pressable>
          <Pressable onPress={enterApp} hitSlop={10}>
            <Text style={[styles.skip, { color: colors.textSecondary }]}>Skip</Text>
          </Pressable>
        </View>

        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <BrandLogo size={64} style={{ marginBottom: Spacing.lg }} />
          <Text style={[styles.title, { color: colors.text }]}>
            {isSignIn ? 'Sign In' : 'Create Account'}
          </Text>
          <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
            Sign in to your Universal Downloader account, or skip to use the app offline.
          </Text>

          <View style={styles.form}>
            <Text style={[styles.label, { color: colors.textSecondary }]}>Email address</Text>
            <TextInput
              value={email}
              onChangeText={setEmail}
              placeholder="you@example.com"
              placeholderTextColor={colors.textMuted}
              autoCapitalize="none"
              keyboardType="email-address"
              style={[
                styles.input,
                { backgroundColor: colors.card, borderColor: colors.border, color: colors.text },
              ]}
            />

            <Text style={[styles.label, { color: colors.textSecondary }]}>Password</Text>
            <View
              style={[
                styles.passwordWrap,
                { backgroundColor: colors.card, borderColor: colors.border },
              ]}
            >
              <TextInput
                value={password}
                onChangeText={setPassword}
                placeholder={isSignIn ? 'Enter your password' : 'Create a password'}
                placeholderTextColor={colors.textMuted}
                secureTextEntry={!showPassword}
                style={[styles.passwordInput, { color: colors.text }]}
              />
              <Pressable onPress={() => setShowPassword((v) => !v)} hitSlop={8}>
                {showPassword ? (
                  <Eye size={20} color={colors.textSecondary} />
                ) : (
                  <EyeOff size={20} color={colors.textSecondary} />
                )}
              </Pressable>
            </View>

            <GradientButton
              title={isSignIn ? 'Sign In' : 'Create Account'}
              loading={loading}
              onPress={handleSubmit}
              style={{ marginTop: Spacing.lg }}
            />
          </View>

          <Pressable onPress={() => setIsSignIn((v) => !v)} style={styles.switchRow}>
            <Text style={[styles.switchText, { color: colors.textSecondary }]}>
              {isSignIn ? "Don't have an account? " : 'Already have an account? '}
            </Text>
            <Text style={[styles.switchLink, { color: colors.secondaryPurple }]}>
              {isSignIn ? 'Create Account' : 'Sign In'}
            </Text>
          </Pressable>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
  },
  skip: { ...Typography.bodyMedium },
  content: {
    paddingHorizontal: Spacing.xl,
    paddingTop: Spacing.xl,
    alignItems: 'center',
  },
  title: {
    ...Typography.hero,
    marginBottom: Spacing.sm,
  },
  subtitle: {
    ...Typography.body,
    textAlign: 'center',
    marginBottom: Spacing.xxl,
    lineHeight: 21,
  },
  form: {
    width: '100%',
    gap: Spacing.sm,
  },
  label: {
    ...Typography.captionMedium,
    marginTop: Spacing.sm,
  },
  input: {
    height: 50,
    borderRadius: Radii.md,
    borderWidth: 1,
    paddingHorizontal: Spacing.lg,
    ...Typography.body,
  },
  passwordWrap: {
    height: 50,
    borderRadius: Radii.md,
    borderWidth: 1,
    paddingHorizontal: Spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
  },
  passwordInput: {
    flex: 1,
    ...Typography.body,
  },
  switchRow: {
    flexDirection: 'row',
    marginTop: Spacing.xxl,
    paddingBottom: Spacing.xxl,
  },
  switchText: { ...Typography.body },
  switchLink: { ...Typography.bodySemibold },
});
