import React from 'react';
import { StyleSheet, View } from 'react-native';
import { BookOpen, Moon } from 'lucide-react-native';
import { colors } from '@/constants/colors';

interface MadrasaLogoProps {
  size?: number;
}

/**
 * Islamic-inspired geometric emblem (8-pointed Rub el Hizb + crescent + open Quran)
 * built with pure RN Views so it renders crisply on Android, iOS, and Web.
 */
export const MadrasaLogo: React.FC<MadrasaLogoProps> = ({ size = 76 }) => {
  const innerSize = size * 0.72;
  const iconSize = size * 0.34;

  return (
    <View style={[styles.wrapper, { width: size, height: size }]}>
      {/* Outer rotated square (Islamic 8-point star layer 1) */}
      <View
        style={[
          styles.starSquare,
          {
            width: innerSize,
            height: innerSize,
            borderRadius: size * 0.16,
            borderColor: colors.secondary,
            backgroundColor: colors.primaryDark,
          },
        ]}
      />
      {/* Inner 45deg rotated square (Islamic 8-point star layer 2) */}
      <View
        style={[
          styles.starSquare,
          {
            width: innerSize,
            height: innerSize,
            borderRadius: size * 0.16,
            borderColor: colors.secondary,
            backgroundColor: colors.primary,
            transform: [{ rotate: '45deg' }],
          },
        ]}
      />
      {/* Center emblem: Crescent + Open Book */}
      <View style={styles.centerContent}>
        <Moon size={iconSize * 0.52} color={colors.secondary} fill={colors.secondary} />
        <BookOpen size={iconSize} color={colors.textInverse} style={{ marginTop: -2 }} />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  starSquare: {
    position: 'absolute',
    borderWidth: 2,
  },
  centerContent: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
