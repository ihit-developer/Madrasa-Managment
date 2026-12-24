import React from 'react';
import { StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { ShieldAlert } from 'lucide-react-native';
import { ScreenContainer } from '@/components/common/ScreenContainer';
import { EmptyState } from '@/components/common/EmptyState';
import { CustomButton } from '@/components/forms/CustomButton';
import { colors } from '@/constants/colors';
import { spacing } from '@/constants/spacing';

export default function UnauthorizedScreen() {
  return (
    <ScreenContainer contentContainerStyle={styles.container}>
      <EmptyState
        icon={<ShieldAlert size={30} color={colors.error} />}
        title="Unauthorized Access"
        description="You do not have permission to view this section of the application."
      />
      <View style={styles.btnWrap}>
        <CustomButton title="Go Back Home" onPress={() => router.replace('/')} />
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  container: { justifyContent: 'center' },
  btnWrap: { marginTop: spacing.lg },
});
