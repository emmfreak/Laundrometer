# Laundrometer

A wardrobe + laundry/wear tracker. Add a clothing item by photo, an AI vision
model names it, and (coming next) you track when it was last worn and washed and
whether it needs a wash.

Built with **Expo (React Native) + TypeScript**, **expo-router**, and
**expo-sqlite**. The Anthropic API key lives only in a server-side API route,
never in the app.

---

## Milestone 1 (current): add an item end-to-end

Working now: take/upload/paste a photo → it's downscaled → sent to our server
route → Claude Haiku names it → you confirm/edit → it's saved to SQLite and
shows up in your wardrobe. Wear/wash tracking lands in Milestone 2.

---

## First-time setup

You need **Node** (you have it) — that's it for browser testing.

```bash
# 1. Install dependencies
npm install

# 2. Create your local secrets file from the template
cp .env.example .env
```

Then open `.env` and paste your Anthropic API key (from
https://console.anthropic.com/ → API Keys):

```
ANTHROPIC_API_KEY=sk-ant-...your key...
```

`.env` is gitignored — it will never be committed.

> No key yet? The app still runs. The AI naming step will report "no key" and
> let you name items manually.

## Run it (browser — easiest)

```bash
npx expo start
```

Then press **`w`** to open the web preview in your browser. Use **Upload from
library** or **Paste from clipboard** to add an item (the browser has no camera,
so those are the paths to test).

## Run it on your Android phone (camera)

Install **Expo Go** from the Play Store, run `npx expo start`, and scan the QR
code. The camera button appears automatically on a real device. (We'll do a
proper emulator walkthrough in a later milestone.)

---

## Cost & safety notes

- **Key is server-only.** The app POSTs the image to `app/api/describe-item+api.ts`
  (a server route); that route holds the key and calls Anthropic. The key is
  never in the app bundle.
- **Images are downscaled** to ~512px / JPEG before sending, to keep token cost
  low (`src/lib/downscale.ts`).
- **Cheap model**, set in one place: `MODEL` in `app/api/describe-item+api.ts`
  (currently `claude-haiku-4-5`).
- **Dev spend guardrail.** The API route caps calls per minute and per server
  session so a bug or loop can't run up uncapped API calls. Tune via
  `DESCRIBE_RATE_PER_MINUTE` and `DESCRIBE_MAX_TOTAL` in `.env`.

## Project layout

```
app/
  _layout.tsx                 navigation shell
  index.tsx                   wardrobe list (home)
  add.tsx                     add item: camera/upload/paste -> AI -> save
  item/[id].tsx               item detail (read-only for now)
  api/describe-item+api.ts    SERVER route: holds key, calls Anthropic
src/
  db/                         expo-sqlite schema + item CRUD/wear-wash ops
  lib/                        image input, downscale, AI client, status logic
  components/                 ItemCard, StatusBadge
  theme.ts, types.ts
```
