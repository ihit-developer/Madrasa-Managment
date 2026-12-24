import React, { useMemo, useState } from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { ScreenContainer } from '@/components/common/ScreenContainer';
import { CustomHeader } from '@/components/navigation/CustomHeader';
import { LoadingIndicator } from '@/components/common/LoadingIndicator';
import { EmptyState } from '@/components/common/EmptyState';
import { ErrorMessage } from '@/components/common/ErrorMessage';
import { StatusBadge } from '@/components/common/StatusBadge';
import { CustomInput } from '@/components/forms/CustomInput';
import { superAdminApi } from '@/services/superAdminApi';
import { colors } from '@/constants/colors';
import { radius, spacing } from '@/constants/spacing';
import { typography } from '@/constants/typography';
import { shadows } from '@/theme';
import { goBackOrReplace } from '@/utils/navigation';

interface RealStudentRow {
  id: string;
  name?: string;
  fullName?: string;
  fatherName?: string;
  admissionNumber?: string;
  academicProgram?: string;
  classSection?: string;
  guardianPhone?: string;
  username?: string;
  status: string;
  hasLogin?: boolean;
}

export default function StudentsReadOnlyScreen() {
  const [search, setSearch] = useState('');
  const { data, isLoading, error, refetch, isRefetching } = useQuery({
    queryKey: ['super-admin', 'students'],
    queryFn: superAdminApi.getStudents,
  });

  const filtered = useMemo(() => {
    const list = (data?.data.students ?? []) as RealStudentRow[];
    const q = search.trim().toLowerCase();
    if (!q) return list;
    return list.filter(
      (s) =>
        (s.fullName ?? s.name ?? '').toLowerCase().includes(q) ||
        (s.admissionNumber ?? s.username ?? '').toLowerCase().includes(q) ||
        (s.fatherName ?? '').toLowerCase().includes(q) ||
        (s.guardianPhone ?? '').toLowerCase().includes(q),
    );
  }, [data, search]);

  return (
    <ScreenContainer padded={false}>
      <CustomHeader
        title="Student Overview"
        subtitle={`${filtered.length} student(s) • Read-Only`}
        showBack
        onBackPress={() => goBackOrReplace('/(super-admin)')}
      />
      <View style={styles.searchWrap}>
        <CustomInput
          placeholder="Search name, admission #, father, phone..."
          value={search}
          onChangeText={setSearch}
          style={{ marginBottom: 0 }}
        />
      </View>
      {isLoading ? (
        <LoadingIndicator message="Loading students..." />
      ) : error ? (
        <View style={styles.pad}>
          <ErrorMessage message="Failed to load student overview." />
        </View>
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={(item) => item.id}
          refreshing={isRefetching}
          onRefresh={() => {
            void refetch();
          }}
          contentContainerStyle={styles.list}
          ListEmptyComponent={
            <EmptyState
              title="No students registered yet"
              description="Students registered by teachers will appear here in real time."
            />
          }
          renderItem={({ item }) => (
            <View style={styles.card}>
              <View style={styles.row}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.name}>{item.fullName ?? item.name}</Text>
                  <Text style={styles.meta}>
                    {item.admissionNumber ?? item.username}
                    {item.fatherName ? ` • S/O ${item.fatherName}` : ''}
                  </Text>
                </View>
                <StatusBadge
                  label={item.status}
                  variant={item.status === 'active' ? 'success' : 'error'}
                />
              </View>
              <View style={styles.footerRow}>
                <Text style={styles.meta}>
                  {(item.academicProgram ?? 'student').toUpperCase()}
                  {item.classSection ? ` • ${item.classSection}` : ''}
                </Text>
                <StatusBadge
                  label={item.hasLogin ? 'Login Active' : 'No Login'}
                  variant={item.hasLogin ? 'success' : 'warning'}
                />
              </View>
              {item.guardianPhone ? (
                <Text style={styles.meta}>Guardian: {item.guardianPhone}</Text>
              ) : null}
            </View>
          )}
        />
      )}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  searchWrap: { padding: spacing.lg, paddingBottom: 0 },
  pad: { padding: spacing.lg },
  list: { padding: spacing.lg, gap: spacing.md, paddingBottom: spacing['3xl'] },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadows.sm,
  },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  footerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: spacing.xs,
  },
  name: { ...typography.h3, color: colors.textPrimary },
  meta: { ...typography.bodySmall, color: colors.textSecondary, marginTop: 2 },
});
