import React, { useState } from 'react';
import { FlatList, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { router } from 'expo-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Megaphone } from 'lucide-react-native';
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
      <CustomHeader title="Announcements" subtitle="Publish updates for your students" showBack onBackPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} />

      <View style={styles.formCard}>
        <View style={styles.formHeading}>
          <View style={styles.formIcon}>
            <Megaphone size={20} color={colors.primaryDark} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.formTitle}>Create an announcement</Text>
            <Text style={styles.formHint}>Published updates appear in student accounts automatically.</Text>
          </View>
        </View>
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
                {p.charAt(0).toUpperCase() + p.slice(1)}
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
            <View
              style={[
                styles.card,
                item.priority === 'urgent' && { borderLeftColor: colors.error },
                item.priority === 'important' && { borderLeftColor: colors.warning },
              ]}
            >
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

const surface = {
  backgroundColor: colors.surface,
  borderRadius: radius.lg,
  borderWidth: StyleSheet.hairlineWidth,
  borderColor: colors.border,
  ...shadows.sm,
} as const;

const styles = StyleSheet.create({
  formCard: {
    ...surface,
    margin: spacing.lg,
    marginBottom: 0,
    padding: spacing.lg,
    borderTopWidth: 4,
    borderTopColor: colors.primaryDark,
  },
  formHeading: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, marginBottom: spacing.md },
  formIcon: {
    width: 40,
    height: 44,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    borderBottomLeftRadius: 5,
    borderBottomRightRadius: 5,
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  formTitle: { ...typography.h3, color: colors.textPrimary },
  formHint: { ...typography.caption, color: colors.textSecondary, marginTop: 3 },
  chipRow: {
    flexDirection: 'row',
    gap: 4,
    padding: 4,
    marginBottom: spacing.md,
    borderRadius: radius.md,
    backgroundColor: colors.background,
  },
  chip: { flex: 1, alignItems: 'center', paddingVertical: 9, borderRadius: radius.md },
  chipActive: { backgroundColor: colors.primaryDark },
  chipText: { ...typography.caption, color: colors.textSecondary, fontWeight: '700' },
  chipTextActive: { color: colors.textInverse },
  success: { ...typography.bodySmall, color: colors.success, fontWeight: '600', marginBottom: spacing.sm },
  pad: { padding: spacing.lg },
  list: { padding: spacing.lg, gap: spacing.md, paddingBottom: spacing['3xl'] },
  card: { ...surface, padding: spacing.lg, borderLeftWidth: 4, borderLeftColor: colors.primary },
  row: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm },
  name: { ...typography.h3, color: colors.textPrimary, flex: 1 },
  desc: { ...typography.bodySmall, color: colors.textPrimary, marginTop: spacing.sm, lineHeight: 21 },
  meta: {
    ...typography.caption,
    color: colors.textSecondary,
    marginTop: spacing.md,
    paddingTop: spacing.sm,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },
});