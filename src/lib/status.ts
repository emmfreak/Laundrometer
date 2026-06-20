/** Derives a clean / getting-there / needs-washing status from wear counts. */
import { colors } from "../theme";
import type { ClothingItem } from "../types";

export type WashStatus = "clean" | "gettingThere" | "needsWash";

export interface StatusInfo {
  status: WashStatus;
  label: string;
  /** Foreground (text/icon) color. */
  color: string;
  /** Soft background tint for badges. */
  bg: string;
}

/**
 * Status rule (per item, based on wears vs threshold):
 *   - needsWash:     wears >= threshold
 *   - gettingThere:  within 1 wear of the threshold
 *   - clean:         otherwise
 */
export function getStatus(item: Pick<ClothingItem, "wearsSinceWash" | "wearThreshold">): StatusInfo {
  const { wearsSinceWash, wearThreshold } = item;

  if (wearsSinceWash >= wearThreshold) {
    return {
      status: "needsWash",
      label: "Needs washing",
      color: colors.needsWash,
      bg: colors.needsWashBg,
    };
  }
  if (wearsSinceWash >= wearThreshold - 1) {
    return {
      status: "gettingThere",
      label: "Getting there",
      color: colors.gettingThere,
      bg: colors.gettingThereBg,
    };
  }
  return {
    status: "clean",
    label: "Clean",
    color: colors.clean,
    bg: colors.cleanBg,
  };
}

/** Wears remaining before the item needs washing (never negative). */
export function wearsLeft(item: Pick<ClothingItem, "wearsSinceWash" | "wearThreshold">): number {
  return Math.max(0, item.wearThreshold - item.wearsSinceWash);
}
