import React, { useState } from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { BookOpen, Layers3 } from 'lucide-react-native';
import { ScreenContainer } from '@/components/common/ScreenContainer';
import { CustomHeader } from '@/components/navigation/CustomHeader';
import { LoadingIndicator } from '@/components/common/LoadingIndicator';
import { EmptyState } from '@/components/common/EmptyState';
import { ErrorMessage } from '@/components/common/ErrorMessage';
import { StatusBadge } from '@/components/common/StatusBadge';
import { CustomInput } from '@/components/forms/CustomInput';
import { CustomButton } from '@/components/forms/CustomButton';
import { classApi } from '@/services/classApi';
import { ApiError } from '@/services/api';
import { colors } from '@/constants/colors';
import { radius, spacing } from '@/constants/spacing';
import { typography } from '@/constants/typography';
import { shadows } from '@/theme';

export default function TeacherClassesScreen() {
  const queryClient = useQueryClient();
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  const { data, isLoading, error, refetch, isRefetching } = useQuery({
    queryKey: ['teacher', 'classes'],
    queryFn: classApi.listClasses,
  });
  const classes = data?.data.classes ?? [];
  const activeCount = classes.filter((item) => item.status === 'active').length;

  const createMutation = useMutation({
    mutationFn: classApi.createClass,
    onSuccess: () => {
      setName('');
      setCode('');
      setFormError(null);
      void queryClient.invalidateQueries({ queryKey: ['teacher', 'classes'] });
    },
    onError: (err) => setFormError((err as ApiError).message || 'Failed to create class.'),
  });

  const statusMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: 'active' | 'inactive' }) =>
      classApi.updateClassStatus(id, status),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['teacher', 'classes'] });
    },
  });

  const handleCreate = () => {
    setFormError(null);
    if (!name.trim() || !code.trim()) {
      setFormError('Class name and code are required.');
      return;
    }
    createMutation.mutate({ name: name.trim(), code: code.trim().toUpperCase() });
  };

  return (
    <ScreenContainer padded={false}>
      <CustomHeader title="Classes & Sections" subtitle="Organize your learning groups" showBack onBackPress={() => router.back()} />

      <View style={styles.overview}>
        <View style={styles.overviewIcon}><Layers3 size={21} color={colors.primaryDark} /></View>
        <View style={styles.overviewCopy}>
          <Text style={styles.overviewTitle}>Class overview</Text>
          <Text style={styles.overviewHint}>Programs and sections</Text>
        </View>
        <View style={styles.metric}>
          <Text style={styles.metricValue}>{classes.length}</Text>
          <Text style={styles.metricLabel}>total</Text>
        </View>
        <View style={styles.metricDivider} />
        <View style={styles.metric}>
          <Text style={[styles.metricValue, styles.activeValue]}>{activeCount}</Text>
          <Text style={styles.metricLabel}>active</Text>
        </View>
      </View>

      <View style={styles.formCard}>
        <View style={styles.formHeading}>
          <View style={styles.formIcon}><BookOpen size={19} color={colors.primaryDark} /></View>
          <View style={styles.formCopy}>
            <Text style={styles.formTitle}>Create a class</Text>
            <Text style={styles.formHint}>Add a program or section to your directory</Text>
          </View>
        </View>
        {formError ? <ErrorMessage message={formError} /> : null}
        <CustomInput label="Class name" placeholder="For example, Hifz A" value={name} onChangeText={setName} />
        <CustomInput label="Class code" placeholder="For example, HIF-A" autoCapitalize="characters" value={code} onChangeText={setCode} />
        <CustomButton title="Create class" loading={createMutation.isPending} onPress={handleCreate} style={styles.createButton} />
      </View>

      {isLoading ? (
        <LoadingIndicator message="Loading classes..." />
      ) : error ? (
        <View style={styles.pad}>
          <ErrorMessage message="Failed to load classes." />
        </View>
      ) : (
        <FlatList
          data={classes}
          keyExtractor={(item) => item._id}
          refreshing={isRefetching}
          onRefresh={() => {
            void refetch();
          }}
          contentContainerStyle={styles.list}
          ListEmptyComponent={
            <EmptyState
              title="No classes yet"
              description="Create your first class above to organize students into sections."
            />
          }
          renderItem={({ item }) => (
            <View style={styles.card}>
              <View style={styles.row}>
                <View style={styles.classIcon}>
                  <BookOpen size={19} color={colors.primaryDark} />
                </View>
                <View style={styles.classCopy}>
                  <Text style={styles.name}>{item.name}</Text>
                  <Text style={styles.meta}>
                    {item.code} • Year {item.academicYear}
                  </Text>
                </View>
                <StatusBadge
                  label={item.status}
                  variant={item.status === 'active' ? 'success' : 'error'}
                />
              </View>
              <View style={styles.actions}>
                <CustomButton
                  title={item.status === 'active' ? 'Deactivate class' : 'Activate class'}
                  variant="outline"
                  fullWidth={false}
                  style={{ height: 36 }}
                  onPress={() =>
                    statusMutation.mutate({
                      id: item._id,
                      status: item.status === 'active' ? 'inactive' : 'active',
                    })
                  }
                />
              </View>
            </View>
          )}
        />
      )}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  overview: {
    flexDirection: 'row', alignItems: 'center', marginHorizontal: spacing.lg,
    marginTop: spacing.md, padding: spacing.md, borderRadius: radius.xl,
    backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, ...shadows.sm,
  },
  overviewIcon: { width: 42, height: 42, borderRadius: radius.lg, backgroundColor: colors.primaryLight, alignItems: 'center', justifyContent: 'center', marginRight: spacing.sm },
  overviewCopy: { flex: 1, minWidth: 68 },
  overviewTitle: { ...typography.bodySmall, color: colors.textPrimary, fontWeight: '700' },
  overviewHint: { ...typography.caption, color: colors.textSecondary, marginTop: 2 },
  metric: { minWidth: 34, alignItems: 'center' },
  metricValue: { ...typography.h3, color: colors.textPrimary },
  activeValue: { color: colors.success },
  metricLabel: { ...typography.caption, color: colors.textSecondary, fontSize: 10 },
  metricDivider: { width: 1, height: 30, backgroundColor: colors.border, marginHorizontal: spacing.sm },
  formCard: {
    marginHorizontal: spacing.lg,
    marginTop: spacing.md,
    marginBottom: 0,
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadows.sm,
  },
  formHeading: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginBottom: spacing.md },
  formIcon: { width: 38, height: 38, borderRadius: radius.md, backgroundColor: colors.primaryLight, alignItems: 'center', justifyContent: 'center' },
  formCopy: { flex: 1 },
  formTitle: { ...typography.h3, color: colors.textPrimary },
  formHint: { ...typography.caption, color: colors.textSecondary, marginTop: 2 },
  createButton: { borderRadius: radius.lg },
  pad: { padding: spacing.lg },
  list: { padding: spacing.lg, paddingTop: spacing.md, gap: spacing.md, paddingBottom: spacing['3xl'] },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadows.sm,
  },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: spacing.sm },
  classIcon: { width: 40, height: 40, borderRadius: radius.md, backgroundColor: colors.primaryLight, alignItems: 'center', justifyContent: 'center' },
  classCopy: { flex: 1, minWidth: 0 },
  name: { ...typography.h3, color: colors.textPrimary },
  meta: { ...typography.bodySmall, color: colors.textSecondary, marginTop: 2 },
  actions: { flexDirection: 'row', justifyContent: 'flex-end', marginTop: spacing.md },
});
