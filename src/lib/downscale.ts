/**
 * Downscale + compress an image before sending it to the AI.
 *
 * Keeping the longest edge ~512px with moderate JPEG compression keeps the
 * vision token cost (and upload size) low — we never send full-res photos.
 */
import { ImageManipulator, SaveFormat } from "expo-image-manipulator";

/** Longest-edge target, in pixels. Tune here if cost/quality needs change. */
export const MAX_EDGE = 512;
/** JPEG quality 0..1. */
export const JPEG_QUALITY = 0.7;

export interface DownscaledImage {
  /** data: URI suitable for <Image> preview and for posting to our API route. */
  dataUri: string;
  /** Raw base64 (no prefix) for the Anthropic image block. */
  base64: string;
  /** Always image/jpeg after this step. */
  mediaType: "image/jpeg";
  width: number;
  height: number;
}

/**
 * @param uri      Local file URI or base64 data URI of the source image.
 * @param srcW/srcH  Optional source dimensions (from the image picker) so we can
 *                   skip resizing images already smaller than MAX_EDGE.
 */
export async function downscaleImage(
  uri: string,
  srcW?: number,
  srcH?: number
): Promise<DownscaledImage> {
  const context = ImageManipulator.manipulate(uri);

  const longest = Math.max(srcW ?? 0, srcH ?? 0);
  // Only resize when we know the source is bigger than the target box.
  if (longest > MAX_EDGE && srcW && srcH) {
    if (srcW >= srcH) {
      context.resize({ width: MAX_EDGE });
    } else {
      context.resize({ height: MAX_EDGE });
    }
  } else if (!srcW || !srcH) {
    // Dimensions unknown (e.g. clipboard paste): clamp the width to MAX_EDGE.
    // resize preserves aspect ratio; it won't upscale beyond the source on the
    // platforms we target here, and re-encoding still compresses the payload.
    context.resize({ width: MAX_EDGE });
  }

  const rendered = await context.renderAsync();
  const result = await rendered.saveAsync({
    format: SaveFormat.JPEG,
    compress: JPEG_QUALITY,
    base64: true,
  });

  const base64 = result.base64 ?? "";
  return {
    dataUri: `data:image/jpeg;base64,${base64}`,
    base64,
    mediaType: "image/jpeg",
    width: result.width,
    height: result.height,
  };
}
