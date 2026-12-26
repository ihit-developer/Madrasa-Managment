import React, { useEffect, useRef } from "react";
import {
  Alert,
  Animated,
  Dimensions,
  Easing,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { BlurView } from "expo-blur";
import { LinearGradient } from "expo-linear-gradient";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { router, usePathname } from "expo-router";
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
} from "lucide-react-native";
import { useAuthStore } from "@/store/authStore";

const DRAWER_WIDTH = Math.min(Dimensions.get("window").width * 0.84, 320);

// Green glass palette
const glass = {
  gradient: [
    "rgba(4,47,36,0.96)",
    "rgba(6,95,70,0.93)",
    "rgba(4,61,46,0.97)",
  ] as const,
  fill: "rgba(255,255,255,0.09)",
  fillStrong: "rgba(255,255,255,0.17)",
  edge: "rgba(255,255,255,0.20)",
  mint: "#6EE7B7",
  text: "#F0FDF7",
  muted: "rgba(220,252,231,0.72)",
  dangerFill: "rgba(248,113,113,0.14)",
  dangerEdge: "rgba(252,165,165,0.35)",
  danger: "#FECACA",
};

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
  {
    label: "Dashboard",
    route: "/(super-admin)",
    matchPath: "/",
    icon: LayoutDashboard,
  },
  {
    label: "Teacher Management",
    route: "/(super-admin)/teachers",
    matchPath: "/teachers",
    icon: Users,
  },
  {
    label: "Student Overview",
    route: "/(super-admin)/students",
    matchPath: "/students",
    icon: GraduationCap,
  },
  {
    label: "Reports",
    route: "/(super-admin)/reports",
    matchPath: "/reports",
    icon: BarChart3,
  },
  {
    label: "Subscriptions",
    route: "/(super-admin)/subscriptions",
    matchPath: "/subscriptions",
    icon: CreditCard,
  },
  {
    label: "Activity Logs",
    route: "/(super-admin)/activities",
    matchPath: "/activities",
    icon: Activity,
  },
  { label: "My Profile", route: "/profile", matchPath: "/profile", icon: User },
];

const teacherItems: NavItem[] = [
  {
    label: "Dashboard",
    route: "/(teacher)",
    matchPath: "/",
    icon: LayoutDashboard,
  },
  {
    label: "Students",
    route: "/(teacher)/students",
    matchPath: "/students",
    icon: GraduationCap,
  },
  {
    label: "Classes & Sections",
    route: "/(teacher)/classes",
    matchPath: "/classes",
    icon: BookOpen,
  },
  {
    label: "Tuition Fee Setup",
    route: "/(teacher)/fees",
    matchPath: "/fees",
    icon: Wallet,
  },
  {
    label: "Tuition Fee Collection",
    route: "/(teacher)/payments",
    matchPath: "/payments",
    icon: CreditCard,
  },
  {
    label: "Attendance",
    route: "/(teacher)/attendance",
    matchPath: "/attendance",
    icon: CalendarCheck,
  },
  {
    label: "Announcements",
    route: "/(teacher)/announcements",
    matchPath: "/announcements",
    icon: Bell,
  },
  {
    label: "Reports",
    route: "/(teacher)/reports",
    matchPath: "/reports",
    icon: BarChart3,
  },
  {
    label: "Fee Reminders",
    route: "/(teacher)/fee-reminders",
    matchPath: "/fee-reminders",
    icon: Activity,
  },
  {
    label: "Madrasa Settings",
    route: "/(teacher)/settings",
    matchPath: "/settings",
    icon: Settings,
  },
  { label: "My Profile", route: "/profile", matchPath: "/profile", icon: User },
];

const studentItems: NavItem[] = [
  {
    label: "Dashboard",
    route: "/(student)",
    matchPath: "/",
    icon: LayoutDashboard,
  },
  { label: "My Profile", route: "/profile", matchPath: "/profile", icon: User },
  {
    label: "My Fees",
    route: "/(student)/fees",
    matchPath: "/fees",
    icon: Wallet,
  },
  {
    label: "Payment History",
    route: "/(student)/fees",
    matchPath: "/payments",
    icon: CreditCard,
  },
  {
    label: "My Attendance",
    route: "/(student)/attendance",
    matchPath: "/attendance",
    icon: CalendarCheck,
  },
  {
    label: "Academic Progress",
    route: "/(student)/module?section=academic",
    matchPath: "/academic",
    icon: BookOpen,
  },
  {
    label: "My Timetable",
    route: "/(student)/module?section=timetable",
    matchPath: "/timetable",
    icon: CalendarCheck,
  },
  {
    label: "Announcements",
    route: "/(student)/module?section=announcements",
    matchPath: "/announcements",
    icon: Bell,
  },
  {
    label: "Notifications & Reminders",
    route: "/(student)/notifications",
    matchPath: "/notifications",
    icon: Activity,
  },
];

const roleLabels: Record<string, string> = {
  super_admin: "Super Admin",
  teacher: "Teacher",
  student: "Student",
};

export const SidebarDrawer: React.FC<SidebarDrawerProps> = ({
  visible,
  onClose,
}) => {
  const { user, logout } = useAuthStore();
  const pathname = usePathname();
  const insets = useSafeAreaInsets();
  const slideAnim = useRef(new Animated.Value(-DRAWER_WIDTH)).current;

  useEffect(() => {
    if (visible) {
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 260,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }).start();
    } else {
      slideAnim.setValue(-DRAWER_WIDTH);
    }
  }, [visible, slideAnim]);

  const items =
    user?.role === "super_admin"
      ? superAdminItems
      : user?.role === "teacher"
        ? teacherItems
        : studentItems;

  const navigateTo = (route: string) => {
    onClose();
    router.push(route as never);
  };

  const signOut = async () => {
    onClose();
    await logout();
    router.replace("/(auth)/login");
  };

  const confirmLogout = () => {
    if (Platform.OS === "web") {
      void signOut();
      return;
    }
    Alert.alert(
      "Sign Out",
      "Are you sure you want to sign out of your account?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Sign Out",
          style: "destructive",
          onPress: () => void signOut(),
        },
      ],
    );
  };

  return (
    <Modal
      visible={visible}
      transparent
      statusBarTranslucent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={onClose}
          accessibilityLabel="Close menu"
        />

        <Animated.View
          style={[styles.drawer, { transform: [{ translateX: slideAnim }] }]}
        >
          <BlurView
            intensity={40}
            tint="dark"
            style={StyleSheet.absoluteFill}
          />
          <LinearGradient
            colors={glass.gradient}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={StyleSheet.absoluteFill}
          />
          {/* Soft light behind the glass cards */}
          <View pointerEvents="none" style={[styles.glow, styles.glowTop]} />
          <View pointerEvents="none" style={[styles.glow, styles.glowBottom]} />

          {/* Brand */}
          <View style={[styles.brandRow, { paddingTop: insets.top + 14 }]}>
            <View style={styles.logoMark}>
              <BookOpen size={21} color={glass.mint} />
            </View>
            <View style={styles.flex}>
              <Text style={styles.brandTitle} numberOfLines={1}>
                Madrasa
              </Text>
              <Text style={styles.brandSubtitle}>Management System</Text>
            </View>
            <Pressable
              onPress={onClose}
              hitSlop={8}
              style={({ pressed }) => [
                styles.closeBtn,
                pressed && styles.pressed,
              ]}
              accessibilityRole="button"
              accessibilityLabel="Close menu"
            >
              <X size={18} color={glass.text} />
            </Pressable>
          </View>

          {/* Profile card */}
          <View style={styles.profileCard}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>
                {(user?.name ?? "U").charAt(0).toUpperCase()}
              </Text>
              <View style={styles.statusDot} />
            </View>
            <View style={styles.flex}>
              <Text style={styles.profileName} numberOfLines={1}>
                {user?.name ?? "User"}
              </Text>
              <Text style={styles.profileRole}>
                {roleLabels[user?.role ?? "student"] ?? "Student"}
              </Text>
            </View>
          </View>

          {/* Navigation */}
          <ScrollView
            style={styles.flex}
            contentContainerStyle={styles.navContent}
            showsVerticalScrollIndicator={false}
          >
            {items.map((item) => {
              const Icon = item.icon;
              const isActive =
                item.matchPath === "/"
                  ? pathname === "/" || pathname === "/index"
                  : pathname.includes(item.matchPath);

              return (
                <Pressable
                  key={item.label}
                  onPress={() => navigateTo(item.route)}
                  style={({ pressed }) => [
                    styles.navItem,
                    isActive && styles.navItemActive,
                    pressed && styles.pressed,
                  ]}
                  accessibilityRole="button"
                  accessibilityState={{ selected: isActive }}
                >
                  <View
                    style={[styles.iconTile, isActive && styles.iconTileActive]}
                  >
                    <Icon
                      size={18}
                      color={isActive ? "#064E3B" : glass.muted}
                    />
                  </View>
                  <Text
                    style={[styles.navText, isActive && styles.navTextActive]}
                    numberOfLines={1}
                  >
                    {item.label}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>

          {/* Sign out */}
          <View style={[styles.footer, { paddingBottom: insets.bottom + 14 }]}>
            <Pressable
              onPress={confirmLogout}
              style={({ pressed }) => [
                styles.logoutBtn,
                pressed && styles.pressed,
              ]}
              accessibilityRole="button"
            >
              <LogOut size={18} color={glass.danger} />
              <Text style={styles.logoutText}>Sign Out</Text>
            </Pressable>
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1 },
  overlay: { flex: 1, backgroundColor: "rgba(2, 26, 20, 0.5)" },
  drawer: {
    width: DRAWER_WIDTH,
    height: "100%",
    overflow: "hidden",
    borderTopRightRadius: 28,
    borderBottomRightRadius: 28,
    borderRightWidth: 1,
    borderColor: glass.edge,
    elevation: 16,
  },
  glow: { position: "absolute", borderRadius: 999 },
  glowTop: {
    width: 220,
    height: 220,
    top: -70,
    right: -80,
    backgroundColor: "rgba(52,211,153,0.20)",
  },
  glowBottom: {
    width: 260,
    height: 260,
    bottom: -110,
    left: -120,
    backgroundColor: "rgba(16,185,129,0.16)",
  },
  brandRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 18,
    paddingBottom: 14,
  },
  logoMark: {
    width: 42,
    height: 42,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: glass.fill,
    borderWidth: 1,
    borderColor: glass.edge,
  },
  brandTitle: { fontSize: 18, fontWeight: "800", color: glass.text },
  brandSubtitle: { fontSize: 12, color: glass.muted },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: glass.fill,
  },
  profileCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginHorizontal: 14,
    padding: 12,
    borderRadius: 18,
    backgroundColor: glass.fill,
    borderWidth: 1,
    borderColor: glass.edge,
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#10B981",
    borderWidth: 2,
    borderColor: glass.edge,
  },
  avatarText: { fontSize: 18, fontWeight: "800", color: "#FFFFFF" },
  statusDot: {
    position: "absolute",
    right: -1,
    bottom: -1,
    width: 11,
    height: 11,
    borderRadius: 6,
    backgroundColor: "#4ADE80",
    borderWidth: 2,
    borderColor: "#065F46",
  },
  profileName: { fontSize: 15, fontWeight: "700", color: glass.text },
  profileRole: {
    fontSize: 12,
    fontWeight: "600",
    color: glass.mint,
    marginTop: 2,
  },
  navContent: { paddingHorizontal: 14, paddingVertical: 14, gap: 4 },
  navItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 6,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "transparent",
  },
  navItemActive: { backgroundColor: glass.fillStrong, borderColor: glass.edge },
  iconTile: {
    width: 34,
    height: 34,
    borderRadius: 11,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: glass.fill,
  },
  iconTileActive: { backgroundColor: glass.mint },
  navText: {
    flexShrink: 1,
    fontSize: 14,
    fontWeight: "500",
    color: glass.muted,
  },
  navTextActive: { fontWeight: "700", color: "#FFFFFF" },
  pressed: { opacity: 0.65 },
  footer: {
    paddingHorizontal: 14,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: glass.edge,
  },
  logoutBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 12,
    borderRadius: 16,
    backgroundColor: glass.dangerFill,
    borderWidth: 1,
    borderColor: glass.dangerEdge,
  },
  logoutText: { fontSize: 14, fontWeight: "700", color: glass.danger },
});
