import { useState } from 'react';
import { FlatList, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ScreenContainer } from '@/components/common/ScreenContainer';
import { CustomHeader } from '@/components/navigation/CustomHeader';
import { LoadingIndicator } from '@/components/common/LoadingIndicator';
import { EmptyState } from '@/components/common/EmptyState';
import { ErrorMessage } from '@/components/common/ErrorMessage';
import { StatusBadge } from '@/components/common/StatusBadge';
import { CustomInput } from '@/components/forms/CustomInput';
import { CustomButton } from '@/components/forms/CustomButton';
import { academicApi, QuranProgram } from '@/services/academicApi';
import { studentManagementApi } from '@/services/studentManagementApi';
import { ApiError } from '@/services/api';
import { colors } from '@/constants/colors';
import { radius, spacing } from '@/constants/spacing';
import { typography } from '@/constants/typography';
import { shadows } from '@/theme';

export default function TeacherAcademicScreen() {
  const { section } = useLocalSearchParams<{ section?: string }>();
  const initialProgram: QuranProgram =
    section === 'hifz' || section === 'nazra' || section === 'qaida' ? section : 'hifz';

  const queryClient = useQueryClient();
  const [program, setProgram] = useState<QuranProgram>(initialProgram);
  const [selectedStudentId, setSelectedStudentId] = useState('');
  const [surahOrBook, setSurahOrBook] = useState('');
  const [lessonDetail, setLessonDetail] = useState('');
  const [remarks, setRemarks] = useState('');
  const [message, setMessage] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const studentsQuery = useQuery({
    queryKey: ['teacher', 'students', 'active'],
    queryFn: () => studentManagementApi.list({ status: 'active' }),
  });

  const lessonsQuery = useQuery({
    queryKey: ['teacher', 'academic-progress', program],
    queryFn: () => academicApi.list(program),
  });

  const createMutation = useMutation({
    mutationFn: academicApi.create,
    onSuccess: (res) => {
      setMessage(res.message);
      setFormError(null);
      setSurahOrBook('');
      setLessonDetail('');
      setRemarks('');
      void queryClient.invalidateQueries({ queryKey: ['teacher', 'academic-progress', program] });
    },
    onError: (err) => setFormError((err as ApiError).message || 'Failed to record lesson.'),
  });

  const handleSave = () => {
    setMessage(null);
    setFormError(null);
    if (!selectedStudentId) {
      setFormError('Please select a student first.');
      return;
    }
    if (!surahOrBook.trim() && !lessonDetail.trim()) {
      setFormError('Enter a Surah/Book name or lesson detail.');
      return;
    }
    createMutation.mutate({
      studentId: selectedStudentId,
      academicProgram: program,
      surahOrBook: surahOrBook.trim() || undefined,
      lessonDetail: lessonDetail.trim() || undefined,
      remarks: remarks.trim() || undefined,
    });
  };

  const activeStudents = studentsQuery.data?.data.students ?? [];

  return (
    <ScreenContainer padded={false}>
      <CustomHeader
        title={`${program.toUpperCase()} Progress`}
        subtitle="Daily Quran Lesson Tracking"
        showBack
        onBackPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}
      />

      <View style={styles.formCard}>
        <View style={styles.chipRow}>
          {(['hifz', 'nazra', 'qaida'] as const).map((p) => (
            <TouchableOpacity
              key={p}
              onPress={() => setProgram(p)}
              style={[styles.chip, program === p && styles.chipActive]}
            >
              <Text style={[styles.chipText, program === p && styles.chipTextActive]}>
                {p.toUpperCase()}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {formError ? <ErrorMessage message={formError} /> : null}
        {message ? <Text style={styles.success}>{message}</Text> : null}

        <Text style={styles.label}>Select Student</Text>
        <View style={styles.chipRow}>
          {activeStudents.slice(0, 6).map((s) => (
            <TouchableOpacity
              key={s._id}
              onPress={() => setSelectedStudentId(s._id)}
              style={[styles.chip, selectedStudentId === s._id && styles.chipActive]}
            >
              <Text style={[styles.chipText, selectedStudentId === s._id && styles.chipTextActive]}>
                {s.fullName}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <CustomInput
          placeholder={program === 'qaida' ? 'Qaida Book / Lesson #' : 'Surah / Para'}
          value={surahOrBook}
          onChangeText={setSurahOrBook}
        />
        <CustomInput
          placeholder={program === 'hifz' ? 'Sabaq / Revision detail' : 'Pages / Exercise detail'}
          value={lessonDetail}
          onChangeText={setLessonDetail}
        />
        <CustomInput placeholder="Teacher remarks (optional)" value={remarks} onChangeText={setRemarks} />
        <CustomButton title="Record Daily Lesson" loading={createMutation.isPending} onPress={handleSave} />
      </View>

      {lessonsQuery.isLoading ? (
        <LoadingIndicator message="Loading lessons..." />
      ) : (
        <FlatList
          data={lessonsQuery.data?.data.lessons ?? []}
          keyExtractor={(item) => item._id}
          refreshing={lessonsQuery.isRefetching}
          onRefresh={() => {
            void lessonsQuery.refetch();
          }}
          contentContainerStyle={styles.list}
          ListEmptyComponent={
            <EmptyState
              title={`No ${program.toUpperCase()} lessons yet`}
              description="Record a daily lesson above to track student progress."
            />
          }
          renderItem={({ item }) => (
            <View style={styles.card}>
              <View style={styles.row}>
                <Text style={styles.name}>{item.studentName}</Text>
                <StatusBadge label={item.lessonDate} variant="neutral" />
              </View>
              {item.surahOrBook ? <Text style={styles.meta}>{item.surahOrBook}</Text> : null}
              {item.lessonDetail ? <Text style={styles.meta}>{item.lessonDetail}</Text> : null}
              {item.remarks ? <Text style={styles.remarks}>Note: {item.remarks}</Text> : null}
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
  label: { ...typography.caption, color: colors.textSecondary, marginBottom: spacing.xs },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs, marginBottom: spacing.sm },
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
  remarks: { ...typography.caption, color: colors.primaryDark, marginTop: spacing.xs },
});
