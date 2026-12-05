import React from 'react';
import { StyleSheet, ViewStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { ArrowDown } from 'lucide-react-native';
import { Gradients } from '@/theme/tokens';

interface BrandLogoProps {
  size?: number;
  style?: ViewStyle;
}

export function BrandLogo({ size = 40, style }: BrandLogoProps) {
  const radius = Math.round(size * 0.28);
  const iconSize = Math.round(size * 0.52);

  return (
    <LinearGradient
      colors={[...Gradients.brandLogo]}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={[
        styles.container,
        { width: size, height: size, borderRadius: radius },
        style,
      ]}
    >
      <ArrowDown size={iconSize} color="#FFFFFF" strokeWidth={2.8} />
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
