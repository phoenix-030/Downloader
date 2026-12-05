import React, { useMemo, useState } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { AppHeader } from "@/components/common/AppHeader";
import { GradientButton } from "@/components/common/GradientButton";
import { ProgressBar } from "@/components/common/ProgressBar";
import { ConfirmDialog } from "@/components/common/ConfirmDialog";
import { useAppTheme } from "@/theme/ThemeProvider";
import { useMediaStore } from "@/store/useMediaStore";
import { useDownloadStore } from "@/store/useDownloadStore";
import { useAppStore } from "@/store/useAppStore";
import { FileStorageService } from "@/services/FileStorageService";
import { Radii, Spacing, Typography } from "@/theme/tokens";
import { formatBytes } from "@/utils/formatters";

export default function StorageManagementScreen() {
  const { colors } = useAppTheme();
  const items = useMediaStore((s) => s.items);
  const clearCompleted = useDownloadStore((s) => s.clearCompleted);
  const showToast = useAppStore((s) => s.showToast);

  const [confirmClear, setConfirmClear] = useState(false);

  const stats = useMemo(() => {
    const video = items
      .filter((i) => i.fileType === "video")
      .reduce((s, i) => s + i.fileSize, 0);
    const audio = items
      .filter((i) => i.fileType === "audio")
      .reduce((s, i) => s + i.fileSize, 0);
    const image = items
      .filter((i) => i.fileType === "image")
      .reduce((s, i) => s + i.fileSize, 0);
    const other = items
      .filter((i) => i.fileType === "other")
      .reduce((s, i) => s + i.fileSize, 0);
    const totalUsed = video + audio + image + other;
    const free = FileStorageService.getAvailableDiskBytes();
    const totalDisk = FileStorageService.getTotalDiskBytes();
    return { video, audio, image, other, totalUsed, free, totalDisk };
  }, [items]);

  const diskRatio =
    stats.totalDisk > 0 ? (stats.totalDisk - stats.free) / stats.totalDisk : 0;

  return (
    <SafeAreaView
      style={[styles.container, { backgroundColor: colors.background }]}
    >
      <AppHeader title="Storage Management" />
      <ScrollView contentContainerStyle={styles.content}>
        <View
          style={[
            styles.card,
            { backgroundColor: colors.card, borderColor: colors.border },
          ]}
        >
          <Text style={[styles.cardTitle, { color: colors.text }]}>
            App Downloads Usage
          </Text>
          <Text style={[styles.bigStat, { color: colors.primary }]}>
            {formatBytes(stats.totalUsed)}
          </Text>
          <ProgressBar progress={diskRatio} height={6} />
          <Text style={[styles.sub, { color: colors.textSecondary }]}>
            {stats.free > 0
              ? `${formatBytes(stats.free)} available on device`
              : "Device storage info"}
          </Text>
        </View>

        <View
          style={[
            styles.card,
            { backgroundColor: colors.card, borderColor: colors.border },
          ]}
        >
          <BreakdownRow
            label="Videos"
            value={formatBytes(stats.video)}
            color="#873BFF"
          />
          <BreakdownRow
            label="Music & Audio"
            value={formatBytes(stats.audio)}
            color="#D9268E"
          />
          <BreakdownRow
            label="Images"
            value={formatBytes(stats.image)}
            color="#22C55E"
          />
          <BreakdownRow
            label="Other Files"
            value={formatBytes(stats.other)}
            color="#FF8B35"
          />
        </View>

        <GradientButton
          title="Clear Completed Download History"
          variant="secondary"
          onPress={() => setConfirmClear(true)}
        />
      </ScrollView>

      <ConfirmDialog
        visible={confirmClear}
        title="Clear Download History"
        message="Removes completed records from the Downloads tab while keeping your media files in the Library."
        confirmLabel="Clear"
        onCancel={() => setConfirmClear(false)}
        onConfirm={async () => {
          setConfirmClear(false);
          await clearCompleted();
          showToast("Completed download history cleared", "success");
        }}
      />
    </SafeAreaView>
  );
}

function BreakdownRow({
  label,
  value,
  color,
}: {
  label: string;
  value: string;
  color: string;
}) {
  const { colors } = useAppTheme();
  return (
    <View style={styles.row}>
      <View style={styles.rowLeft}>
        <View style={[styles.dot, { backgroundColor: color }]} />
        <Text style={[styles.rowLabel, { color: colors.text }]}>{label}</Text>
      </View>
      <Text style={[styles.rowValue, { color: colors.textSecondary }]}>
        {value}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: Spacing.lg, gap: Spacing.lg },
  card: {
    borderRadius: Radii.lg,
    borderWidth: 1,
    padding: Spacing.lg,
    gap: Spacing.md,
  },
  cardTitle: { ...Typography.bodySemibold },
  bigStat: { ...Typography.hero },
  sub: { ...Typography.caption },
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  rowLeft: { flexDirection: "row", alignItems: "center", gap: Spacing.sm },
  dot: { width: 10, height: 10, borderRadius: 5 },
  rowLabel: { ...Typography.bodyMedium },
  rowValue: { ...Typography.body },
});
