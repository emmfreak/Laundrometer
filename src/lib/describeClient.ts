/**
 * Client-side wrapper around our server route POST /api/describe-item.
 *
 * The app never holds the API key — it sends a downscaled image to our own
 * endpoint and gets back a structured description (or a typed failure so the
 * UI can fall back to manual entry).
 */
import { Platform } from "react-native";
import Constants from "expo-constants";
import type { ItemDescription } from "../types";
import type { DownscaledImage } from "./downscale";

export type DescribeResult =
  | { ok: true; description: ItemDescription }
  | { ok: false; code: string; message: string };

/**
 * Resolve the base URL for our API route.
 *  - Web: relative path (same origin as the served app).
 *  - Native dev: derive from the Expo dev server host so the phone/emulator can
 *    reach the API route running on your computer.
 */
function apiBaseUrl(): string {
  if (Platform.OS === "web") return "";

  // e.g. "192.168.1.20:8081" in dev.
  const hostUri =
    Constants.expoConfig?.hostUri ??
    (Constants as any)?.expoGoConfig?.debuggerHost;
  if (hostUri) return `http://${hostUri}`;
  return ""; // last resort; will surface as a network error -> manual fallback
}

export async function describeItem(
  image: DownscaledImage
): Promise<DescribeResult> {
  try {
    const res = await fetch(`${apiBaseUrl()}/api/describe-item`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        base64: image.base64,
        mediaType: image.mediaType,
      }),
    });

    const data = await res.json().catch(() => ({}));

    if (!res.ok) {
      return {
        ok: false,
        code: data?.code ?? "http_error",
        message: data?.error ?? `Request failed (${res.status}).`,
      };
    }
    return { ok: true, description: data.description as ItemDescription };
  } catch (err) {
    return {
      ok: false,
      code: "network_error",
      message:
        err instanceof Error ? err.message : "Could not reach the AI service.",
    };
  }
}
