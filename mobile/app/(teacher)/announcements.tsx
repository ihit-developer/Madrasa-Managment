import React, { useState } from 'react';
import { FlatList, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { router } from 'expo-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ScreenContainer } from '@/components/common/ScreenContainer';
import { CustomHeader } from '@/components/navigation/CustomHeader';
import { LoadingIndicator } from '@/components/common/LoadingIndicator';
import { EmptyState } from '@/components/common/EmptyState';
import { ErrorMessage } from '@/components/common/ErrorMessage';
import { StatusBadge } from '@/components/common/StatusBadge';
import { CustomInput } from '@/components/forms/CustomInput';
import { CustomButton } from '@/components/forms/CustomButton';
import { announcementApi, AnnouncementPriority } from '@/services/announcementApi';
import { ApiError } from '@/services/api';
import { colors } from '@/constants/colors';
import { radius, spacing } from '@/constants/spacing';
import { typography } from '@/constants/typography';
import { shadows } from '@/theme';

export default function TeacherAnnouncementsScreen() {
  const queryClient = useQueryClient();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState<AnnouncementPriority>('normal');
  const [message, setMessage] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const { data, isLoading, error, refetch, isRefetching } = useQuery({
    queryKey: ['teacher', 'announcements'],
    queryFn: announcementApi.list,
    refetchInterval: 10_000,
  });

  const createMutation = useMutation({
    mutationFn: announcementApi.create,
    onSuccess: (res) => {
      setMessage(res.message);
      setFormError(null);
      setTitle('');
      setDescription('');
      void queryClient.invalidateQueries({ queryKey: ['teacher', 'announcements'] });
    },
    onError: (err) => setFormError((err as ApiError).message || 'Failed to publish announcement.'),
  });

  const handlePublish = () => {
    setMessage(null);
    setFormError(null);
    if (!title.trim() || !description.trim()) {
      setFormError('Title and description are required.');
      return;
    }
    createMutation.mutate({
      title: title.trim(),
      description: description.trim(),
      priority,
      publishNow: true,
    });
  };

  return (
    <ScreenContainer padded={false}>
      <CustomHeader title="Announcements" subtitle="Publish updates for your students" showBack onBackPress={() => router.back()} />

      <View style={styles.formCard}>
        <Text style={styles.formTitle}>Create an announcement</Text>
        <Text style={styles.formHint}>Published updates appear in student accounts automatically.</Text>
        {formError ? <ErrorMessage message={formError} /> : null}
        {message ? <Text style={styles.success}>{message}</Text> : null}

        <CustomInput placeholder="Announcement title" value={title} onChangeText={setTitle} />
        <CustomInput
          placeholder="Message details..."
          value={description}
          onChangeText={setDescription}
          multiline
          style={{ height: 76, textAlignVertical: 'top', paddingTop: 10 }}
        />

        <View style={styles.chipRow}>
          {(['normal', 'important', 'urgent'] as const).map((p) => (
            <TouchableOpacity
              key={p}
              onPress={() => setPriority(p)}
              style={[styles.chip, priority === p && styles.chipActive]}
            >
              <Text style={[styles.chipText, priority === p && styles.chipTextActive]}>
                {p.toUpperCase()}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <CustomButton title="Publish & Notify Students" loading={createMutation.isPending} onPress={handlePublish} />
      </View>

      {isLoading ? (
        <LoadingIndicator message="Loading announcements..." />
      ) : error ? (
        <View style={styles.pad}>
          <ErrorMessage message="Failed to load announcements." />
        </View>
      ) : (
        <FlatList
          data={data?.data.announcements ?? []}
          keyExtractor={(item) => item._id}
          refreshing={isRefetching}
          onRefresh={() => {
            void refetch();
          }}
          contentContainerStyle={styles.list}
          ListEmptyComponent={
            <EmptyState
              title="No announcements yet"
              description="Published announcements will appear here and notify active students."
            />
          }
          renderItem={({ item }) => (
            <View style={styles.card}>
              <View style={styles.row}>
          <Text style={styles.name}>{item.title}</Text>
                <StatusBadge
                  label={item.priority}
                  variant={item.priority === 'urgent' ? 'error' : item.priority === 'important' ? 'warning' : 'neutral'}
                />
              </View>
              <Text style={styles.desc}>{item.description}</Text>
              <Text style={styles.meta}>
                By {item.createdByName} • {new Date(item.createdAt).toLocaleDateString()}
              </Text>
            </View>
          )}
        />
      )}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  formCard: {
    margin: spacing.lg,
    marginBottom: 0,
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadows.sm,
  },
  formTitle: { ...typography.h3, color: colors.textPrimary },
  formHint: { ...typography.caption, color: colors.textSecondary, marginTop: 3, marginBottom: spacing.md },
  chipRow: { flexDirection: 'row', gap: spacing.xs, marginBottom: spacing.sm },
  chip: {
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: radius.full,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
  },
  chipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipText: { ...typography.caption, color: colors.textSecondary, fontWeight: '600' },
  chipTextActive: { color: colors.textInverse },
  success: { ...typography.bodySmall, color: colors.success, fontWeight: '600', marginBottom: spacing.xs },
  pad: { padding: spacing.lg },
  list: { padding: spacing.lg, gap: spacing.md, paddingBottom: spacing['3xl'] },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadows.sm,
  },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: spacing.sm },
  name: { ...typography.h3, color: colors.textPrimary, flex: 1, marginRight: spacing.sm },
  desc: { ...typography.bodySmall, color: colors.textPrimary, marginTop: spacing.xs },
  meta: { ...typography.caption, color: colors.textSecondary, marginTop: spacing.xs },
});
