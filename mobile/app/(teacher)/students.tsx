import { useMemo, useState } from "react";
import {
  Alert,
  FlatList,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { router } from "expo-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  CheckSquare,
  Eye,
  Pencil,
  Search,
  Square,
  Trash2,
  UserPlus,
} from "lucide-react-native";
import { ScreenContainer } from "@/components/common/ScreenContainer";
import { CustomHeader } from "@/components/navigation/CustomHeader";
import { LoadingIndicator } from "@/components/common/LoadingIndicator";
import { EmptyState } from "@/components/common/EmptyState";
import { ErrorMessage } from "@/components/common/ErrorMessage";
import { StatusBadge } from "@/components/common/StatusBadge";
import { CustomInput } from "@/components/forms/CustomInput";
import {
  studentManagementApi,
  StudentRecord,
} from "@/services/studentManagementApi";
import { ApiError } from "@/services/api";
import { colors } from "@/constants/colors";
import { radius, spacing } from "@/constants/spacing";
import { typography } from "@/constants/typography";
import { shadows } from "@/theme";

export default function TeacherStudentsScreen() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [program, setProgram] = useState<
    "all" | "hifz" | "nazra" | "qaida" | "other"
  >("all");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const { data, isLoading, error, refetch, isRefetching } = useQuery({
    queryKey: ["teacher", "students"],
    queryFn: () => studentManagementApi.list(),
  });

  const invalidateAll = () => {
    void queryClient.invalidateQueries({ queryKey: ["teacher", "students"] });
    void queryClient.invalidateQueries({ queryKey: ["teacher", "overview"] });
    void queryClient.invalidateQueries({
      queryKey: ["teacher", "reports", "overview"],
    });
    void queryClient.invalidateQueries({
      queryKey: ["teacher", "fee-reminders", "dashboard"],
    });
  };

  const deleteMutation = useMutation({
    mutationFn: (id: string) => studentManagementApi.remove(id),
    onSuccess: (res, id) => {
      setFeedback(res.message || "Student deleted.");
      setErrorMsg(null);
      setSelectedIds((prev) => prev.filter((item) => item !== id));
      invalidateAll();
    },
    onError: (err) =>
      setErrorMsg((err as ApiError).message || "Failed to delete student."),
  });

  const bulkDeleteMutation = useMutation({
    mutationFn: (ids: string[]) => studentManagementApi.bulkRemove(ids),
    onSuccess: (res) => {
      setFeedback(res.message || "Selected students deleted.");
      setErrorMsg(null);
      setSelectedIds([]);
      invalidateAll();
    },
    onError: (err) =>
      setErrorMsg(
        (err as ApiError).message || "Failed to delete selected students.",
      ),
  });

  const filtered = useMemo(() => {
    const list = data?.data.students ?? [];
    const q = search.trim().toLowerCase();
    return list.filter((s) => {
      const matchProg = program === "all" || s.academicProgram === program;
      const matchSearch =
        !q ||
        s.fullName.toLowerCase().includes(q) ||
        s.fatherName.toLowerCase().includes(q) ||
        s.admissionNumber.toLowerCase().includes(q) ||
        s.guardianDetails.phone.toLowerCase().includes(q);
      return matchProg && matchSearch;
    });
  }, [data, search, program]);

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const allVisibleSelected =
    filtered.length > 0 && filtered.every((s) => selectedIds.includes(s._id));
  const totalStudents = data?.data.students.length ?? 0;
  const activeStudents =
    data?.data.students.filter((s) => s.status === "active").length ?? 0;

  const toggleSelectAll = () => {
    setSelectedIds(allVisibleSelected ? [] : filtered.map((s) => s._id));
  };

  const confirmDelete = (student: StudentRecord) => {
    if (Platform.OS === "web") {
      const ok =
        typeof window !== "undefined" &&
        window.confirm(
          `Delete ${student.fullName} (${student.admissionNumber})?`,
        );
      if (ok) deleteMutation.mutate(student._id);
      return;
    }
    Alert.alert(
      "Delete Student",
      `Are you sure you want to delete ${student.fullName} (${student.admissionNumber})?`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: () => deleteMutation.mutate(student._id),
        },
      ],
    );
  };

  const confirmBulkDelete = () => {
    if (selectedIds.length === 0) return;
    if (Platform.OS === "web") {
      const ok =
        typeof window !== "undefined" &&
        window.confirm(`Delete ${selectedIds.length} selected student(s)?`);
      if (ok) bulkDeleteMutation.mutate(selectedIds);
      return;
    }
    Alert.alert(
      "Delete Selected Students",
      `Are you sure you want to delete ${selectedIds.length} selected student(s)?`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: `Delete (${selectedIds.length})`,
          style: "destructive",
          onPress: () => bulkDeleteMutation.mutate(selectedIds),
        },
      ],
    );
  };

  const openStudent = (id: string) =>
    router.push(`/(teacher)/student-detail?id=${id}` as never);

  return (
    <ScreenContainer padded={false}>
      <CustomHeader
        title="Student Directory"
        subtitle="Manage your students"
        showBack
        onBackPress={() =>
          router.canGoBack() ? router.back() : router.replace("/")
        }
      />

      <View style={styles.top}>
        <View style={styles.stats}>
          {[
            { label: "Total students", value: totalStudents },
            { label: "Active", value: activeStudents },
            { label: "Not active", value: totalStudents - activeStudents },
          ].map((stat) => (
            <View key={stat.label} style={styles.stat}>
              <Text style={styles.statNumber}>{stat.value}</Text>
              <Text style={styles.meta}>{stat.label}</Text>
            </View>
          ))}
        </View>
        <TouchableOpacity
          style={styles.addBtn}
          activeOpacity={0.85}
          onPress={() => router.push("/(teacher)/add-student" as never)}
        >
          <UserPlus size={20} color={colors.textInverse} />
          <Text style={styles.addText}>Add New Student</Text>
        </TouchableOpacity>

        {feedback ? <Text style={styles.success}>{feedback}</Text> : null}
        {errorMsg ? <ErrorMessage message={errorMsg} /> : null}

        <View style={styles.searchWrap}>
          <Search size={18} color={colors.textSecondary} />
          <View style={styles.searchBox}>
            <CustomInput
              placeholder="Search name, admission number, or phone"
              value={search}
              onChangeText={setSearch}
              style={styles.searchInput}
            />
          </View>
        </View>

        <View style={styles.tabs}>
          {(["all", "hifz", "nazra", "qaida", "other"] as const).map((tab) => (
            <TouchableOpacity
              key={tab}
              onPress={() => setProgram(tab)}
              style={[styles.tab, program === tab && styles.tabActive]}
            >
              <Text
                style={[
                  styles.tabText,
                  program === tab && styles.tabTextActive,
                ]}
              >
                {tab.charAt(0).toUpperCase() + tab.slice(1)}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {filtered.length > 0 ? (
          <View style={styles.selectBar}>
            <TouchableOpacity style={styles.inline} onPress={toggleSelectAll}>
              {allVisibleSelected ? (
                <CheckSquare size={18} color={colors.primary} />
              ) : (
                <Square size={18} color={colors.textSecondary} />
              )}
              <Text style={styles.selectText}>
                {allVisibleSelected ? "Clear All" : "Select All"}
              </Text>
            </TouchableOpacity>

            {selectedIds.length > 0 ? (
              <TouchableOpacity
                style={styles.bulkBtn}
                disabled={bulkDeleteMutation.isPending}
                onPress={confirmBulkDelete}
              >
                <Trash2 size={15} color={colors.textInverse} />
                <Text style={styles.bulkText}>
                  {bulkDeleteMutation.isPending
                    ? "Deleting..."
                    : `Delete Selected (${selectedIds.length})`}
                </Text>
              </TouchableOpacity>
            ) : null}
          </View>
        ) : null}
      </View>

      {isLoading ? (
        <LoadingIndicator message="Loading students..." />
      ) : error ? (
        <View style={styles.pad}>
          <ErrorMessage message="Failed to load students." />
        </View>
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={(item) => item._id}
          refreshing={isRefetching}
          onRefresh={() => {
            void refetch();
          }}
          contentContainerStyle={styles.list}
          ListEmptyComponent={
            <EmptyState
              title="No students registered"
              description="Add a student to start building your class directory."
            />
          }
          renderItem={({ item }) => {
            const isSelected = selectedIds.includes(item._id);
            return (
              <View style={[styles.card, isSelected && styles.cardSelected]}>
                <View style={styles.cardMain}>
                  <TouchableOpacity
                    onPress={() => toggleSelect(item._id)}
                    hitSlop={8}
                  >
                    {isSelected ? (
                      <CheckSquare size={22} color={colors.primary} />
                    ) : (
                      <Square size={22} color={colors.textSecondary} />
                    )}
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.identity}
                    activeOpacity={0.8}
                    onPress={() => openStudent(item._id)}
                  >
                    <View style={styles.avatar}>
                      <Text style={styles.initial}>
                        {item.fullName.charAt(0).toUpperCase()}
                      </Text>
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.name}>{item.fullName}</Text>
                      <Text style={styles.meta}>
                        Admission no. {item.admissionNumber}
                      </Text>
                    </View>
                  </TouchableOpacity>

                  <StatusBadge
                    label={item.status}
                    variant={item.status === "active" ? "success" : "error"}
                  />
                </View>

                <View style={styles.details}>
                  {[
                    { label: "Father", value: item.fatherName },
                    {
                      label: "Class",
                      value: `${item.academicProgram.toUpperCase()}${item.classSection ? `, ${item.classSection}` : ""}`,
                    },
                    {
                      label: "Guardian phone",
                      value: item.guardianDetails.phone,
                    },
                  ].map((row) => (
                    <View key={row.label} style={styles.detailRow}>
                      <Text style={styles.detailLabel}>{row.label}</Text>
                      <Text style={styles.value}>{row.value}</Text>
                    </View>
                  ))}
                </View>

                <View style={styles.actions}>
                  <TouchableOpacity
                    style={styles.action}
                    onPress={() => openStudent(item._id)}
                  >
                    <Eye size={16} color={colors.primaryDark} />
                    <Text style={styles.actionText}>View</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.action}
                    onPress={() => openStudent(item._id)}
                  >
                    <Pencil size={16} color={colors.primaryDark} />
                    <Text style={styles.actionText}>Edit</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.action}
                    disabled={deleteMutation.isPending}
                    onPress={() => confirmDelete(item)}
                  >
                    <Trash2 size={16} color={colors.error} />
                    <Text style={[styles.actionText, { color: colors.error }]}>
                      Delete
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            );
          }}
        />
      )}
    </ScreenContainer>
  );
}

const surface = {
  backgroundColor: colors.surface,
  borderRadius: radius.lg,
  borderWidth: 1,
  borderColor: colors.border,
} as const;

const inline = {
  flexDirection: "row",
  alignItems: "center",
  gap: spacing.sm,
} as const;

const styles = StyleSheet.create({
  inline,
  pad: { padding: spacing.lg },
  top: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    gap: spacing.sm,
  },
  stats: { ...surface, flexDirection: "row" },
  stat: { flex: 1, alignItems: "center", paddingVertical: spacing.md },
  statNumber: { ...typography.h2, color: colors.primaryDark },
  addBtn: {
    ...inline,
    justifyContent: "center",
    backgroundColor: colors.primaryDark,
    height: 50,
    borderRadius: radius.md,
  },
  addText: { ...typography.button, color: colors.textInverse },
  success: {
    ...typography.bodySmall,
    color: colors.success,
    fontWeight: "600",
  },
  searchWrap: { ...surface, ...inline, paddingLeft: spacing.md },
  searchBox: { flex: 1, minWidth: 0 },
  searchInput: {
    width: "100%",
    marginBottom: 0,
    borderWidth: 0,
    backgroundColor: "transparent",
    paddingLeft: 0,
    color: colors.textPrimary,
  },
  tabs: {
    flexDirection: "row",
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  tab: {
    flex: 1,
    alignItems: "center",
    paddingVertical: 10,
    borderBottomWidth: 3,
    borderBottomColor: "transparent",
  },
  tabActive: { borderBottomColor: colors.primaryDark },
  tabText: {
    ...typography.bodySmall,
    color: colors.textSecondary,
    fontWeight: "600",
  },
  tabTextActive: { color: colors.primaryDark, fontWeight: "800" },
  selectBar: { ...inline, justifyContent: "space-between", minHeight: 36 },
  selectText: {
    ...typography.bodySmall,
    fontWeight: "600",
    color: colors.textSecondary,
  },
  bulkBtn: {
    ...inline,
    backgroundColor: colors.error,
    paddingHorizontal: spacing.md,
    paddingVertical: 8,
    borderRadius: radius.full,
  },
  bulkText: {
    ...typography.caption,
    fontWeight: "700",
    color: colors.textInverse,
  },
  list: {
    padding: spacing.lg,
    paddingTop: spacing.sm,
    gap: spacing.md,
    paddingBottom: spacing["3xl"],
  },
  card: { ...surface, ...shadows.sm },
  cardSelected: {
    borderColor: colors.primary,
    borderWidth: 2,
    backgroundColor: colors.primaryLight,
  },
  cardMain: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: spacing.sm,
    padding: spacing.md,
  },
  identity: { flex: 1, flexDirection: "row", gap: spacing.md },
  avatar: {
    width: 44,
    height: 50,
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    borderBottomLeftRadius: 6,
    borderBottomRightRadius: 6,
    backgroundColor: colors.primaryDark,
    alignItems: "center",
    justifyContent: "center",
  },
  initial: { ...typography.h3, color: colors.textInverse },
  name: { ...typography.body, fontWeight: "800", color: colors.textPrimary },
  meta: { ...typography.caption, color: colors.textSecondary, marginTop: 2 },
  details: {
    marginHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    gap: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  detailRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: spacing.md,
  },
  detailLabel: { ...typography.bodySmall, color: colors.textSecondary },
  value: {
    ...typography.bodySmall,
    fontWeight: "700",
    color: colors.textPrimary,
    flexShrink: 1,
    textAlign: "right",
  },
  actions: {
    flexDirection: "row",
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  action: { ...inline, flex: 1, justifyContent: "center", paddingVertical: 13 },
  actionText: {
    ...typography.bodySmall,
    fontWeight: "700",
    color: colors.primaryDark,
  },
});
