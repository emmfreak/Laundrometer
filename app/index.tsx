import { useCallback, useState } from "react";
import {
  View,
  Text,
  FlatList,
  Pressable,
  StyleSheet,
  ActivityIndicator,
} from "react-native";
import { Link, useFocusEffect } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import ItemCard from "../src/components/ItemCard";
import { listItems } from "../src/db/items";
import { colors, spacing, radius, font } from "../src/theme";
import type { ClothingItem } from "../src/types";

export default function WardrobeScreen() {
  const [items, setItems] = useState<ClothingItem[] | null>(null);
  const insets = useSafeAreaInsets();

  // Reload whenever this screen regains focus (e.g. after adding an item).
  useFocusEffect(
    useCallback(() => {
      let active = true;
      listItems().then((rows) => {
        if (active) setItems(rows);
      });
      return () => {
        active = false;
      };
    }, [])
  );

  return (
    <View style={styles.container}>
      {items === null ? (
        <View style={styles.center}>
          <ActivityIndicator color={colors.primary} />
        </View>
      ) : items.length === 0 ? (
        <EmptyState />
      ) : (
        <FlatList
          data={items}
          keyExtractor={(it) => String(it.id)}
          renderItem={({ item }) => <ItemCard item={item} />}
          contentContainerStyle={styles.list}
          ItemSeparatorComponent={() => <View style={{ height: spacing.md }} />}
        />
      )}

      <View style={[styles.fabWrap, { paddingBottom: insets.bottom + spacing.lg }]}>
        <Link href="/add" asChild>
          <Pressable style={styles.fab}>
            <Text style={styles.fabText}>+ Add item</Text>
          </Pressable>
        </Link>
      </View>
    </View>
  );
}

function EmptyState() {
  return (
    <View style={styles.center}>
      <Text style={styles.emptyTitle}>Your wardrobe is empty</Text>
      <Text style={styles.emptyBody}>
        Add a clothing item with a photo and Laundrometer will name it for you,
        then help you track when it last got worn and washed.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: spacing.xl,
    gap: spacing.sm,
  },
  list: { padding: spacing.lg, paddingBottom: 120 },
  emptyTitle: { fontSize: font.heading, fontWeight: "800", color: colors.text },
  emptyBody: {
    fontSize: font.body,
    color: colors.textMuted,
    textAlign: "center",
    lineHeight: 22,
  },
  fabWrap: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: spacing.lg,
  },
  fab: {
    backgroundColor: colors.primary,
    borderRadius: radius.pill,
    paddingVertical: spacing.md,
    alignItems: "center",
    shadowColor: "#000",
    shadowOpacity: 0.12,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 3,
  },
  fabText: { color: colors.primaryText, fontSize: font.body, fontWeight: "700" },
});
