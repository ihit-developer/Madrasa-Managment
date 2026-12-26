import { StyleSheet, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { ScreenContainer } from '@/components/common/ScreenContainer';
import { CustomHeader } from '@/components/navigation/CustomHeader';
import { EmptyState } from '@/components/common/EmptyState';
import { spacing } from '@/constants/spacing';

const moduleMeta: Record<string, { title: string; desc: string }> = {
  students: {
    title: 'Student Management',
    desc: 'Full Student CRUD and category assignment will be implemented in Modules 07 & 08.',
  },
  attendance: {
    title: 'Attendance Management',
    desc: 'Daily attendance marking and monthly tracking will be implemented in Module 13.',
  },
  fees: {
    title: 'Fee Management',
    desc: 'Fee structures, monthly invoice generation, and collection will be implemented in Modules 09–12.',
  },
  hifz: {
    title: 'Hifz Academic Management',
    desc: 'Daily Sabaq, Sabqi, Manzil, and Para tracking will be implemented in Module 14.',
  },
  nazra: {
    title: 'Nazra Academic Management',
    desc: 'Nazra reading progress and completed pages will be implemented in Module 15.',
  },
  qaida: {
    title: 'Qaida Academic Management',
    desc: 'Qaida lessons and foundational learning tracking will be implemented in Module 16.',
  },
  reports: {
    title: 'Teacher Reports',
    desc: 'Exportable fee, attendance, and academic reports will be implemented in Module 20.',
  },
};

export default function TeacherModulePlaceholderScreen() {
  const { section } = useLocalSearchParams<{ section?: string }>();
  const meta = moduleMeta[section ?? 'students'] ?? moduleMeta.students;

  return (
    <ScreenContainer padded={false}>
      <CustomHeader title={meta.title} showBack onBackPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} />
      <View style={styles.container}>
        <EmptyState title={`${meta.title} Ready`} description={meta.desc} />
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'center', padding: spacing.lg },
});
