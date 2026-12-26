import { useState } from "react";
import {
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useQuery } from "@tanstack/react-query";
import {
  Bell,
  CalendarCheck,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  GraduationCap,
  Menu,
} from "lucide-react-native";
import { GlassScreen as ScreenContainer } from "@/components/teacher-glass/Glass";
import { GlassSidebar as SidebarDrawer } from "@/components/teacher-glass/GlassSidebar";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { LoadingIndicator } from "@/components/common/LoadingIndicator";
import { ErrorMessage } from "@/components/common/ErrorMessage";
import { EmptyState } from "@/components/common/EmptyState";
import { StatusBadge } from "@/components/common/StatusBadge";
import { reportsApi } from "@/services/reportsApi";
import { teacherApi } from "@/services/teacherApi";

const C = {
  deep: "#06362A",
  emerald: "#0E7A58",
  gold: "#E5B84B",
  mint: "#A8D5C2",
  white: "#FFFFFF",
  ink: "#10231D",
  muted: "#61726B",
  line: "#E3EAE6",
  tint: "#EDF5F1",
};

const MONTH_NAMES = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

const formatPkr = (value: number) => `Rs. ${value.toLocaleString("en-PK")}`;

// Temporary: replace with the logged-in teacher's name from your auth code.
const TEACHER_NAME = "QARI RAJ WALI";

function Arrow({
  dir,
  onPress,
}: {
  dir: "left" | "right";
  onPress: () => void;
}) {
  const Icon = dir === "left" ? ChevronLeft : ChevronRight;
  return (
    <Pressable
      onPress={onPress}
      hitSlop={8}
      accessibilityRole="button"
      accessibilityLabel={dir === "left" ? "Previous" : "Next"}
      style={({ pressed }) => [s.arrow, pressed && s.pressed]}
    >
      <Icon size={20} color={C.deep} />
    </Pressable>
  );
}

export default function TeacherDashboardScreen() {
  const now = new Date();
  const insets = useSafeAreaInsets();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [selectedYear, setSelectedYear] = useState(now.getFullYear());
  const [selectedMonth, setSelectedMonth] = useState(now.getMonth() + 1);
  const [pickerYear, setPickerYear] = useState(now.getFullYear());
  const [showAllTime, setShowAllTime] = useState(false);

  const overviewQuery = useQuery({
    queryKey: [
      "teacher",
      "reports",
      "overview",
      showAllTime ? "all" : `${selectedYear}-${selectedMonth}`,
    ],
    queryFn: () =>
      showAllTime
        ? reportsApi.getOverview()
        : reportsApi.getOverview({ year: selectedYear, month: selectedMonth }),
  });

  const activitiesQuery = useQuery({
    queryKey: ["teacher", "recent-activities"],
    queryFn: teacherApi.getRecentActivities,
  });

  const shiftMonth = (delta: number) => {
    const date = new Date(selectedYear, selectedMonth - 1 + delta, 1);
    setShowAllTime(false);
    setSelectedYear(date.getFullYear());
    setSelectedMonth(date.getMonth() + 1);
  };

  const ov = overviewQuery.data?.data;
  const activities = (activitiesQuery.data?.data.activities ?? []).slice(0, 6);
  const invoiced = ov?.fees.totalInvoiced ?? 0;
  const collected = ov?.fees.totalCollected ?? 0;
  const percent =
    invoiced > 0 ? Math.min(100, Math.round((collected / invoiced) * 100)) : 0;
  const periodLabel = showAllTime
    ? "All Time"
    : `${MONTH_NAMES[selectedMonth - 1]} ${selectedYear}`;

  const stats = ov
    ? [
        {
          label: "Total Students",
          sub: `${ov.students.active} active`,
          value: ov.students.total,
          Icon: GraduationCap,
        },
        {
          label: "Attendance Logs",
          sub: "Daily records",
          value: ov.attendance.totalRecords,
          Icon: CalendarCheck,
        },
        {
          label: "Announcements",
          sub: "Published & drafts",
          value: ov.announcements.total,
          Icon: Bell,
        },
      ]
    : [];

  return (
    <ScreenContainer padded={false}>
      <View style={[s.appBar, { paddingTop: insets.top + 12 }]}>
        <Pressable
          onPress={() => setSidebarOpen(true)}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel="Open menu"
          style={({ pressed }) => [s.menu, pressed && s.pressed]}
        >
          <Menu size={22} color={C.white} />
        </Pressable>
        <Text style={s.appTitle}>Dashboard</Text>
      </View>
      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={
              overviewQuery.isRefetching || activitiesQuery.isRefetching
            }
            onRefresh={() => {
              void overviewQuery.refetch();
              void activitiesQuery.refetch();
            }}
            tintColor={C.emerald}
            colors={[C.emerald]}
          />
        }
      >
        <View style={s.welcome}>
          <Text style={s.greeting}>Assalamu Alaikum,</Text>
          <Text style={s.name}>{TEACHER_NAME}</Text>
          <View style={s.roleRow}>
            <View style={s.role}>
              <Text style={s.roleText}>Teacher</Text>
            </View>
            <Text style={s.greeting}>Madrasa Overview</Text>
          </View>
        </View>

        <View style={s.body}>
          <View style={s.periodBar}>
            <Arrow dir="left" onPress={() => shiftMonth(-1)} />
            <Pressable
              style={s.period}
              onPress={() => {
                setPickerYear(selectedYear);
                setPickerOpen(true);
              }}
            >
              <Text style={s.periodText}>{periodLabel}</Text>
              <ChevronDown size={16} color={C.muted} />
            </Pressable>
            <Arrow dir="right" onPress={() => shiftMonth(1)} />
            <Pressable
              style={[s.allChip, showAllTime && s.selected]}
              onPress={() => setShowAllTime((v) => !v)}
            >
              <Text style={[s.strong, showAllTime && s.selectedText]}>All</Text>
            </Pressable>
          </View>

          {overviewQuery.isLoading ? (
            <LoadingIndicator message="Loading dashboard data..." />
          ) : overviewQuery.error ? (
            <ErrorMessage message="Failed to load overview. Pull down to retry." />
          ) : ov ? (
            <>
              {/* Fee collection, framed as an arch */}
              <View style={s.hero}>
                <Text style={s.heroLabel}>Tuition Fees Collected</Text>
                <Text
                  style={s.heroValue}
                  numberOfLines={1}
                  adjustsFontSizeToFit
                >
                  {formatPkr(collected)}
                </Text>
                <View style={s.pill}>
                  <Text style={s.pillText}>{percent}% collected</Text>
                </View>
                <View style={s.track}>
                  <View style={[s.fill, { width: `${percent}%` }]} />
                </View>
                <View style={s.heroFooter}>
                  {[
                    {
                      label: "Invoiced",
                      value: formatPkr(invoiced),
                      color: C.white,
                    },
                    {
                      label: "Pending",
                      value: formatPkr(ov.fees.totalPending),
                      color: C.gold,
                    },
                    {
                      label: "Students",
                      value: ov.students.active,
                      color: C.white,
                    },
                  ].map((item, i) => (
                    <View
                      key={item.label}
                      style={[s.footItem, i > 0 && s.footDivider]}
                    >
                      <Text style={s.footLabel}>{item.label}</Text>
                      <Text
                        style={[s.footValue, { color: item.color }]}
                        numberOfLines={1}
                        adjustsFontSizeToFit
                      >
                        {item.value}
                      </Text>
                    </View>
                  ))}
                </View>
              </View>

              <Text style={s.section}>Enrollment & operations</Text>
              <View style={s.panel}>
                {stats.map(({ label, sub, value, Icon }, i) => (
                  <View key={label} style={[s.row, i > 0 && s.divider]}>
                    <View style={s.icon}>
                      <Icon size={22} color={C.emerald} />
                    </View>
                    <View style={s.flex}>
                      <Text style={s.strong}>{label}</Text>
                      <Text style={s.small}>{sub}</Text>
                    </View>
                    <Text style={s.statValue}>{value}</Text>
                  </View>
                ))}
              </View>
            </>
          ) : null}

          <Text style={s.section}>Recent Activity</Text>
          {activitiesQuery.isLoading ? (
            <LoadingIndicator message="Loading activity..." />
          ) : activitiesQuery.error ? (
            <ErrorMessage message="Failed to load activity. Pull down to retry." />
          ) : activities.length === 0 ? (
            <View style={s.panel}>
              <EmptyState
                title="No recent activity"
                description="Use the menu icon at the top-left to access all Madrasa modules."
              />
            </View>
          ) : (
            <View style={[s.panel, s.timeline]}>
              {activities.map((item, i) => (
                <View key={item._id} style={s.event}>
                  <View style={s.rail}>
                    <View style={s.dot} />
                    {i < activities.length - 1 && <View style={s.stem} />}
                  </View>
                  <View style={s.eventBody}>
                    <View style={s.eventTop}>
                      <StatusBadge label={item.action} variant="neutral" />
                      <Text style={s.small}>
                        {new Date(item.createdAt).toLocaleDateString("en-GB", {
                          day: "2-digit",
                          month: "short",
                        })}
                      </Text>
                    </View>
                    <Text style={s.desc}>{item.description}</Text>
                  </View>
                </View>
              ))}
            </View>
          )}
        </View>
      </ScrollView>
      <SidebarDrawer
        visible={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
      />

      <Modal
        visible={pickerOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setPickerOpen(false)}
      >
        <View style={s.overlay}>
          <Pressable style={s.flex} onPress={() => setPickerOpen(false)} />
          <View style={s.sheet}>
            <View style={s.handle} />
            <Text style={s.sheetTitle}>Select Month & Year</Text>
            <View style={s.yearRow}>
              <Arrow dir="left" onPress={() => setPickerYear((y) => y - 1)} />
              <Text style={s.statValue}>{pickerYear}</Text>
              <Arrow dir="right" onPress={() => setPickerYear((y) => y + 1)} />
            </View>
            <View style={s.months}>
              {MONTH_NAMES.map((name, i) => {
                const on =
                  !showAllTime &&
                  pickerYear === selectedYear &&
                  i + 1 === selectedMonth;
                return (
                  <Pressable
                    key={name}
                    style={[s.month, on && s.selected]}
                    onPress={() => {
                      setSelectedYear(pickerYear);
                      setSelectedMonth(i + 1);
                      setShowAllTime(false);
                      setPickerOpen(false);
                    }}
                  >
                    <Text style={[s.strong, on && s.selectedText]}>{name}</Text>
                  </Pressable>
                );
              })}
            </View>
            <View style={s.actions}>
              <Pressable
                style={[s.button, s.selected]}
                onPress={() => {
                  setShowAllTime(true);
                  setPickerOpen(false);
                }}
              >
                <Text style={[s.strong, s.selectedText]}>All Time</Text>
              </Pressable>
              <Pressable style={s.button} onPress={() => setPickerOpen(false)}>
                <Text style={s.strong}>Close</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </ScreenContainer>
  );
}

const s = StyleSheet.create({
  flex: { flex: 1 },
  pressed: { opacity: 0.6 },
  appBar: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    paddingHorizontal: 16,
    paddingBottom: 12,
    backgroundColor: C.deep,
  },
  menu: {
    width: 42,
    height: 42,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(255,255,255,0.12)",
  },
  appTitle: { fontSize: 19, fontWeight: "700", color: C.white },
  welcome: {
    backgroundColor: C.deep,
    paddingHorizontal: 18,
    paddingTop: 12,
    paddingBottom: 24,
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
    borderBottomWidth: 3,
    borderColor: C.gold,
  },
  greeting: { fontSize: 13, color: C.mint },
  name: { fontSize: 26, fontWeight: "800", color: C.white, marginTop: 2 },
  roleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginTop: 10,
  },
  role: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 14,
    backgroundColor: C.gold,
  },
  roleText: { fontSize: 12, fontWeight: "700", color: C.deep },
  body: {
    padding: 18,
    paddingBottom: 48,
    width: "100%",
    maxWidth: 720,
    alignSelf: "center",
  },
  periodBar: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 18,
  },
  arrow: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: C.white,
    borderWidth: 1,
    borderColor: C.line,
  },
  period: {
    flex: 1,
    height: 44,
    borderRadius: 22,
    flexDirection: "row",
    gap: 6,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: C.white,
    borderWidth: 1,
    borderColor: C.line,
  },
  periodText: { fontSize: 15, fontWeight: "700", color: C.ink },
  allChip: {
    height: 44,
    paddingHorizontal: 18,
    borderRadius: 22,
    justifyContent: "center",
    backgroundColor: C.white,
    borderWidth: 1,
    borderColor: C.line,
  },
  selected: { backgroundColor: C.emerald, borderColor: C.emerald },
  selectedText: { color: C.white },
  hero: {
    backgroundColor: C.deep,
    alignItems: "center",
    paddingTop: 36,
    paddingHorizontal: 16,
    paddingBottom: 18,
    borderTopLeftRadius: 110,
    borderTopRightRadius: 110,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
    borderWidth: 2,
    borderColor: C.gold,
  },
  heroLabel: { fontSize: 14, color: C.mint },
  heroValue: { fontSize: 38, fontWeight: "800", color: C.white, marginTop: 6 },
  pill: {
    marginTop: 10,
    paddingHorizontal: 14,
    paddingVertical: 5,
    borderRadius: 20,
    backgroundColor: C.gold,
  },
  pillText: { fontSize: 12, fontWeight: "700", color: C.deep },
  track: {
    alignSelf: "stretch",
    height: 10,
    borderRadius: 5,
    marginTop: 22,
    overflow: "hidden",
    backgroundColor: "rgba(255,255,255,0.14)",
  },
  fill: { height: 10, borderRadius: 5, backgroundColor: C.gold },
  heroFooter: { flexDirection: "row", alignSelf: "stretch", marginTop: 18 },
  footItem: { flex: 1, alignItems: "center", paddingHorizontal: 6 },
  footDivider: { borderLeftWidth: 1, borderColor: "rgba(255,255,255,0.16)" },
  footLabel: { fontSize: 12, color: C.mint },
  footValue: { fontSize: 16, fontWeight: "700", marginTop: 4 },
  section: {
    fontSize: 19,
    fontWeight: "800",
    color: C.ink,
    marginTop: 28,
    marginBottom: 12,
  },
  panel: {
    backgroundColor: C.white,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: C.line,
    paddingHorizontal: 16,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    paddingVertical: 16,
  },
  divider: { borderTopWidth: 1, borderColor: C.line },
  icon: {
    width: 46,
    height: 46,
    borderRadius: 23,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: C.tint,
  },
  strong: { fontSize: 14, fontWeight: "700", color: C.ink },
  small: { fontSize: 12, color: C.muted, marginTop: 2 },
  statValue: { fontSize: 26, fontWeight: "800", color: C.deep },
  timeline: { paddingTop: 18 },
  event: { flexDirection: "row", gap: 12 },
  rail: { alignItems: "center", width: 12 },
  dot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    marginTop: 5,
    borderWidth: 3,
    borderColor: C.emerald,
  },
  stem: { flex: 1, width: 2, marginTop: 4, backgroundColor: C.line },
  eventBody: { flex: 1, paddingBottom: 18 },
  eventTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  desc: { fontSize: 14, lineHeight: 20, color: C.ink, marginTop: 8 },
  overlay: { flex: 1, backgroundColor: "rgba(3,25,19,0.55)" },
  sheet: {
    backgroundColor: C.white,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    padding: 20,
    paddingBottom: 32,
    width: "100%",
    maxWidth: 520,
    alignSelf: "center",
  },
  handle: {
    width: 44,
    height: 5,
    borderRadius: 3,
    backgroundColor: C.line,
    alignSelf: "center",
    marginBottom: 14,
  },
  sheetTitle: {
    fontSize: 18,
    fontWeight: "800",
    color: C.ink,
    textAlign: "center",
    marginBottom: 14,
  },
  yearRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16,
  },
  months: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  month: {
    width: "30%",
    flexGrow: 1,
    alignItems: "center",
    paddingVertical: 13,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: C.tint,
    backgroundColor: C.tint,
  },
  actions: { flexDirection: "row", gap: 10, marginTop: 18 },
  button: {
    flex: 1,
    alignItems: "center",
    paddingVertical: 14,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: C.line,
  },
});
