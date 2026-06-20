import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { colors, font } from "../src/theme";

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: colors.bg },
          headerTintColor: colors.text,
          headerTitleStyle: { fontWeight: "700", fontSize: font.heading },
          contentStyle: { backgroundColor: colors.bg },
          headerShadowVisible: false,
        }}
      >
        <Stack.Screen name="index" options={{ title: "Laundrometer" }} />
        <Stack.Screen name="add" options={{ title: "Add an item", presentation: "modal" }} />
        <Stack.Screen name="item/[id]" options={{ title: "Item" }} />
      </Stack>
    </SafeAreaProvider>
  );
}
