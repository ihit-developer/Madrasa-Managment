import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { ScreenContainer } from '@/components/common/ScreenContainer';
import { CustomHeader } from '@/components/navigation/CustomHeader';
import { EmptyState } from '@/components/common/EmptyState';
import { spacing } from '@/constants/spacing';
import { goBackOrReplace } from '@/utils/navigation';

const sectionMeta: Record<string, { title: string; desc: string }> = {
  finance: {
    title: 'Financial Overview',
    desc: 'Fee collections, donations, expenses, and charts will populate automatically once the Financial modules are implemented. Read-only access enforced.',
  },
  attendance: {
    title: 'Attendance Overview',
    desc: 'Daily and monthly attendance trends will populate automatically once the Attendance module is implemented. Read-only access enforced.',
  },
  academic: {
    title: 'Academic Overview',
    desc: 'Hifz, Nazra, and Qaida progress summaries will populate automatically once the Academic modules are implemented. Read-only access enforced.',
  },
};

export default function ReadOnlyOverviewScreen() {
  const { section } = useLocalSearchParams<{ section?: string }>();
  const meta = sectionMeta[section ?? 'finance'] ?? sectionMeta.finance;

  return (
    <ScreenContainer padded={false}>
      <CustomHeader title={meta.title} subtitle="Read-Only Oversight" showBack onBackPress={() => goBackOrReplace('/(super-admin)')} />
      <View style={styles.container}>
        <EmptyState title={`${meta.title} Ready`} description={meta.desc} />
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'center', padding: spacing.lg },
});
