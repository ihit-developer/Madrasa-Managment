import { useState } from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';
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
import { timetableApi } from '@/services/timetableApi';
import { ApiError } from '@/services/api';
import { colors } from '@/constants/colors';
import { radius, spacing } from '@/constants/spacing';
import { typography } from '@/constants/typography';
import { shadows } from '@/theme';

export default function TeacherTimetableScreen() {
  const queryClient = useQueryClient();
  const [title, setTitle] = useState('');
  const [className, setClassName] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  const { data, isLoading, error, refetch, isRefetching } = useQuery({
    queryKey: ['teacher', 'timetable'],
    queryFn: timetableApi.list,
  });

  const createMutation = useMutation({
    mutationFn: timetableApi.create,
    onSuccess: () => {
      setTitle('');
      setClassName('');
      setFormError(null);
      void queryClient.invalidateQueries({ queryKey: ['teacher', 'timetable'] });
    },
    onError: (err) => setFormError((err as ApiError).message || 'Failed to create timetable.'),
  });

  const publishMutation = useMutation({
    mutationFn: (id: string) => timetableApi.publish(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['teacher', 'timetable'] });
    },
    onError: (err) => setFormError((err as ApiError).message || 'Failed to publish timetable.'),
  });

  const handleCreate = () => {
    setFormError(null);
    if (!title.trim()) {
      setFormError('Timetable title is required.');
      return;
    }
    createMutation.mutate({ title: title.trim(), className: className.trim() || undefined });
  };

  return (
    <ScreenContainer padded={false}>
      <CustomHeader title="Timetable & Schedules" showBack onBackPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} />

      <View style={styles.formCard}>
        <Text style={styles.formTitle}>Create Weekly Timetable</Text>
        {formError ? <ErrorMessage message={formError} /> : null}
        <CustomInput placeholder="Timetable Title (e.g. Hifz Morning)" value={title} onChangeText={setTitle} />
        <CustomInput placeholder="Class Name (optional)" value={className} onChangeText={setClassName} />
        <CustomButton title="Create Draft Timetable" loading={createMutation.isPending} onPress={handleCreate} />
      </View>

      {isLoading ? (
        <LoadingIndicator message="Loading timetables..." />
      ) : error ? (
        <View style={styles.pad}>
          <ErrorMessage message="Failed to load timetables." />
        </View>
      ) : (
        <FlatList
          data={data?.data.timetables ?? []}
          keyExtractor={(item) => item._id}
          refreshing={isRefetching}
          onRefresh={() => {
            void refetch();
          }}
          contentContainerStyle={styles.list}
          ListEmptyComponent={
            <EmptyState
              title="No timetables created"
              description="Create a draft timetable above to start scheduling classes."
            />
          }
          renderItem={({ item }) => (
            <View style={styles.card}>
              <View style={styles.row}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.name}>{item.title}</Text>
                  <Text style={styles.meta}>
                    {item.className ? `${item.className} • ` : ''}
                    {item.entries.length} scheduled slot(s)
                  </Text>
                </View>
                <StatusBadge
                  label={item.status}
                  variant={item.status === 'published' ? 'success' : 'warning'}
                />
              </View>
              {item.status === 'draft' ? (
                <View style={styles.actions}>
                  <CustomButton
                    title="Publish"
                    fullWidth={false}
                    style={{ height: 36 }}
                    onPress={() => publishMutation.mutate(item._id)}
                  />
                </View>
              ) : null}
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
    borderRadius: radius.lg,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadows.sm,
  },
  formTitle: { ...typography.h3, color: colors.textPrimary, marginBottom: spacing.sm },
  pad: { padding: spacing.lg },
  list: { padding: spacing.lg, gap: spacing.md },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadows.sm,
  },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  name: { ...typography.h3, color: colors.textPrimary },
  meta: { ...typography.bodySmall, color: colors.textSecondary, marginTop: 2 },
  actions: { flexDirection: 'row', justifyContent: 'flex-end', marginTop: spacing.md },
});
