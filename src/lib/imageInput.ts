/**
 * Image capture with graceful degradation.
 *
 * Priority order, based on what the platform offers:
 *   live camera  ->  file upload  ->  clipboard paste
 *
 * All three produce the same `PickedImage`, which feeds the single
 * downscale -> AI -> save pipeline.
 */
import { Platform } from "react-native";
import * as ImagePicker from "expo-image-picker";
import * as Clipboard from "expo-clipboard";

export interface PickedImage {
  /** Local file URI (native) or data: URI (web / clipboard). */
  uri: string;
  /** May be 0 if the platform didn't report dimensions. */
  width: number;
  height: number;
}

/**
 * Whether a real device camera is available. Browser preview reports false so
 * the UI falls back to upload/paste; a phone via Expo Go reports true.
 */
export function isCameraAvailable(): boolean {
  return Platform.OS !== "web";
}

/** Take a photo with the device camera. Returns null if cancelled/denied. */
export async function takePhoto(): Promise<PickedImage | null> {
  const perm = await ImagePicker.requestCameraPermissionsAsync();
  if (!perm.granted) return null;

  const result = await ImagePicker.launchCameraAsync({
    mediaTypes: "images",
    quality: 1,
  });
  return assetToPicked(result);
}

/** Pick an existing image file. Works in browser preview and on device. */
export async function pickFromLibrary(): Promise<PickedImage | null> {
  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: "images",
    quality: 1,
  });
  return assetToPicked(result);
}

/** True if the clipboard currently holds an image. */
export async function clipboardHasImage(): Promise<boolean> {
  try {
    return await Clipboard.hasImageAsync();
  } catch {
    return false;
  }
}

/**
 * Paste an image from the clipboard (handy for quick testing in the browser).
 * Returns null if the clipboard has no image or access is denied.
 */
export async function pasteFromClipboard(): Promise<PickedImage | null> {
  const img = await Clipboard.getImageAsync({ format: "jpeg" });
  if (!img?.data) return null;
  return {
    uri: img.data, // already a data: URI
    width: img.size?.width ?? 0,
    height: img.size?.height ?? 0,
  };
}

function assetToPicked(result: ImagePicker.ImagePickerResult): PickedImage | null {
  if (result.canceled || result.assets.length === 0) return null;
  const a = result.assets[0];
  return { uri: a.uri, width: a.width ?? 0, height: a.height ?? 0 };
}
