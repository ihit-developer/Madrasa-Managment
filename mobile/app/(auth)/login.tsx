import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import {
  BookOpen,
  Check,
  Eye,
  EyeOff,
  GraduationCap,
  ShieldCheck,
} from 'lucide-react-native';
import { colors } from '@/constants/colors';
import { radius, spacing } from '@/constants/spacing';
import { typography } from '@/constants/typography';
import { useAuthStore } from '@/store/authStore';
import { ApiError } from '@/services/api';
import { UserRole } from '@/types/auth';
import { tokenStorage } from '@/utils/tokenStorage';

interface RoleOption {
  key: UserRole;
  label: string;
  icon: React.ComponentType<{ size?: number; color?: string }>;
}

const ROLE_OPTIONS: RoleOption[] = [
  { key: 'super_admin', label: 'Admin', icon: ShieldCheck },
  { key: 'teacher', label: 'Teacher', icon: GraduationCap },
  { key: 'student', label: 'Student', icon: BookOpen },
];

export default function LoginScreen() {
  const { height } = useWindowDimensions();
  const isCompact = height < 720;

  const login = useAuthStore((s) => s.login);
  const logout = useAuthStore((s) => s.logout);

  const [selectedRole, setSelectedRole] = useState<UserRole | null>(null);
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedAccount, setSavedAccount] = useState<{
    identifier: string;
    password: string;
    role: UserRole;
    name: string;
  } | null>(null);

  useEffect(() => {
    void tokenStorage.getLastLogin().then((saved) => {
      if (
        saved &&
        (saved.role === 'super_admin' || saved.role === 'teacher' || saved.role === 'student')
      ) {
        setSavedAccount({ ...saved, role: saved.role });
        setIdentifier(saved.identifier);
        setSelectedRole(saved.role);
      }
    });
  }, []);

  const handleQuickLogin = async () => {
    if (!savedAccount) return;
    setError(null);
    setLoading(true);
    try {
      const user = await login(savedAccount.identifier, savedAccount.password);
      if (user.role === 'super_admin') {
        router.replace('/(super-admin)');
      } else if (user.role === 'teacher') {
        router.replace('/(teacher)');
      } else {
        router.replace('/(student)');
      }
    } catch (err) {
      const apiErr = err as ApiError;
      setError(apiErr.message || 'Quick login failed. Please sign in manually.');
      await tokenStorage.clearLastLogin();
      setSavedAccount(null);
    } finally {
      setLoading(false);
    }
  };

  const handleRemoveSaved = async () => {
    await tokenStorage.clearLastLogin();
    setSavedAccount(null);
    setIdentifier('');
    setPassword('');
    setSelectedRole(null);
  };

  const activeRoleMeta = ROLE_OPTIONS.find((r) => r.key === selectedRole);

  const handleLogin = async () => {
    setError(null);
    if (!selectedRole) {
      setError('Select your account type first.');
      return;
    }
    if (!identifier.trim()) {
      setError('Enter your email, username, or phone.');
      return;
    }
    if (!password) {
      setError('Enter your password.');
      return;
    }

    setLoading(true);
    try {
      const user = await login(identifier.trim(), password);

      if (user.role !== selectedRole) {
        await logout();
        setError('Invalid credentials for the selected role.');
        return;
      }

      // Save quick-login account on this device (persists after logout)
      await tokenStorage.saveLastLogin({
        identifier: identifier.trim(),
        password,
        role: user.role,
        name: user.name,
      });

      if (user.role === 'super_admin') {
        router.replace('/(super-admin)');
      } else if (user.role === 'teacher') {
        router.replace('/(teacher)');
      } else {
        router.replace('/(student)');
      }
    } catch (err) {
      const apiErr = err as ApiError;
      setError(apiErr.message || 'Unable to sign in. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.root} edges={['top', 'bottom', 'left', 'right']}>
      {/* Decorative translucent circles */}
      <View style={[styles.circle, styles.circleTopRight]} />
      <View style={[styles.circle, styles.circleBottomLeft]} />

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.center}
      >
        {/* Compact Brand Header */}
        <View style={[styles.brand, isCompact && { marginBottom: spacing.md }]}>
          <View style={styles.logoMark}>
            <BookOpen size={24} color={colors.secondary} strokeWidth={2} />
          </View>
          <Text style={styles.brandName}>Madrasa Management</Text>
          <Text style={styles.brandSub}>Smart Madrasa Management</Text>
        </View>

        {/* Glass Card */}
        <View style={[styles.glassCard, isCompact && { padding: spacing.lg }]}>
          <Text style={styles.heading}>Welcome Back</Text>

          {savedAccount ? (
            <View style={{ marginTop: spacing.md, gap: spacing.sm }}>
              <Text style={styles.subheading}>Tap your saved account to continue</Text>
              {error ? (
                <View style={styles.errorBox}>
                  <Text style={styles.errorText}>{error}</Text>
                </View>
              ) : null}
              <TouchableOpacity
                activeOpacity={0.85}
                disabled={loading}
                onPress={handleQuickLogin}
                style={styles.savedCard}
              >
                <View style={styles.savedAvatar}>
                  <Text style={styles.savedAvatarText}>
                    {(savedAccount.name || 'U').charAt(0).toUpperCase()}
                  </Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.savedName} numberOfLines={1}>
                    {savedAccount.name}
                  </Text>
                  <Text style={styles.savedMeta} numberOfLines={1}>
                    {savedAccount.identifier} •{' '}
                    {savedAccount.role === 'super_admin'
                      ? 'Admin'
                      : savedAccount.role === 'teacher'
                        ? 'Teacher'
                        : 'Student'}
                  </Text>
                </View>
                {loading ? (
                  <ActivityIndicator size="small" color={colors.secondary} />
                ) : (
                  <Check size={18} color={colors.secondary} />
                )}
              </TouchableOpacity>
              <TouchableOpacity onPress={handleRemoveSaved} style={styles.switchBtn}>
                <Text style={styles.forgotText}>Use another account</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <>
              <Text style={styles.subheading}>Choose your account type</Text>

          {/* Horizontal Role Selector */}
          <View style={styles.roleRow}>
            {ROLE_OPTIONS.map((role) => {
              const Icon = role.icon;
              const isSelected = selectedRole === role.key;

              return (
                <TouchableOpacity
                  key={role.key}
                  activeOpacity={0.8}
                  onPress={() => {
                    setSelectedRole(role.key);
                    setError(null);
                  }}
                  style={[styles.roleChip, isSelected && styles.roleChipSelected]}
                >
                  {isSelected ? (
                    <View style={styles.checkBadge}>
                      <Check size={10} color={colors.primaryDark} strokeWidth={3} />
                    </View>
                  ) : null}
                  <Icon
                    size={18}
                    color={isSelected ? colors.secondary : colors.primaryLight}
                  />
                  <Text style={[styles.roleLabel, isSelected && styles.roleLabelSelected]}>
                    {role.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <Text style={styles.formHeading}>
            {activeRoleMeta ? `${activeRoleMeta.label} Login` : 'Account Login'}
          </Text>

          {error ? (
            <View style={styles.errorBox}>
              <Text style={styles.errorText}>{error}</Text>
            </View>
          ) : null}

          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Email or Username</Text>
            <TextInput
              placeholder="Enter email or username"
              placeholderTextColor="rgba(220,252,231,0.55)"
              autoCapitalize="none"
              autoCorrect={false}
              value={identifier}
              onChangeText={setIdentifier}
              style={styles.input}
            />
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Password</Text>
            <View style={styles.passwordWrap}>
              <TextInput
                placeholder="Enter password"
                placeholderTextColor="rgba(220,252,231,0.55)"
                secureTextEntry={!showPassword}
                value={password}
                onChangeText={setPassword}
                style={[styles.input, { paddingRight: 44 }]}
              />
              <TouchableOpacity
                onPress={() => setShowPassword((prev) => !prev)}
                style={styles.eyeBtn}
                hitSlop={8}
              >
                {showPassword ? (
                  <EyeOff size={18} color={colors.primaryLight} />
                ) : (
                  <Eye size={18} color={colors.primaryLight} />
                )}
              </TouchableOpacity>
            </View>
          </View>

          <TouchableOpacity
            onPress={() => router.push('/(auth)/forgot-password')}
            style={styles.forgotBtn}
          >
            <Text style={styles.forgotText}>Forgot Password?</Text>
          </TouchableOpacity>

          <TouchableOpacity
            activeOpacity={0.85}
            disabled={loading}
            onPress={handleLogin}
            style={[styles.loginBtn, loading && { opacity: 0.7 }]}
          >
            {loading ? (
              <View style={styles.loadingRow}>
                <ActivityIndicator size="small" color={colors.primaryDark} />
                <Text style={styles.loginBtnText}>Signing in...</Text>
              </View>
            ) : (
              <Text style={styles.loginBtnText}>
                {activeRoleMeta ? `Login as ${activeRoleMeta.label}` : 'Sign In'}
              </Text>
            )}
          </TouchableOpacity>
            </>
          )}
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.primaryDark,
    overflow: 'hidden',
  },
  circle: {
    position: 'absolute',
    borderRadius: 9999,
    backgroundColor: 'rgba(22, 101, 52, 0.55)',
  },
  circleTopRight: {
    width: 240,
    height: 240,
    top: -60,
    right: -70,
  },
  circleBottomLeft: {
    width: 280,
    height: 280,
    bottom: -90,
    left: -80,
    backgroundColor: 'rgba(212, 175, 55, 0.14)',
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
  },
  brand: {
    alignItems: 'center',
    marginBottom: spacing.xl,
  },
  logoMark: {
    width: 48,
    height: 48,
    borderRadius: radius.full,
    backgroundColor: 'rgba(255,255,255,0.12)',
    borderWidth: 1.5,
    borderColor: colors.secondary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.sm,
  },
  brandName: {
    ...typography.h2,
    color: colors.textInverse,
  },
  brandSub: {
    ...typography.caption,
    color: colors.primaryLight,
    opacity: 0.85,
  },
  glassCard: {
    backgroundColor: 'rgba(255,255,255,0.14)',
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.25)',
    padding: spacing.xl,
    width: '100%',
    maxWidth: 420,
    alignSelf: 'center',
  },
  heading: {
    ...typography.h2,
    color: colors.textInverse,
    textAlign: 'center',
  },
  subheading: {
    ...typography.caption,
    color: colors.primaryLight,
    textAlign: 'center',
    marginTop: 2,
    marginBottom: spacing.md,
  },
  roleRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginBottom: spacing.lg,
  },
  roleChip: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.sm + 2,
    borderRadius: radius.md,
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
    gap: 4,
    position: 'relative',
  },
  roleChipSelected: {
    backgroundColor: 'rgba(220,252,231,0.22)',
    borderColor: colors.secondary,
  },
  checkBadge: {
    position: 'absolute',
    top: 5,
    right: 5,
    width: 15,
    height: 15,
    borderRadius: radius.full,
    backgroundColor: colors.secondary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  roleLabel: {
    ...typography.caption,
    color: colors.primaryLight,
    fontWeight: '600',
  },
  roleLabelSelected: {
    color: colors.textInverse,
  },
  formHeading: {
    ...typography.bodySmall,
    fontWeight: '700',
    color: colors.textInverse,
    marginBottom: spacing.sm,
  },
  errorBox: {
    backgroundColor: 'rgba(220, 38, 38, 0.25)',
    borderWidth: 1,
    borderColor: 'rgba(254, 202, 202, 0.5)',
    borderRadius: radius.md,
    paddingHorizontal: spacing.sm,
    paddingVertical: 6,
    marginBottom: spacing.sm,
  },
  errorText: {
    ...typography.caption,
    color: '#FEE2E2',
  },
  inputGroup: {
    marginBottom: spacing.sm + 2,
  },
  inputLabel: {
    ...typography.caption,
    color: colors.primaryLight,
    marginBottom: 4,
    fontWeight: '600',
  },
  input: {
    height: 44,
    borderRadius: radius.md,
    backgroundColor: 'rgba(255,255,255,0.12)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.25)',
    paddingHorizontal: spacing.md,
    color: colors.textInverse,
    ...typography.bodySmall,
  },
  passwordWrap: {
    position: 'relative',
  },
  eyeBtn: {
    position: 'absolute',
    right: spacing.md,
    top: 13,
  },
  forgotBtn: {
    alignSelf: 'flex-end',
    marginBottom: spacing.md,
  },
  forgotText: {
    ...typography.caption,
    color: colors.secondary,
    fontWeight: '600',
  },
  loginBtn: {
    height: 46,
    borderRadius: radius.md,
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  loginBtnText: {
    ...typography.button,
    color: colors.primaryDark,
  },
  savedCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: 'rgba(220,252,231,0.18)',
    borderWidth: 1,
    borderColor: colors.secondary,
    borderRadius: radius.lg,
    padding: spacing.md,
  },
  savedAvatar: {
    width: 44,
    height: 44,
    borderRadius: radius.full,
    backgroundColor: colors.primary,
    borderWidth: 1.5,
    borderColor: colors.secondary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  savedAvatarText: {
    ...typography.h3,
    color: colors.textInverse,
  },
  savedName: {
    ...typography.body,
    fontWeight: '700',
    color: colors.textInverse,
  },
  savedMeta: {
    ...typography.caption,
    color: colors.primaryLight,
    marginTop: 2,
  },
  switchBtn: {
    alignSelf: 'center',
    marginTop: spacing.xs,
    paddingVertical: 4,
  },
});
