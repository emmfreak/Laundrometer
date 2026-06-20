import { View, Text, StyleSheet } from "react-native";
import { getStatus } from "../lib/status";
import { radius, spacing, font } from "../theme";
import type { ClothingItem } from "../types";

export default function StatusBadge({
  item,
}: {
  item: Pick<ClothingItem, "wearsSinceWash" | "wearThreshold">;
}) {
  const status = getStatus(item);
  return (
    <View style={[styles.badge, { backgroundColor: status.bg }]}>
      <View style={[styles.dot, { backgroundColor: status.color }]} />
      <Text style={[styles.label, { color: status.color }]}>{status.label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.sm,
    borderRadius: radius.pill,
    gap: spacing.xs,
  },
  dot: { width: 8, height: 8, borderRadius: 4 },
  label: { fontSize: font.small, fontWeight: "700" },
});
