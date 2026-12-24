import React, { useEffect, useRef } from 'react';
import {
  Alert,
  Animated,
  Dimensions,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { router, usePathname } from 'expo-router';
import {
  Activity,
  BarChart3,
  Bell,
  BookOpen,
  CalendarCheck,
  CreditCard,
  GraduationCap,
  LayoutDashboard,
  LogOut,
  Settings,
  User,
  Users,
  Wallet,
  X,
} from 'lucide-react-native';
import { colors } from '@/constants/colors';
import { radius, spacing } from '@/constants/spacing';
import { typography } from '@/constants/typography';
import { useAuthStore } from '@/store/authStore';

const DRAWER_WIDTH = Math.min(Dimensions.get('window').width * 0.82, 310);

export interface SidebarDrawerProps {
  visible: boolean;
  onClose: () => void;
}

interface NavItem {
  label: string;
  route: string;
  matchPath: string;
  icon: React.ComponentType<{ size?: number; color?: string }>;
}

const superAdminItems: NavItem[] = [
  { label: 'Dashboard', route: '/(super-admin)', matchPath: '/', icon: LayoutDashboard },
  { label: 'Teacher Management', route: '/(super-admin)/teachers', matchPath: '/teachers', icon: Users },
  { label: 'Student Overview', route: '/(super-admin)/students', matchPath: '/students', icon: GraduationCap },
  { label: 'Reports', route: '/(super-admin)/reports', matchPath: '/reports', icon: BarChart3 },
  { label: 'Subscriptions', route: '/(super-admin)/subscriptions', matchPath: '/subscriptions', icon: CreditCard },
  { label: 'Activity Logs', route: '/(super-admin)/activities', matchPath: '/activities', icon: Activity },
  { label: 'My Profile', route: '/profile', matchPath: '/profile', icon: User },
];

const teacherItems: NavItem[] = [
  { label: 'Dashboard', route: '/(teacher)', matchPath: '/', icon: LayoutDashboard },
  { label: 'Students', route: '/(teacher)/students', matchPath: '/students', icon: GraduationCap },
  { label: 'Classes & Sections', route: '/(teacher)/classes', matchPath: '/classes', icon: BookOpen },
  { label: 'Tuition Fee Setup', route: '/(teacher)/fees', matchPath: '/fees', icon: Wallet },
  { label: 'Tuition Fee Collection', route: '/(teacher)/payments', matchPath: '/payments', icon: CreditCard },
  { label: 'Attendance', route: '/(teacher)/attendance', matchPath: '/attendance', icon: CalendarCheck },
  { label: 'Announcements', route: '/(teacher)/announcements', matchPath: '/announcements', icon: Bell },
  { label: 'Reports', route: '/(teacher)/reports', matchPath: '/reports', icon: BarChart3 },
  { label: 'Fee Reminders', route: '/(teacher)/fee-reminders', matchPath: '/fee-reminders', icon: Activity },
  { label: 'Madrasa Settings', route: '/(teacher)/settings', matchPath: '/settings', icon: Settings },
  { label: 'My Profile', route: '/profile', matchPath: '/profile', icon: User },
];

const studentItems: NavItem[] = [
  { label: 'Dashboard', route: '/(student)', matchPath: '/', icon: LayoutDashboard },
  { label: 'My Profile', route: '/profile', matchPath: '/profile', icon: User },
  { label: 'My Fees', route: '/(student)/fees', matchPath: '/fees', icon: Wallet },
  { label: 'Payment History', route: '/(student)/fees', matchPath: '/payments', icon: CreditCard },
  { label: 'My Attendance', route: '/(student)/attendance', matchPath: '/attendance', icon: CalendarCheck },
  { label: 'Academic Progress', route: '/(student)/module?section=academic', matchPath: '/academic', icon: BookOpen },
  { label: 'My Timetable', route: '/(student)/module?section=timetable', matchPath: '/timetable', icon: CalendarCheck },
  { label: 'Announcements', route: '/(student)/module?section=announcements', matchPath: '/announcements', icon: Bell },
  { label: 'Notifications & Reminders', route: '/(student)/notifications', matchPath: '/notifications', icon: Activity },
];

export const SidebarDrawer: React.FC<SidebarDrawerProps> = ({ visible, onClose }) => {
  const { user, logout } = useAuthStore();
  const pathname = usePathname();
  const slideAnim = useRef(new Animated.Value(-DRAWER_WIDTH)).current;

  useEffect(() => {
    if (visible) {
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 220,
        useNativeDriver: true,
      }).start();
    } else {
      slideAnim.setValue(-DRAWER_WIDTH);
    }
  }, [visible, slideAnim]);

  const items =
    user?.role === 'super_admin'
      ? superAdminItems
      : user?.role === 'teacher'
        ? teacherItems
        : studentItems;

  const navigateTo = (route: string) => {
    onClose();
    router.push(route as never);
  };

  const confirmLogout = () => {
    if (Platform.OS === 'web') {
      onClose();
      void logout().then(() => router.replace('/(auth)/login'));
      return;
    }
    Alert.alert('Sign Out', 'Are you sure you want to sign out of your account?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Sign Out',
        style: 'destructive',
        onPress: async () => {
          onClose();
          await logout();
          router.replace('/(auth)/login');
        },
      },
    ]);
  };

  const roleLabel =
    user?.role === 'super_admin'
      ? 'Super Admin'
      : user?.role === 'teacher'
        ? 'Teacher'
        : 'Student';

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <Pressable style={styles.backdrop} onPress={onClose} />
        <Animated.View style={[styles.drawer, { transform: [{ translateX: slideAnim }] }]}>
          {/* A. Brand Header */}
          <View style={styles.brandHeader}>
            <View style={styles.brandRow}>
              <View style={styles.logoMark}>
                <BookOpen size={20} color={colors.secondary} strokeWidth={2} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.brandTitle} numberOfLines={1}>
                  Madrasa Management
                </Text>
                <Text style={styles.brandSubtitle}>Management System</Text>
              </View>
              <TouchableOpacity onPress={onClose} style={styles.closeBtn} hitSlop={8}>
                <X size={18} color={colors.textInverse} />
              </TouchableOpacity>
            </View>
          </View>

          {/* B. User Profile Section */}
          <View style={styles.profileSection}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>
                {(user?.name ?? 'U').charAt(0).toUpperCase()}
              </Text>
              <View style={styles.statusDot} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.profileName} numberOfLines={1}>
                {user?.name ?? 'User'}
              </Text>
              <Text style={styles.profileRole}>{roleLabel}</Text>
            </View>
          </View>

          {/* C. Navigation Section */}
          <ScrollView style={styles.navList} contentContainerStyle={styles.navContent} showsVerticalScrollIndicator={false}>
            <Text style={styles.sectionLabel}>MENU</Text>
            {items.map((item) => {
              const Icon = item.icon;
              const isActive =
                item.matchPath === '/'
                  ? pathname === '/' || pathname === '/index'
                  : pathname.includes(item.matchPath);

              return (
                <TouchableOpacity
                  key={item.label}
                  style={[styles.navItem, isActive && styles.navItemActive]}
                  activeOpacity={0.7}
                  onPress={() => navigateTo(item.route)}
                >
                  <Icon size={19} color={isActive ? colors.primaryDark : colors.textSecondary} />
                  <Text style={[styles.navText, isActive && styles.navTextActive]} numberOfLines={1}>
                    {item.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>

          {/* Footer Logout */}
          <View style={styles.footer}>
            <TouchableOpacity style={styles.logoutBtn} activeOpacity={0.8} onPress={confirmLogout}>
              <LogOut size={18} color={colors.error} />
              <Text style={styles.logoutText}>Sign Out</Text>
            </TouchableOpacity>
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    flexDirection: 'row',
    backgroundColor: 'rgba(17, 24, 39, 0.45)',
  },
  backdrop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  drawer: {
    width: DRAWER_WIDTH,
    height: '100%',
    backgroundColor: colors.surface,
    borderTopRightRadius: radius.xl,
    borderBottomRightRadius: radius.xl,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 4, height: 0 },
    shadowOpacity: 0.18,
    shadowRadius: 12,
    elevation: 10,
  },
  brandHeader: {
    backgroundColor: colors.primaryDark,
    paddingTop: Platform.OS === 'ios' ? 54 : spacing['2xl'],
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.lg,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  logoMark: {
    width: 38,
    height: 38,
    borderRadius: radius.md,
    backgroundColor: colors.primary,
    borderWidth: 1,
    borderColor: colors.secondary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandTitle: {
    ...typography.body,
    fontWeight: '700',
    color: colors.textInverse,
  },
  brandSubtitle: {
    ...typography.caption,
    color: colors.primaryLight,
    fontSize: 11,
  },
  closeBtn: {
    padding: 6,
    borderRadius: radius.full,
    backgroundColor: 'rgba(255,255,255,0.14)',
  },
  profileSection: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    backgroundColor: colors.background,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  avatar: {
    width: 42,
    height: 42,
    borderRadius: radius.full,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  avatarText: {
    ...typography.h3,
    color: colors.textInverse,
  },
  statusDot: {
    width: 10,
    height: 10,
    borderRadius: radius.full,
    backgroundColor: colors.success,
    borderWidth: 2,
    borderColor: colors.background,
    position: 'absolute',
    right: 0,
    bottom: 0,
  },
  profileName: {
    ...typography.bodySmall,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  profileRole: {
    ...typography.caption,
    color: colors.primary,
    fontWeight: '600',
    marginTop: 1,
  },
  navList: {
    flex: 1,
  },
  navContent: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
  },
  sectionLabel: {
    ...typography.caption,
    color: colors.textSecondary,
    letterSpacing: 0.8,
    marginBottom: spacing.xs,
    marginLeft: spacing.sm,
  },
  navItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: 11,
    paddingHorizontal: spacing.md,
    borderRadius: radius.md,
    marginBottom: 2,
  },
  navItemActive: {
    backgroundColor: colors.primaryLight,
  },
  navText: {
    ...typography.bodySmall,
    fontWeight: '500',
    color: colors.textPrimary,
    flexShrink: 1,
  },
  navTextActive: {
    color: colors.primaryDark,
    fontWeight: '700',
  },
  footer: {
    padding: spacing.lg,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    paddingVertical: 11,
    borderRadius: radius.md,
    backgroundColor: colors.errorLight,
  },
  logoutText: {
    ...typography.bodySmall,
    fontWeight: '600',
    color: colors.error,
  },
});
