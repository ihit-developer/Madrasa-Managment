import React, { useState } from 'react';
import { Alert, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ScreenContainer } from '@/components/common/ScreenContainer';
import { CustomHeader } from '@/components/navigation/CustomHeader';
import { LoadingIndicator } from '@/components/common/LoadingIndicator';
import { ErrorMessage } from '@/components/common/ErrorMessage';
import { StatusBadge } from '@/components/common/StatusBadge';
import { CustomButton } from '@/components/forms/CustomButton';
import { superAdminApi } from '@/services/superAdminApi';
import { ApiError } from '@/services/api';
import { AccountStatus } from '@/types/auth';
import { colors } from '@/constants/colors';
import { radius, spacing } from '@/constants/spacing';
import { typography } from '@/constants/typography';
import { shadows } from '@/theme';
import { goBackOrReplace } from '@/utils/navigation';

export default function TeacherDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const queryClient = useQueryClient();
  const [feedback, setFeedback] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const { data, isLoading, error } = useQuery({
    queryKey: ['super-admin', 'teacher', id],
    queryFn: () => superAdminApi.getTeacherById(id),
    enabled: Boolean(id),
  });

  const teacher = data?.data.teacher;

  const statusMutation = useMutation({
    mutationFn: (status: AccountStatus) => superAdminApi.updateTeacherStatus(id, status),
    onSuccess: (res) => {
      setFeedback(res.message);
      void queryClient.invalidateQueries({ queryKey: ['super-admin', 'teacher', id] });
      void queryClient.invalidateQueries({ queryKey: ['super-admin', 'teachers'] });
      void queryClient.invalidateQueries({ queryKey: ['super-admin', 'overview'] });
    },
  });

  const revokeMutation = useMutation({
    mutationFn: () => superAdminApi.revokeTeacherSessions(id),
    onSuccess: (res) => setFeedback(res.message),
  });

  const deleteMutation = useMutation({
    mutationFn: () => superAdminApi.deleteTeacher(id),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['super-admin', 'teachers'] }),
        queryClient.invalidateQueries({ queryKey: ['super-admin', 'overview'] }),
        queryClient.invalidateQueries({ queryKey: ['super-admin', 'activities'] }),
      ]);
      router.replace('/(super-admin)/teachers');
    },
    onError: (err) => setActionError((err as ApiError).message || 'Could not delete teacher account.'),
  });

  const confirmDelete = () => {
    if (!teacher) return;
    const remove = () => deleteMutation.mutate();
    if (Platform.OS === 'web') {
      if (typeof window !== 'undefined' && window.confirm(`Permanently delete ${teacher.name}'s account? Their teacher login will be removed.`)) remove();
      return;
    }
    Alert.alert(
      'Delete teacher account?',
      `This permanently removes ${teacher.name}'s teacher login and revokes all active sessions.`,
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Delete account', style: 'destructive', onPress: remove },
      ],
    );
  };

  const inviteMutation = useMutation({
    mutationFn: () => superAdminApi.inviteTeacher(id),
    onSuccess: (res) => setFeedback(res.message),
  });

  return (
    <ScreenContainer padded={false}>
      <CustomHeader title="Teacher Details" showBack onBackPress={() => goBackOrReplace('/(super-admin)/teachers')} />
      {isLoading ? (
        <LoadingIndicator message="Loading teacher profile..." />
      ) : error || !teacher ? (
        <View style={styles.pad}>
          <ErrorMessage message="Failed to load teacher profile." />
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.content}>
          {feedback ? (
            <View style={styles.feedbackBox}>
              <Text style={styles.feedbackText}>{feedback}</Text>
            </View>
          ) : null}
          {actionError ? <ErrorMessage message={actionError} /> : null}

          <View style={styles.card}>
            <View style={styles.row}>
              <Text style={styles.name}>{teacher.name}</Text>
              <StatusBadge
                label={teacher.status}
                variant={teacher.status === 'active' ? 'success' : 'error'}
              />
            </View>
            <Text style={styles.meta}>@{teacher.username}</Text>
            {teacher.teacherId ? <Text style={styles.meta}>Teacher ID: {teacher.teacherId}</Text> : null}
            {teacher.email ? <Text style={styles.meta}>Email: {teacher.email}</Text> : null}
            {teacher.phone ? <Text style={styles.meta}>Phone: {teacher.phone}</Text> : null}
            {teacher.qualification ? (
              <Text style={styles.meta}>Qualification: {teacher.qualification}</Text>
            ) : null}
            {teacher.specialization ? (
              <Text style={styles.meta}>Specialization: {teacher.specialization}</Text>
            ) : null}
            {teacher.address ? <Text style={styles.meta}>Address: {teacher.address}</Text> : null}
          </View>

          <View style={styles.actions}>
            <CustomButton
              title="Edit Teacher Details"
              variant="secondary"
              onPress={() => router.push(`/(super-admin)/edit-teacher?id=${id}` as never)}
            />
            <CustomButton
              title={teacher.status === 'active' ? 'Deactivate Account' : 'Activate Account'}
              variant={teacher.status === 'active' ? 'outline' : 'primary'}
              loading={statusMutation.isPending}
              onPress={() =>
                statusMutation.mutate(teacher.status === 'active' ? 'inactive' : 'active')
              }
            />
            {teacher.status !== 'suspended' ? (
              <CustomButton
                title="Suspend Account"
                variant="outline"
                loading={statusMutation.isPending}
                onPress={() => statusMutation.mutate('suspended')}
              />
            ) : null}
            <CustomButton
              title="Send Onboarding Invite"
              variant="secondary"
              loading={inviteMutation.isPending}
              onPress={() => inviteMutation.mutate()}
            />
            <CustomButton
              title="Revoke All Active Sessions"
              variant="outline"
              loading={revokeMutation.isPending}
              onPress={() => revokeMutation.mutate()}
            />
            <CustomButton
              title="Delete Teacher Account"
              variant="outline"
              loading={deleteMutation.isPending}
              style={styles.deleteBtn}
              onPress={confirmDelete}
            />
          </View>
        </ScrollView>
      )}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  pad: { padding: spacing.lg },
  content: { padding: spacing.lg, gap: spacing.lg, paddingBottom: spacing['3xl'] },
  feedbackBox: {
    backgroundColor: colors.primaryLight,
    borderRadius: radius.md,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.primary,
  },
  feedbackText: { ...typography.bodySmall, color: colors.primaryDark, fontWeight: '600' },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    padding: spacing.xl,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadows.sm,
  },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.xs },
  name: { ...typography.h2, color: colors.textPrimary, flex: 1, marginRight: spacing.sm },
  meta: { ...typography.bodySmall, color: colors.textSecondary, marginTop: spacing.xs },
  actions: { gap: spacing.md },
  deleteBtn: { borderColor: colors.error },
});
