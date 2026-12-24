import React, { useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { router } from 'expo-router';
import { ArrowLeft, Menu } from 'lucide-react-native';
import { SidebarDrawer } from '@/components/navigation/SidebarDrawer';
import { colors } from '@/constants/colors';
import { spacing } from '@/constants/spacing';
import { typography } from '@/constants/typography';

export interface CustomHeaderProps {
  title: string;
  subtitle?: string;
  showBack?: boolean;
  showMenu?: boolean;
  onBackPress?: () => void;
  rightAction?: React.ReactNode;
}

export const CustomHeader: React.FC<CustomHeaderProps> = ({
  title,
  subtitle,
  showBack = false,
  showMenu = true,
  onBackPress,
  rightAction,
}) => {
  const [drawerOpen, setDrawerOpen] = useState(false);

  return (
    <>
      <View style={styles.container}>
        <View style={styles.left}>
          {showBack ? (
            <TouchableOpacity
              onPress={onBackPress ?? (() => (router.canGoBack() ? router.back() : router.replace('/')))}
              style={styles.backButton}
              activeOpacity={0.7}
            >
              <ArrowLeft size={22} color={colors.textInverse} />
            </TouchableOpacity>
          ) : showMenu ? (
            <TouchableOpacity
              onPress={() => setDrawerOpen(true)}
              style={styles.backButton}
              activeOpacity={0.7}
            >
              <Menu size={22} color={colors.textInverse} />
            </TouchableOpacity>
          ) : null}
          <View style={styles.textWrap}>
            <Text style={styles.title} numberOfLines={1}>
              {title}
            </Text>
            {subtitle ? (
              <Text style={styles.subtitle} numberOfLines={1}>
                {subtitle}
              </Text>
            ) : null}
          </View>
        </View>
        {rightAction ? <View style={styles.right}>{rightAction}</View> : null}
      </View>
      <SidebarDrawer visible={drawerOpen} onClose={() => setDrawerOpen(false)} />
    </>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.primaryDark,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  left: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  backButton: {
    marginRight: spacing.md,
    padding: spacing.xs,
  },
  textWrap: {
    flex: 1,
  },
  title: {
    ...typography.h3,
    color: colors.textInverse,
  },
  subtitle: {
    ...typography.caption,
    color: colors.primaryLight,
    marginTop: 2,
  },
  right: {
    marginLeft: spacing.md,
  },
});
