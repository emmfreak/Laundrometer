import { useState } from "react";
import {
  View,
  Text,
  TextInput,
  Pressable,
  Image,
  ScrollView,
  StyleSheet,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  isCameraAvailable,
  takePhoto,
  pickFromLibrary,
  pasteFromClipboard,
  type PickedImage,
} from "../src/lib/imageInput";
import { downscaleImage } from "../src/lib/downscale";
import { describeItem } from "../src/lib/describeClient";
import { createItem } from "../src/db/items";
import { CATEGORIES, type Category } from "../src/types";
import { colors, spacing, radius, font } from "../src/theme";

type Phase = "choose" | "analyzing" | "form";

export default function AddItemScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const [phase, setPhase] = useState<Phase>("choose");
  const [previewUri, setPreviewUri] = useState<string | null>(null);
  const [base64, setBase64] = useState<string>("");
  const [mediaType, setMediaType] = useState("image/jpeg");
  const [notice, setNotice] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  // Editable description fields.
  const [name, setName] = useState("");
  const [category, setCategory] = useState<Category>("other");
  const [primaryColor, setPrimaryColor] = useState("");
  const [secondaryColor, setSecondaryColor] = useState("");
  const [pattern, setPattern] = useState("");
  const [notes, setNotes] = useState("");

  async function handlePicked(picked: PickedImage | null) {
    if (!picked) return; // user cancelled
    setNotice(null);
    setPhase("analyzing");

    // 1) Downscale + compress (keeps token cost + upload small).
    let down;
    try {
      down = await downscaleImage(picked.uri, picked.width, picked.height);
    } catch {
      setNotice("Couldn't process that image. Try another.");
      setPhase("choose");
      return;
    }
    setPreviewUri(down.dataUri);
    setBase64(down.base64);
    setMediaType(down.mediaType);

    // 2) Ask the AI to name it. On any failure, fall back to manual entry.
    const result = await describeItem(down);
    if (result.ok) {
      const d = result.description;
      setName(d.name);
      setCategory(d.category);
      setPrimaryColor(d.primaryColor);
      setSecondaryColor(d.secondaryColor ?? "");
      setPattern(d.pattern);
      setNotes(d.notes);
    } else {
      setName("");
      setNotice(
        result.code === "no_key"
          ? "No API key set on the server — you can still name this item yourself."
          : `Couldn't auto-name this (${result.code}). Add a name yourself and save.`
      );
    }
    setPhase("form");
  }

  async function handleSave() {
    if (!previewUri || !base64) return;
    setSaving(true);
    try {
      await createItem({
        name: name.trim() || "Untitled item",
        category,
        primaryColor: primaryColor.trim(),
        secondaryColor: secondaryColor.trim() ? secondaryColor.trim() : null,
        pattern: pattern.trim(),
        notes: notes.trim(),
        photoUri: previewUri,
      });
      router.back();
    } finally {
      setSaving(false);
    }
  }

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView
        style={styles.container}
        contentContainerStyle={{ padding: spacing.lg, paddingBottom: insets.bottom + spacing.xxl }}
        keyboardShouldPersistTaps="handled"
      >
        {notice && (
          <View style={styles.notice}>
            <Text style={styles.noticeText}>{notice}</Text>
          </View>
        )}

        {previewUri && (
          <Image source={{ uri: previewUri }} style={styles.preview} />
        )}

        {phase === "choose" && <ChoosePanel onPicked={handlePicked} onNotice={setNotice} />}

        {phase === "analyzing" && (
          <View style={styles.analyzing}>
            <ActivityIndicator color={colors.primary} />
            <Text style={styles.analyzingText}>Naming your item…</Text>
          </View>
        )}

        {phase === "form" && (
          <View style={{ gap: spacing.md }}>
            <Field label="Name">
              <TextInput
                style={styles.input}
                value={name}
                onChangeText={setName}
                placeholder="e.g. black jacket with white sleeve decals"
                placeholderTextColor={colors.textMuted}
              />
            </Field>

            <Field label="Category">
              <View style={styles.chips}>
                {CATEGORIES.map((c) => (
                  <Pressable
                    key={c}
                    onPress={() => setCategory(c)}
                    style={[styles.chip, category === c && styles.chipActive]}
                  >
                    <Text
                      style={[styles.chipText, category === c && styles.chipTextActive]}
                    >
                      {c}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </Field>

            <Row>
              <Field label="Primary color" flex>
                <TextInput
                  style={styles.input}
                  value={primaryColor}
                  onChangeText={setPrimaryColor}
                  placeholder="black"
                  placeholderTextColor={colors.textMuted}
                />
              </Field>
              <Field label="Secondary color" flex>
                <TextInput
                  style={styles.input}
                  value={secondaryColor}
                  onChangeText={setSecondaryColor}
                  placeholder="white"
                  placeholderTextColor={colors.textMuted}
                />
              </Field>
            </Row>

            <Field label="Pattern">
              <TextInput
                style={styles.input}
                value={pattern}
                onChangeText={setPattern}
                placeholder="solid, striped, floral…"
                placeholderTextColor={colors.textMuted}
              />
            </Field>

            <Field label="Notes">
              <TextInput
                style={[styles.input, styles.multiline]}
                value={notes}
                onChangeText={setNotes}
                placeholder="anything worth remembering"
                placeholderTextColor={colors.textMuted}
                multiline
              />
            </Field>

            <Pressable
              style={[styles.primaryBtn, saving && styles.btnDisabled]}
              onPress={handleSave}
              disabled={saving}
            >
              {saving ? (
                <ActivityIndicator color={colors.primaryText} />
              ) : (
                <Text style={styles.primaryBtnText}>Save to wardrobe</Text>
              )}
            </Pressable>
          </View>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function ChoosePanel({
  onPicked,
  onNotice,
}: {
  onPicked: (p: PickedImage | null) => void;
  onNotice: (msg: string | null) => void;
}) {
  return (
    <View style={{ gap: spacing.md }}>
      <Text style={styles.lead}>
        Take, upload, or paste a photo of one clothing item.
      </Text>

      {isCameraAvailable() && (
        <BigButton
          label="📷  Take a photo"
          onPress={async () => onPicked(await takePhoto())}
        />
      )}
      <BigButton
        label="🖼  Upload from library"
        onPress={async () => onPicked(await pickFromLibrary())}
      />
      <BigButton
        label="📋  Paste from clipboard"
        secondary
        onPress={async () => {
          const pasted = await pasteFromClipboard();
          if (!pasted) {
            onNotice("No image found on the clipboard. Copy an image first.");
            return;
          }
          onPicked(pasted);
        }}
      />
      {!isCameraAvailable() && (
        <Text style={styles.hint}>
          No camera here (browser preview) — upload or paste an image to test the
          full flow.
        </Text>
      )}
    </View>
  );
}

function BigButton({
  label,
  onPress,
  secondary,
}: {
  label: string;
  onPress: () => void;
  secondary?: boolean;
}) {
  return (
    <Pressable
      style={[styles.bigBtn, secondary && styles.bigBtnSecondary]}
      onPress={onPress}
    >
      <Text style={[styles.bigBtnText, secondary && styles.bigBtnTextSecondary]}>
        {label}
      </Text>
    </Pressable>
  );
}

function Field({
  label,
  children,
  flex,
}: {
  label: string;
  children: React.ReactNode;
  flex?: boolean;
}) {
  return (
    <View style={[{ gap: spacing.xs }, flex && { flex: 1 }]}>
      <Text style={styles.fieldLabel}>{label}</Text>
      {children}
    </View>
  );
}

function Row({ children }: { children: React.ReactNode }) {
  return <View style={styles.row}>{children}</View>;
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  lead: { fontSize: font.body, color: colors.textMuted, marginBottom: spacing.xs },
  hint: {
    fontSize: font.small,
    color: colors.textMuted,
    textAlign: "center",
    marginTop: spacing.sm,
    lineHeight: 19,
  },
  preview: {
    width: "100%",
    height: 240,
    borderRadius: radius.lg,
    backgroundColor: colors.border,
    marginBottom: spacing.lg,
  },
  analyzing: { alignItems: "center", gap: spacing.sm, paddingVertical: spacing.xl },
  analyzingText: { color: colors.textMuted, fontSize: font.body },
  notice: {
    backgroundColor: colors.gettingThereBg,
    borderRadius: radius.md,
    padding: spacing.md,
    marginBottom: spacing.lg,
  },
  noticeText: { color: colors.gettingThere, fontSize: font.small, lineHeight: 19 },
  bigBtn: {
    backgroundColor: colors.primary,
    borderRadius: radius.lg,
    paddingVertical: spacing.lg,
    alignItems: "center",
  },
  bigBtnSecondary: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  bigBtnText: { color: colors.primaryText, fontSize: font.body, fontWeight: "700" },
  bigBtnTextSecondary: { color: colors.text },
  fieldLabel: { fontSize: font.small, fontWeight: "700", color: colors.textMuted },
  input: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    fontSize: font.body,
    color: colors.text,
  },
  multiline: { minHeight: 72, textAlignVertical: "top" },
  row: { flexDirection: "row", gap: spacing.md },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
  chip: {
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  chipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipText: { color: colors.text, textTransform: "capitalize", fontSize: font.small },
  chipTextActive: { color: colors.primaryText, fontWeight: "700" },
  primaryBtn: {
    backgroundColor: colors.primary,
    borderRadius: radius.pill,
    paddingVertical: spacing.md,
    alignItems: "center",
    marginTop: spacing.sm,
  },
  primaryBtnText: { color: colors.primaryText, fontSize: font.body, fontWeight: "700" },
  btnDisabled: { opacity: 0.6 },
});
