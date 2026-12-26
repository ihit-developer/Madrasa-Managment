import React, { useEffect, useRef, useState } from 'react';
import { Animated, Platform, StyleSheet, Text, View } from 'react-native';
import { MadrasaLogo } from '@/components/common/MadrasaLogo';
import { colors } from '@/constants/colors';
import { typography } from '@/constants/typography';

export const SplashIntro: React.FC = () => {
  const [visible, setVisible] = useState(true);
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(0.82)).current;
  const containerFade = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    const useNative = Platform.OS !== 'web';
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 550,
        useNativeDriver: useNative,
      }),
      Animated.spring(scaleAnim, {
        toValue: 1,
        friction: 6,
        tension: 45,
        useNativeDriver: useNative,
      }),
    ]).start();

    const timer = setTimeout(() => {
      Animated.timing(containerFade, {
        toValue: 0,
        duration: 380,
        useNativeDriver: useNative,
      }).start(() => setVisible(false));
    }, 1450);

    return () => clearTimeout(timer);
  }, [containerFade, fadeAnim, scaleAnim]);

  if (!visible) return null;

  return (
    <Animated.View style={[styles.overlay, { opacity: containerFade }]} pointerEvents="none">
      <Animated.View
        style={[
          styles.content,
          { opacity: fadeAnim, transform: [{ scale: scaleAnim }] },
        ]}
      >
        <Text style={styles.bismillah}>بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ</Text>
        <View style={styles.logoRing}>
          <MadrasaLogo size={96} />
        </View>
        <Text style={styles.appName}>Noor-ul-Islam</Text>
        <Text style={styles.subtitle}>Smart Madrasa Management</Text>
      </Animated.View>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 9999,
    backgroundColor: colors.primaryDark,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    alignItems: 'center',
    paddingHorizontal: 24,
  },
  bismillah: {
    fontSize: 18,
    color: colors.secondary,
    marginBottom: 20,
    fontWeight: '600',
  },
  logoRing: {
    padding: 14,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderWidth: 1,
    borderColor: 'rgba(212,175,55,0.35)',
    marginBottom: 20,
  },
  appName: {
    ...typography.h1,
    color: colors.textInverse,
    fontSize: 30,
    letterSpacing: 0.6,
  },
  subtitle: {
    ...typography.bodySmall,
    color: colors.primaryLight,
    marginTop: 6,
    letterSpacing: 0.4,
  },
});
