import { useCallback, useState } from "react";
import {
  View,
  Text,
  Image,
  ScrollView,
  Pressable,
  StyleSheet,
  ActivityIndicator,
} from "react-native";
import { useLocalSearchParams, useRouter, useFocusEffect } from "expo-router";
import StatusBadge from "../../src/components/StatusBadge";
import { getItem, deleteItem } from "../../src/db/items";
import { colors, spacing, radius, font } from "../../src/theme";
import type { ClothingItem } from "../../src/types";

export default function ItemDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const [item, setItem] = useState<ClothingItem | null | undefined>(undefined);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      getItem(Number(id)).then((row) => {
        if (active) setItem(row);
      });
      return () => {
        active = false;
      };
    }, [id])
  );

  if (item === undefined) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={colors.primary} />
      </View>
    );
  }
  if (item === null) {
    return (
      <View style={styles.center}>
        <Text style={styles.muted}>This item no longer exists.</Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ padding: spacing.lg }}>
      <Image source={{ uri: item.photoUri }} style={styles.photo} />
      <Text style={styles.name}>{item.name}</Text>
      <Text style={styles.category}>{item.category}</Text>
      <View style={{ marginVertical: spacing.md }}>
        <StatusBadge item={item} />
      </View>

      <DetailRow label="Wears since wash" value={`${item.wearsSinceWash} / ${item.wearThreshold}`} />
      <DetailRow label="Primary color" value={item.primaryColor || "—"} />
      <DetailRow label="Secondary color" value={item.secondaryColor || "—"} />
      <DetailRow label="Pattern" value={item.pattern || "—"} />
      <DetailRow label="Last worn" value={formatDate(item.lastWornAt)} />
      <DetailRow label="Last washed" value={formatDate(item.lastWashedAt)} />
      {item.notes ? <DetailRow label="Notes" value={item.notes} /> : null}

      <View style={styles.comingSoon}>
        <Text style={styles.comingSoonText}>
          Wash/wear controls (+1 wear, mark washed, editable dates and threshold)
          arrive in the next milestone.
        </Text>
      </View>

      <Pressable
        style={styles.deleteBtn}
        onPress={async () => {
          await deleteItem(item.id);
          router.back();
        }}
      >
        <Text style={styles.deleteText}>Delete item</Text>
      </Pressable>
    </ScrollView>
  );
}

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.detailRow}>
      <Text style={styles.detailLabel}>{label}</Text>
      <Text style={styles.detailValue}>{value}</Text>
    </View>
  );
}

function formatDate(iso: string | null): string {
  if (!iso) return "Never";
  return new Date(iso).toLocaleDateString();
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.bg,
  },
  muted: { color: colors.textMuted, fontSize: font.body },
  photo: {
    width: "100%",
    height: 280,
    borderRadius: radius.lg,
    backgroundColor: colors.border,
    marginBottom: spacing.lg,
  },
  name: { fontSize: font.title, fontWeight: "800", color: colors.text },
  category: {
    fontSize: font.body,
    color: colors.textMuted,
    textTransform: "capitalize",
    marginTop: spacing.xs,
  },
  detailRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    gap: spacing.lg,
  },
  detailLabel: { fontSize: font.body, color: colors.textMuted },
  detailValue: {
    fontSize: font.body,
    color: colors.text,
    fontWeight: "600",
    flexShrink: 1,
    textAlign: "right",
  },
  comingSoon: {
    backgroundColor: colors.cleanBg,
    borderRadius: radius.md,
    padding: spacing.md,
    marginTop: spacing.lg,
  },
  comingSoonText: { color: colors.clean, fontSize: font.small, lineHeight: 19 },
  deleteBtn: { padding: spacing.lg, alignItems: "center", marginTop: spacing.sm },
  deleteText: { color: colors.danger, fontSize: font.body, fontWeight: "700" },
});
