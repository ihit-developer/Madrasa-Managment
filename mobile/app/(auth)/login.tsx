import React, { useEffect, useRef, useState } from "react";
import {
  AccessibilityInfo,
  ActivityIndicator,
  Animated,
  Easing,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TextInputProps,
  useWindowDimensions,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router } from "expo-router";
import {
  BookOpen,
  ChevronRight,
  Eye,
  EyeOff,
  GraduationCap,
  ShieldCheck,
} from "lucide-react-native";
import { MadrasaLogo } from "@/components/common/MadrasaLogo";
import { useAuthStore } from "@/store/authStore";
import { ApiError } from "@/services/api";
import { UserRole } from "@/types/auth";
import { tokenStorage } from "@/utils/tokenStorage";

const C = {
  night: "#04231C",
  gold: "#E0B54A",
  paper: "#FBF7EA",
  emerald: "#0F6B4C",
  ink: "#12332A",
  muted: "#5E756C",
  line: "#DDD5BC",
  error: "#B42318",
};

const ROLES = [
  { key: "super_admin" as UserRole, label: "Admin", icon: ShieldCheck },
  { key: "teacher" as UserRole, label: "Teacher", icon: GraduationCap },
  { key: "student" as UserRole, label: "Student", icon: BookOpen },
];

const STARS = [
  [8, 6],
  [22, 17],
  [14, 31],
  [83, 8],
  [91, 24],
  [72, 15],
  [5, 48],
  [94, 44],
];

type Saved = {
  identifier: string;
  password: string;
  role: UserRole;
  name: string;
};

const goHome = (role: UserRole) =>
  router.replace(
    role === "super_admin"
      ? "/(super-admin)"
      : role === "teacher"
        ? "/(teacher)"
        : "/(student)",
  );

/* Eight-pointed star built from two rotated squares */
function Star({ size, color }: { size: number; color: string }) {
  const square = {
    position: "absolute" as const,
    width: size,
    height: size,
    borderWidth: 1,
    borderColor: color,
  };
  return (
    <View style={{ width: size, height: size }}>
      <View style={square} />
      <View style={[square, { transform: [{ rotate: "45deg" }] }]} />
    </View>
  );
}

function PressScale({
  children,
  style,
  onPress,
  disabled,
  label,
}: {
  children: React.ReactNode;
  style?: object;
  onPress: () => void;
  disabled?: boolean;
  label?: string;
}) {
  const scale = useRef(new Animated.Value(1)).current;
  const to = (v: number) =>
    Animated.spring(scale, {
      toValue: v,
      useNativeDriver: true,
      speed: 30,
      bounciness: 8,
    }).start();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={disabled}
      onPress={onPress}
      onPressIn={() => to(0.96)}
      onPressOut={() => to(1)}
    >
      <Animated.View style={[style, { transform: [{ scale }] }]}>
        {children}
      </Animated.View>
    </Pressable>
  );
}

function Field({
  label,
  right,
  ...props
}: TextInputProps & { label: string; right?: React.ReactNode }) {
  const [focused, setFocused] = useState(false);
  return (
    <View style={s.field}>
      <Text style={s.label}>{label}</Text>
      <View style={[s.inputWrap, focused && s.inputFocused]}>
        <TextInput
          {...props}
          accessibilityLabel={label}
          autoCapitalize="none"
          autoCorrect={false}
          placeholderTextColor="#98A69F"
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          style={s.input}
        />
        {right}
      </View>
    </View>
  );
}

export default function LoginScreen() {
  const login = useAuthStore((st) => st.login);
  const logout = useAuthStore((st) => st.logout);

  const [selectedRole, setSelectedRole] = useState<UserRole | null>(null);
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedAccount, setSavedAccount] = useState<Saved | null>(null);
  const [rowWidth, setRowWidth] = useState(0);
  const { width, height } = useWindowDimensions();
  const compact = height < 820; // short screens and laptop browsers
  const wide = width >= 600;

  // Web only: hide the browser's blue autofill fill and the extra focus outline
  useEffect(() => {
    if (Platform.OS !== "web") return;
    const tag = document.createElement("style");
    tag.textContent =
      "input:-webkit-autofill{-webkit-box-shadow:0 0 0 1000px #fff inset!important;" +
      "-webkit-text-fill-color:#12332A!important}input:focus{outline:none}";
    document.head.appendChild(tag);
    return () => tag.remove();
  }, []);

  const intro = useRef(new Animated.Value(0)).current;
  const spin = useRef(new Animated.Value(0)).current;
  const twinkle = useRef(new Animated.Value(0)).current;
  const slide = useRef(new Animated.Value(0)).current;
  const shake = useRef(new Animated.Value(0)).current;
  const swap = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    let loops: Animated.CompositeAnimation[] = [];
    let active = true;
    void AccessibilityInfo.isReduceMotionEnabled().then((reduce) => {
      if (!active) return;
      if (reduce) return intro.setValue(1);
      Animated.timing(intro, {
        toValue: 1,
        duration: 1400,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }).start();
      const timing = (v: Animated.Value, toValue: number, duration: number) =>
        Animated.timing(v, {
          toValue,
          duration,
          easing: Easing.linear,
          useNativeDriver: true,
        });
      loops = [
        Animated.loop(timing(spin, 1, 40000)),
        Animated.loop(
          Animated.sequence([
            timing(twinkle, 1, 1800),
            timing(twinkle, 0, 1800),
          ]),
        ),
      ];
      loops.forEach((l) => l.start());
    });
    return () => {
      active = false;
      loops.forEach((l) => l.stop());
    };
  }, [intro, spin, twinkle]);

  useEffect(() => {
    void tokenStorage.getLastLogin().then((saved) => {
      if (saved && ROLES.some((r) => r.key === saved.role)) {
        setSavedAccount({ ...saved, role: saved.role as UserRole });
        setIdentifier(saved.identifier);
        setSelectedRole(saved.role as UserRole);
      }
    });
  }, []);

  // Sliding highlight behind the selected role
  useEffect(() => {
    const index = ROLES.findIndex((r) => r.key === selectedRole);
    if (index >= 0) {
      Animated.spring(slide, {
        toValue: index,
        useNativeDriver: true,
        bounciness: 9,
      }).start();
    }
  }, [selectedRole, slide]);

  // Shake when an error appears
  useEffect(() => {
    if (!error) return;
    Animated.sequence(
      [10, -10, 7, -7, 0].map((toValue) =>
        Animated.timing(shake, {
          toValue,
          duration: 55,
          useNativeDriver: true,
        }),
      ),
    ).start();
  }, [error, shake]);

  // Fade between saved account and full form
  const hasSaved = !!savedAccount;
  useEffect(() => {
    swap.setValue(0);
    Animated.timing(swap, {
      toValue: 1,
      duration: 450,
      useNativeDriver: true,
    }).start();
  }, [hasSaved, swap]);

  const handleQuickLogin = async () => {
    if (!savedAccount) return;
    setError(null);
    setLoading(true);
    try {
      const user = await login(savedAccount.identifier, savedAccount.password);
      goHome(user.role);
    } catch (err) {
      setError(
        (err as ApiError).message ||
          "Quick login failed. Please sign in manually.",
      );
      await tokenStorage.clearLastLogin();
      setSavedAccount(null);
    } finally {
      setLoading(false);
    }
  };

  const handleRemoveSaved = async () => {
    await tokenStorage.clearLastLogin();
    setSavedAccount(null);
    setIdentifier("");
    setPassword("");
    setSelectedRole(null);
    setError(null);
  };

  const handleLogin = async () => {
    setError(null);
    if (!selectedRole) return setError("Select your account type first.");
    if (!identifier.trim())
      return setError("Enter your email, username, or phone.");
    if (!password) return setError("Enter your password.");

    setLoading(true);
    try {
      const user = await login(identifier.trim(), password);
      if (user.role !== selectedRole) {
        await logout();
        setError("Invalid credentials for the selected role.");
        return;
      }
      await tokenStorage.saveLastLogin({
        identifier: identifier.trim(),
        password,
        role: user.role,
        name: user.name,
      });
      goHome(user.role);
    } catch (err) {
      setError(
        (err as ApiError).message || "Unable to sign in. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  };

  const rise = (from: number, to: number, distance: number) => ({
    opacity: intro.interpolate({
      inputRange: [from, to],
      outputRange: [0, 1],
      extrapolate: "clamp",
    }),
    transform: [
      {
        translateY: intro.interpolate({
          inputRange: [from, to],
          outputRange: [distance, 0],
          extrapolate: "clamp",
        }),
      },
    ],
  });

  const rotate = spin.interpolate({
    inputRange: [0, 1],
    outputRange: ["0deg", "360deg"],
  });
  const reverse = spin.interpolate({
    inputRange: [0, 1],
    outputRange: ["360deg", "0deg"],
  });
  const pillWidth = rowWidth / ROLES.length;
  const roleLabel = ROLES.find((r) => r.key === selectedRole)?.label;

  return (
    <SafeAreaView style={s.root}>
      {STARS.map(([x, y], i) => (
        <Animated.View
          key={i}
          style={[
            s.dot,
            {
              left: `${x}%`,
              top: `${y}%`,
              opacity: twinkle.interpolate({
                inputRange: [0, 1],
                outputRange: i % 2 ? [1, 0.2] : [0.2, 1],
              }),
            },
          ]}
        />
      ))}

      <KeyboardAvoidingView
        style={s.flex}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          contentContainerStyle={[s.scroll, wide && s.scrollWide]}
          keyboardShouldPersistTaps="handled"
        >
          <Animated.View
            style={[s.brand, compact && s.brandCompact, rise(0, 0.6, -30)]}
          >
            <View style={[s.medallion, compact && s.medallionCompact]}>
              <Animated.View style={[s.abs, { transform: [{ rotate }] }]}>
                <Star size={compact ? 50 : 96} color={C.gold} />
              </Animated.View>
              <Animated.View
                style={[s.abs, { transform: [{ rotate: reverse }] }]}
              >
                <Star size={compact ? 40 : 76} color="rgba(224,181,74,0.45)" />
              </Animated.View>
              <MadrasaLogo size={compact ? 28 : 48} />
            </View>
            <View style={!compact && s.center}>
              <Text style={s.brandName}>Noor-ul-Islam</Text>
              <Text style={s.brandSub}>Smart Madrasa Management</Text>
            </View>
          </Animated.View>

          {/* Mihrab-style arch */}
          <Animated.View
            style={[
              s.arch,
              compact && s.archCompact,
              wide && s.archWide,
              rise(0.25, 1, 260),
            ]}
          >
            <Animated.View
              style={{ opacity: swap, transform: [{ translateX: shake }] }}
            >
              <Text style={s.heading}>
                {savedAccount
                  ? "Welcome back"
                  : roleLabel
                    ? `${roleLabel} login`
                    : "Sign in"}
              </Text>
              <Text style={s.sub}>
                {savedAccount
                  ? "Tap your saved account to continue"
                  : "Choose your account type"}
              </Text>

              {error ? (
                <Text style={s.error} accessibilityLiveRegion="polite">
                  {error}
                </Text>
              ) : null}

              {savedAccount ? (
                <>
                  <PressScale
                    style={s.saved}
                    onPress={handleQuickLogin}
                    disabled={loading}
                  >
                    <View style={s.avatar}>
                      <Text style={s.avatarText}>
                        {(savedAccount.name || "U").charAt(0).toUpperCase()}
                      </Text>
                    </View>
                    <View style={s.flex}>
                      <Text style={s.savedName} numberOfLines={1}>
                        {savedAccount.name}
                      </Text>
                      <Text style={s.savedMeta} numberOfLines={1}>
                        {savedAccount.identifier}
                      </Text>
                      <Text style={s.savedMeta}>{roleLabel}</Text>
                    </View>
                    {loading ? (
                      <ActivityIndicator color={C.emerald} />
                    ) : (
                      <ChevronRight color={C.emerald} />
                    )}
                  </PressScale>
                  <Pressable
                    onPress={handleRemoveSaved}
                    disabled={loading}
                    style={s.linkBtn}
                  >
                    <Text style={s.link}>Use another account</Text>
                  </Pressable>
                </>
              ) : (
                <>
                  <View style={s.roleTrack}>
                    <View
                      style={s.roleRow}
                      onLayout={(e) => setRowWidth(e.nativeEvent.layout.width)}
                    >
                      {selectedRole && rowWidth > 0 ? (
                        <Animated.View
                          style={[
                            s.pill,
                            {
                              width: pillWidth,
                              transform: [
                                {
                                  translateX: Animated.multiply(
                                    slide,
                                    pillWidth,
                                  ),
                                },
                              ],
                            },
                          ]}
                        />
                      ) : null}
                      {ROLES.map(({ key, label, icon: Icon }) => {
                        const on = key === selectedRole;
                        return (
                          <Pressable
                            key={key}
                            accessibilityRole="button"
                            accessibilityState={{ selected: on }}
                            onPress={() => {
                              setSelectedRole(key);
                              setError(null);
                            }}
                            style={s.role}
                          >
                            <Icon size={20} color={on ? C.gold : C.muted} />
                            <Text style={[s.roleText, on && s.roleTextOn]}>
                              {label}
                            </Text>
                          </Pressable>
                        );
                      })}
                    </View>
                  </View>

                  <Field
                    label="Email, username, or phone"
                    placeholder="Enter your details"
                    value={identifier}
                    onChangeText={setIdentifier}
                  />
                  <Field
                    label="Password"
                    placeholder="Enter password"
                    value={password}
                    onChangeText={setPassword}
                    secureTextEntry={!showPassword}
                    onSubmitEditing={handleLogin}
                    right={
                      <Pressable
                        hitSlop={12}
                        accessibilityLabel={
                          showPassword ? "Hide password" : "Show password"
                        }
                        onPress={() => setShowPassword((v) => !v)}
                      >
                        {showPassword ? (
                          <EyeOff size={20} color={C.muted} />
                        ) : (
                          <Eye size={20} color={C.muted} />
                        )}
                      </Pressable>
                    }
                  />

                  <Pressable
                    onPress={() => router.push("/(auth)/forgot-password")}
                    style={s.forgot}
                  >
                    <Text style={s.link}>Forgot password?</Text>
                  </Pressable>

                  <PressScale
                    style={s.button}
                    onPress={handleLogin}
                    disabled={loading}
                    label="Sign in"
                  >
                    {loading ? (
                      <ActivityIndicator color={C.paper} />
                    ) : (
                      <Text style={s.buttonText}>
                        {roleLabel ? `Login as ${roleLabel}` : "Sign in"}
                      </Text>
                    )}
                  </PressScale>
                </>
              )}
            </Animated.View>
          </Animated.View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: C.night },
  flex: { flex: 1 },
  abs: { position: "absolute" },
  scroll: { flexGrow: 1, justifyContent: "flex-end" },
  scrollWide: { justifyContent: "center", paddingVertical: 12 },
  center: { alignItems: "center" },
  brandCompact: {
    flexGrow: 0,
    flexDirection: "row",
    gap: 12,
    paddingVertical: 12,
  },
  medallionCompact: { width: 72, height: 72 },
  archCompact: {
    borderTopLeftRadius: 72,
    borderTopRightRadius: 72,
    paddingTop: 22,
    paddingBottom: 18,
  },
  archWide: { borderBottomLeftRadius: 24, borderBottomRightRadius: 24 },
  dot: {
    position: "absolute",
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: C.gold,
  },
  brand: {
    flexGrow: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 24,
  },
  medallion: {
    width: 140,
    height: 140,
    alignItems: "center",
    justifyContent: "center",
  },
  brandName: {
    fontSize: 30,
    fontWeight: "700",
    color: C.paper,
    fontFamily: Platform.select({ ios: "Georgia", default: "serif" }),
  },
  brandSub: { fontSize: 13, color: "#A9C9BB", marginTop: 4 },
  arch: {
    backgroundColor: C.paper,
    borderTopLeftRadius: 140,
    borderTopRightRadius: 140,
    borderTopWidth: 4,
    borderColor: C.gold,
    paddingHorizontal: 24,
    paddingTop: 40,
    paddingBottom: 24,
    width: "100%",
    maxWidth: 480,
    alignSelf: "center",
  },
  heading: {
    fontSize: 24,
    fontWeight: "700",
    color: C.ink,
    textAlign: "center",
  },
  sub: {
    fontSize: 13,
    color: C.muted,
    textAlign: "center",
    marginTop: 4,
    marginBottom: 20,
  },
  error: {
    color: C.error,
    backgroundColor: "#FDECEA",
    borderRadius: 10,
    padding: 10,
    marginBottom: 12,
    textAlign: "center",
  },
  roleTrack: {
    backgroundColor: "#EFE9D5",
    borderRadius: 18,
    padding: 4,
    marginBottom: 16,
  },
  roleRow: { flexDirection: "row" },
  pill: {
    position: "absolute",
    left: 0,
    top: 0,
    bottom: 0,
    backgroundColor: C.night,
    borderRadius: 14,
  },
  role: { flex: 1, alignItems: "center", paddingVertical: 10, gap: 4 },
  roleText: { fontSize: 12, fontWeight: "600", color: C.muted },
  roleTextOn: { color: C.paper },
  field: { marginBottom: 12 },
  label: { fontSize: 12, fontWeight: "600", color: C.ink, marginBottom: 6 },
  inputWrap: {
    flexDirection: "row",
    alignItems: "center",
    height: 50,
    paddingHorizontal: 14,
    borderWidth: 1.5,
    borderColor: C.line,
    borderRadius: 14,
    backgroundColor: "#FFFFFF",
  },
  inputFocused: { borderColor: C.emerald },
  input: { flex: 1, height: "100%", fontSize: 15, color: C.ink },
  forgot: { alignSelf: "flex-end", marginBottom: 16 },
  link: { fontSize: 13, fontWeight: "600", color: C.emerald },
  linkBtn: { alignSelf: "center", padding: 12, marginTop: 8 },
  button: {
    height: 52,
    borderRadius: 16,
    backgroundColor: C.emerald,
    alignItems: "center",
    justifyContent: "center",
  },
  buttonText: { fontSize: 16, fontWeight: "700", color: C.paper },
  saved: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    padding: 16,
    borderWidth: 1.5,
    borderColor: C.gold,
    borderRadius: 20,
    backgroundColor: "#FFFFFF",
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: C.night,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: { fontSize: 20, fontWeight: "700", color: C.gold },
  savedName: { fontSize: 16, fontWeight: "700", color: C.ink },
  savedMeta: { fontSize: 12, color: C.muted, marginTop: 2 },
});
