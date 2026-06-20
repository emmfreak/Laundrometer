import { View, Text, Image, Pressable, StyleSheet } from "react-native";
import { Link } from "expo-router";
import StatusBadge from "./StatusBadge";
import { colors, radius, spacing, font } from "../theme";
import type { ClothingItem } from "../types";

export default function ItemCard({ item }: { item: ClothingItem }) {
  return (
    <Link href={{ pathname: "/item/[id]", params: { id: item.id } }} asChild>
      <Pressable style={styles.card}>
        <Image source={{ uri: item.photoUri }} style={styles.photo} />
        <View style={styles.body}>
          <Text style={styles.name} numberOfLines={1}>
            {item.name}
          </Text>
          <Text style={styles.category}>{item.category}</Text>
          <StatusBadge item={item} />
        </View>
      </Pressable>
    </Link>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: "row",
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    gap: spacing.md,
    alignItems: "center",
  },
  photo: {
    width: 64,
    height: 64,
    borderRadius: radius.md,
    backgroundColor: colors.border,
  },
  body: { flex: 1, gap: spacing.xs },
  name: { fontSize: font.body, fontWeight: "700", color: colors.text },
  category: {
    fontSize: font.small,
    color: colors.textMuted,
    textTransform: "capitalize",
  },
});
