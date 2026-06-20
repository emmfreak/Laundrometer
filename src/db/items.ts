/** CRUD + wear/wash operations for clothing items. */
import { getDb, DEFAULT_WEAR_THRESHOLD } from "./schema";
import type { ClothingItem, NewItemInput } from "../types";

const nowIso = () => new Date().toISOString();

/** Insert a new item and return the saved row. */
export async function createItem(input: NewItemInput): Promise<ClothingItem> {
  const db = await getDb();
  const createdAt = nowIso();
  const threshold = input.wearThreshold ?? DEFAULT_WEAR_THRESHOLD;

  const result = await db.runAsync(
    `INSERT INTO items
       (name, category, primaryColor, secondaryColor, pattern, notes,
        photoUri, wearsSinceWash, wearThreshold, lastWashedAt, lastWornAt, createdAt)
     VALUES (?, ?, ?, ?, ?, ?, ?, 0, ?, NULL, NULL, ?)`,
    [
      input.name,
      input.category,
      input.primaryColor,
      input.secondaryColor,
      input.pattern,
      input.notes,
      input.photoUri,
      threshold,
      createdAt,
    ]
  );

  const item = await getItem(result.lastInsertRowId);
  if (!item) throw new Error("Failed to read back inserted item");
  return item;
}

/** All items, newest first. */
export async function listItems(): Promise<ClothingItem[]> {
  const db = await getDb();
  return db.getAllAsync<ClothingItem>(
    "SELECT * FROM items ORDER BY createdAt DESC"
  );
}

/** A single item by id, or null. */
export async function getItem(id: number): Promise<ClothingItem | null> {
  const db = await getDb();
  const row = await db.getFirstAsync<ClothingItem>(
    "SELECT * FROM items WHERE id = ?",
    [id]
  );
  return row ?? null;
}

export async function deleteItem(id: number): Promise<void> {
  const db = await getDb();
  await db.runAsync("DELETE FROM items WHERE id = ?", [id]);
}

/** +1 wear and set last-worn to now. Returns the updated item. */
export async function incrementWear(id: number): Promise<ClothingItem | null> {
  const db = await getDb();
  await db.runAsync(
    "UPDATE items SET wearsSinceWash = wearsSinceWash + 1, lastWornAt = ? WHERE id = ?",
    [nowIso(), id]
  );
  return getItem(id);
}

/** Bump wear + last-worn for several items in one transaction (Log Outfit). */
export async function logOutfit(ids: number[]): Promise<void> {
  if (ids.length === 0) return;
  const db = await getDb();
  const worn = nowIso();
  await db.withTransactionAsync(async () => {
    for (const id of ids) {
      await db.runAsync(
        "UPDATE items SET wearsSinceWash = wearsSinceWash + 1, lastWornAt = ? WHERE id = ?",
        [worn, id]
      );
    }
  });
}

/** Mark as washed now: reset the wear counter and stamp last-washed. */
export async function markWashed(id: number): Promise<ClothingItem | null> {
  const db = await getDb();
  await db.runAsync(
    "UPDATE items SET wearsSinceWash = 0, lastWashedAt = ? WHERE id = ?",
    [nowIso(), id]
  );
  return getItem(id);
}

export async function setLastWashedAt(
  id: number,
  iso: string | null
): Promise<ClothingItem | null> {
  const db = await getDb();
  await db.runAsync("UPDATE items SET lastWashedAt = ? WHERE id = ?", [iso, id]);
  return getItem(id);
}

export async function setLastWornAt(
  id: number,
  iso: string | null
): Promise<ClothingItem | null> {
  const db = await getDb();
  await db.runAsync("UPDATE items SET lastWornAt = ? WHERE id = ?", [iso, id]);
  return getItem(id);
}

export async function setWearThreshold(
  id: number,
  threshold: number
): Promise<ClothingItem | null> {
  const db = await getDb();
  await db.runAsync("UPDATE items SET wearThreshold = ? WHERE id = ?", [
    Math.max(1, Math.round(threshold)),
    id,
  ]);
  return getItem(id);
}

export async function setWearsSinceWash(
  id: number,
  wears: number
): Promise<ClothingItem | null> {
  const db = await getDb();
  await db.runAsync("UPDATE items SET wearsSinceWash = ? WHERE id = ?", [
    Math.max(0, Math.round(wears)),
    id,
  ]);
  return getItem(id);
}
