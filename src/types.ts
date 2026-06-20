/** Shared domain types for Laundrometer. */

export type Category =
  | "top"
  | "bottom"
  | "outerwear"
  | "footwear"
  | "accessory"
  | "other";

export const CATEGORIES: Category[] = [
  "top",
  "bottom",
  "outerwear",
  "footwear",
  "accessory",
  "other",
];

/** Shape the AI vision model is asked to return (all fields validated on save). */
export interface ItemDescription {
  name: string;
  category: Category;
  primaryColor: string;
  secondaryColor: string | null;
  pattern: string;
  notes: string;
}

/** A saved clothing item as stored in SQLite. */
export interface ClothingItem {
  id: number;
  name: string;
  category: Category;
  primaryColor: string;
  secondaryColor: string | null;
  pattern: string;
  notes: string;
  /** Local file URI (native) or data URI (web) of the garment photo. */
  photoUri: string;
  /** Wears accumulated since the last wash. */
  wearsSinceWash: number;
  /** How many wears before this item should be washed. */
  wearThreshold: number;
  /** ISO timestamp, or null if never recorded. */
  lastWashedAt: string | null;
  lastWornAt: string | null;
  createdAt: string;
}

/** Fields supplied when creating an item (the rest get sensible defaults). */
export interface NewItemInput extends ItemDescription {
  photoUri: string;
  wearThreshold?: number;
}
