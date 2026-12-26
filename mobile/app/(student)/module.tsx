import { RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { ScreenContainer } from '@/components/common/ScreenContainer';
import { CustomHeader } from '@/components/navigation/CustomHeader';
import { EmptyState } from '@/components/common/EmptyState';
import { ErrorMessage } from '@/components/common/ErrorMessage';
import { LoadingIndicator } from '@/components/common/LoadingIndicator';
import { StatusBadge } from '@/components/common/StatusBadge';
import { studentApi } from '@/services/studentApi';
import { colors } from '@/constants/colors';
import { radius, spacing } from '@/constants/spacing';
import { typography } from '@/constants/typography';

const sectionTitles: Record<string, string> = {
  fees: 'Fee Overview',
  payments: 'Payment History',
  attendance: 'Attendance Overview',
  academic: 'Academic Progress',
  teacher: 'Teacher Information',
  timetable: 'Class Timetable',
  announcements: 'Announcements',
  notifications: 'Notifications',
};

const dateLabel = (value?: string) => value ? new Date(value).toLocaleDateString() : '—';
const money = (value?: number) => `Rs. ${(value ?? 0).toLocaleString('en-PK')}`;

export default function StudentModuleScreen() {
  const { section = 'fees' } = useLocalSearchParams<{ section?: string }>();
  const title = sectionTitles[section] ?? sectionTitles.fees;
  const liveOptions = { staleTime: 0, refetchInterval: 15_000 };

  const feesQuery = useQuery({ queryKey: ['student', 'fees'], queryFn: studentApi.getFees, enabled: section === 'fees', ...liveOptions });
  const paymentsQuery = useQuery({ queryKey: ['student', 'payments'], queryFn: studentApi.getPayments, enabled: section === 'payments', ...liveOptions });
  const attendanceQuery = useQuery({ queryKey: ['student', 'attendance'], queryFn: studentApi.getAttendance, enabled: section === 'attendance', ...liveOptions });
  const academicQuery = useQuery({ queryKey: ['student', 'academic'], queryFn: studentApi.getAcademicProgress, enabled: section === 'academic', ...liveOptions });
  const teacherQuery = useQuery({ queryKey: ['student', 'teacher'], queryFn: studentApi.getTeacher, enabled: section === 'teacher', ...liveOptions });
  const timetableQuery = useQuery({ queryKey: ['student', 'timetable'], queryFn: studentApi.getTimetable, enabled: section === 'timetable', ...liveOptions });
  const announcementsQuery = useQuery({ queryKey: ['student', 'announcements'], queryFn: studentApi.getAnnouncements, enabled: section === 'announcements', ...liveOptions });
  const notificationsQuery = useQuery({ queryKey: ['student', 'notifications'], queryFn: studentApi.getNotifications, enabled: section === 'notifications', ...liveOptions });

  const query = section === 'payments' ? paymentsQuery
    : section === 'attendance' ? attendanceQuery
      : section === 'academic' ? academicQuery
        : section === 'teacher' ? teacherQuery
          : section === 'timetable' ? timetableQuery
            : section === 'announcements' ? announcementsQuery
              : section === 'notifications' ? notificationsQuery : feesQuery;

  const content = (() => {
    if (section === 'fees') {
      const fees = feesQuery.data?.data;
      return (
        <>
          <View style={styles.metricGrid}>
            <Metric label="This month" value={money(fees?.currentMonthFee)} />
            <Metric label="Paid" value={money(fees?.totalPaid)} />
            <Metric label="Balance due" value={money(fees?.outstandingBalance)} emphasis />
          </View>
          <SectionHeading title="Invoices" detail={`${fees?.invoices.length ?? 0} records`} />
          {(fees?.invoices ?? []).length ? fees?.invoices.map((invoice) => (
            <View key={invoice._id} style={styles.card}>
              <View style={styles.row}>
                <View style={styles.grow}>
                  <Text style={styles.cardTitle}>{invoice.billingPeriod}</Text>
                  <Text style={styles.meta}>{invoice.invoiceNumber} · Due {dateLabel(invoice.dueDate)}</Text>
                </View>
                <StatusBadge label={invoice.status} variant={invoice.status === 'paid' ? 'success' : invoice.status === 'partial' ? 'warning' : 'error'} />
              </View>
              <View style={styles.amountRow}>
                <Amount label="Invoice" amount={invoice.totalAmount} />
                <Amount label="Paid" amount={invoice.paidAmount} />
                <Amount label="Remaining" amount={invoice.balanceAmount} />
              </View>
            </View>
          )) : <EmptyState title="No fee invoices yet" description="Your teacher’s published fee invoices will appear here." />}
        </>
      );
    }
    if (section === 'payments') {
      const payments = paymentsQuery.data?.data.payments ?? [];
      return payments.length ? payments.map((payment) => (
        <View key={payment._id} style={styles.card}>
          <View style={styles.row}>
            <View style={styles.grow}>
              <Text style={styles.cardTitle}>{money(payment.amount)}</Text>
              <Text style={styles.meta}>{payment.receiptNumber} · {dateLabel(payment.paymentDate)}</Text>
            </View>
            <StatusBadge label={payment.status} variant={payment.status === 'completed' ? 'success' : 'error'} />
          </View>
          <Text style={styles.meta}>Invoice {payment.invoiceNumber} · {payment.paymentMethod.replace('_', ' ')}</Text>
        </View>
      )) : <EmptyState title="No payments recorded" description="Receipts will appear after your teacher records a payment." />;
    }
    if (section === 'attendance') {
      const attendance = attendanceQuery.data?.data;
      return (
        <>
          <View style={styles.metricGrid}>
            <Metric label="Attendance" value={`${attendance?.percentage ?? 0}%`} emphasis />
            <Metric label="Present" value={String(attendance?.present ?? 0)} />
            <Metric label="Absent" value={String(attendance?.absent ?? 0)} />
          </View>
          <SectionHeading title="Daily records" detail={`${attendance?.workingDays ?? 0} marked days`} />
          {(attendance?.records ?? []).length ? attendance?.records.map((record) => (
            <View key={record._id} style={styles.listRow}>
              <View style={styles.grow}>
                <Text style={styles.cardTitle}>{dateLabel(record.attendanceDate)}</Text>
                {record.remarks ? <Text style={styles.meta}>{record.remarks}</Text> : null}
              </View>
              <StatusBadge label={record.status} variant={record.status === 'present' ? 'success' : record.status === 'late' ? 'warning' : record.status === 'absent' ? 'error' : 'neutral'} />
            </View>
          )) : <EmptyState title="No attendance recorded" description="Your teacher’s attendance records will appear here." />}
        </>
      );
    }
    if (section === 'academic') {
      const academic = academicQuery.data?.data;
      return (
        <>
          <View style={styles.metricGrid}>
            <Metric label="Program" value={(academic?.category ?? '—').toUpperCase()} />
            <Metric label="Progress" value={`${academic?.progressPercentage ?? 0}%`} emphasis />
            <Metric label="Lessons" value={String(academic?.lessonCount ?? 0)} />
          </View>
          <SectionHeading title="Recent lessons" />
          {(academic?.history ?? []).length ? academic?.history.map((lesson) => (
            <View key={lesson._id} style={styles.card}>
              <View style={styles.row}>
                <Text style={styles.cardTitle}>{lesson.surahOrBook || lesson.academicProgram.toUpperCase()}</Text>
                <StatusBadge label={lesson.completionStatus.replace('_', ' ')} variant={lesson.completionStatus === 'completed' ? 'success' : lesson.completionStatus === 'partial' ? 'warning' : 'neutral'} />
              </View>
              <Text style={styles.meta}>{dateLabel(lesson.lessonDate)}{lesson.completedTarget ? ` · ${lesson.completedTarget}` : ''}</Text>
              {lesson.lessonDetail ? <Text style={styles.bodyText}>{lesson.lessonDetail}</Text> : null}
              {lesson.remarks ? <Text style={styles.meta}>Teacher: {lesson.remarks}</Text> : null}
            </View>
          )) : <EmptyState title="No progress records yet" description="Lesson updates from your teacher will appear here." />}
        </>
      );
    }
    if (section === 'teacher') {
      const teacher = teacherQuery.data?.data.teacher;
      return teacher ? <View style={styles.card}><Text style={styles.cardTitle}>{teacher.name}</Text><Text style={styles.meta}>Teacher · {teacher.status}</Text></View>
        : <EmptyState title="Teacher not linked yet" description="Your assigned teacher’s details will appear here when linked to your student account." />;
    }
    if (section === 'timetable') {
      const timetables = timetableQuery.data?.data.timetables ?? [];
      return timetables.length ? timetables.map((table) => (
        <View key={table._id} style={styles.card}>
          <Text style={styles.cardTitle}>{table.title}</Text>
          {table.className ? <Text style={styles.meta}>{table.className}</Text> : null}
          {table.entries.map((entry, index) => (
            <View key={`${entry.dayOfWeek}-${entry.startTime}-${index}`} style={styles.scheduleRow}>
              <View style={styles.timePill}><Text style={styles.timeText}>{entry.startTime}</Text><Text style={styles.timeText}>{entry.endTime}</Text></View>
              <View style={styles.grow}><Text style={styles.cardTitle}>{entry.subject}</Text><Text style={styles.meta}>{entry.dayOfWeek} · {entry.teacherName}{entry.room ? ` · ${entry.room}` : ''}</Text></View>
            </View>
          ))}
        </View>
      )) : <EmptyState title="No timetable published" description="Your class schedule will appear after your teacher publishes it." />;
    }
    if (section === 'announcements') {
      const announcements = announcementsQuery.data?.data.announcements ?? [];
      return announcements.length ? announcements.map((item) => (
        <View key={item._id} style={styles.card}>
          <View style={styles.row}><Text style={[styles.cardTitle, styles.grow]}>{item.title}</Text><StatusBadge label={item.priority} variant={item.priority === 'urgent' ? 'error' : item.priority === 'important' ? 'warning' : 'neutral'} /></View>
          <Text style={styles.bodyText}>{item.description}</Text>
          <Text style={styles.meta}>{item.createdByName} · {dateLabel(item.publishedAt ?? item.createdAt)}</Text>
        </View>
      )) : <EmptyState title="You’re all caught up" description="New Madrasa announcements will appear here." />;
    }
    const notifications = notificationsQuery.data?.data.notifications ?? [];
    return notifications.length ? notifications.map((item) => (
      <View key={item._id} style={styles.card}>
        <View style={styles.row}><Text style={[styles.cardTitle, styles.grow]}>{item.title}</Text><StatusBadge label={item.readAt ? 'Read' : 'New'} variant={item.readAt ? 'neutral' : 'warning'} /></View>
        <Text style={styles.bodyText}>{item.message}</Text>
        <Text style={styles.meta}>{item.type} · {dateLabel(item.createdAt)}</Text>
      </View>
    )) : <EmptyState title="No notifications" description="Fee reminders and Madrasa updates will appear here." />;
  })();

  return (
    <ScreenContainer padded={false}>
      <CustomHeader title={title} subtitle="Student portal · read-only records" showBack onBackPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} />
      {query.isLoading ? <LoadingIndicator message={`Loading ${title.toLowerCase()}...`} />
        : query.error ? <View style={styles.content}><ErrorMessage message={`Could not load ${title.toLowerCase()}. Pull down to retry.`} /></View>
          : <ScrollView
            contentContainerStyle={styles.content}
            showsVerticalScrollIndicator={false}
            refreshControl={<RefreshControl refreshing={query.isRefetching} onRefresh={() => void query.refetch()} tintColor={colors.primary} />}
          >
            <View style={styles.liveNote}><View style={styles.liveDot} /><Text style={styles.meta}>Updates automatically every 15 seconds</Text></View>
            {content}
          </ScrollView>}
  </ScreenContainer>
  );
}

function Metric({ label, value, emphasis = false }: { label: string; value: string; emphasis?: boolean }) {
  return <View style={styles.metric}><Text style={styles.metricLabel}>{label}</Text><Text style={[styles.metricValue, emphasis && styles.emphasis]} numberOfLines={1}>{value}</Text></View>;
}

function Amount({ label, amount }: { label: string; amount: number }) {
  return <View style={styles.amount}><Text style={styles.meta}>{label}</Text><Text style={styles.amountValue}>{money(amount)}</Text></View>;
}

function SectionHeading({ title, detail }: { title: string; detail?: string }) {
  return <View style={styles.sectionHeading}><Text style={styles.sectionTitle}>{title}</Text>{detail ? <Text style={styles.meta}>{detail}</Text> : null}</View>;
}

const styles = StyleSheet.create({
  content: { padding: spacing.lg, paddingBottom: spacing['3xl'], gap: spacing.md },
  liveNote: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  liveDot: { width: 8, height: 8, borderRadius: radius.full, backgroundColor: colors.success },
  metricGrid: { flexDirection: 'row', gap: spacing.sm },
  metric: { flex: 1, minWidth: 0, backgroundColor: colors.surface, borderRadius: radius.xl, padding: spacing.md, borderWidth: 1, borderColor: colors.border },
  metricLabel: { ...typography.caption, color: colors.textSecondary },
  metricValue: { ...typography.body, color: colors.textPrimary, fontWeight: '700', marginTop: spacing.xs },
  emphasis: { color: colors.primaryDark },
  sectionHeading: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', marginTop: spacing.sm },
  sectionTitle: { ...typography.h3, color: colors.textPrimary },
  card: { backgroundColor: colors.surface, borderRadius: radius.xl, padding: spacing.lg, borderWidth: 1, borderColor: colors.border },
  row: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: spacing.sm },
  grow: { flex: 1, minWidth: 0 },
  cardTitle: { ...typography.body, fontWeight: '700', color: colors.textPrimary },
  meta: { ...typography.caption, color: colors.textSecondary, marginTop: 3 },
  bodyText: { ...typography.bodySmall, lineHeight: 22, color: colors.textPrimary, marginTop: spacing.sm },
  amountRow: { flexDirection: 'row', borderTopWidth: 1, borderColor: colors.border, marginTop: spacing.md, paddingTop: spacing.md, gap: spacing.xs },
  amount: { flex: 1, minWidth: 0 },
  amountValue: { ...typography.caption, color: colors.textPrimary, fontWeight: '700', marginTop: 3 },
  listRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.md, backgroundColor: colors.surface, borderRadius: radius.lg, padding: spacing.md, borderWidth: 1, borderColor: colors.border },
  scheduleRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingTop: spacing.md, marginTop: spacing.md, borderTopWidth: 1, borderColor: colors.border },
  timePill: { minWidth: 70, alignItems: 'center', backgroundColor: colors.primaryLight, borderRadius: radius.md, padding: spacing.sm },
  timeText: { ...typography.caption, color: colors.primaryDark, fontWeight: '700' },
});
