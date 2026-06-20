/**
 * SERVER-SIDE Expo Router API route: POST /api/describe-item
 *
 * This file runs on the server (Expo's server output), never in the app
 * bundle, so the Anthropic API key stays off the client and can't be
 * extracted from a published build.
 *
 * Responsibilities:
 *   - Hold ANTHROPIC_API_KEY (from env).
 *   - Enforce dev cost safeguards (per-minute + per-process caps) so a bug or
 *     render loop can't run up uncapped API calls.
 *   - Downscaled image in -> structured garment description out.
 *   - Fail safe: on any error the client still lets the user save manually.
 *
 * Architecture note: routing ALL AI calls through this single endpoint is what
 * makes it cheap to later add a server-enforced free-usage cap, a BYOK option,
 * or a paid tier — without touching the app.
 */
import type { Category, ItemDescription } from "../../src/types";
import { CATEGORIES } from "../../src/types";

// ---- Easily-changeable model constant (cheap vision tier) -------------------
const MODEL = "claude-haiku-4-5";
const ANTHROPIC_URL = "https://api.anthropic.com/v1/messages";
const MAX_TOKENS = 400;

// ---- Dev cost safeguards ----------------------------------------------------
// Defaults are deliberately conservative; override via .env if needed.
const RATE_PER_MINUTE = intFromEnv("DESCRIBE_RATE_PER_MINUTE", 10);
const MAX_TOTAL = intFromEnv("DESCRIBE_MAX_TOTAL", 200);
// Reject oversized uploads early (downscaled images are ~30-80KB of base64).
const MAX_BASE64_CHARS = 600_000; // ~450KB decoded

// In-memory state. Persists for the life of the dev server process (resets on
// restart), which is exactly the scope we want for a dev guardrail.
let totalCalls = 0;
const recentCallTimes: number[] = [];

function intFromEnv(name: string, fallback: number): number {
  const raw = process.env[name];
  const n = raw ? parseInt(raw, 10) : NaN;
  return Number.isFinite(n) && n > 0 ? n : fallback;
}

/** Returns a reason string if the request should be blocked, else null. */
function checkRateLimit(): { code: string; message: string } | null {
  const now = Date.now();

  // Drop timestamps older than 60s.
  while (recentCallTimes.length > 0 && now - recentCallTimes[0] > 60_000) {
    recentCallTimes.shift();
  }

  if (totalCalls >= MAX_TOTAL) {
    return {
      code: "total_cap_reached",
      message: `Dev safeguard: hit the per-session cap of ${MAX_TOTAL} AI calls. Restart the dev server to reset (or raise DESCRIBE_MAX_TOTAL).`,
    };
  }
  if (recentCallTimes.length >= RATE_PER_MINUTE) {
    return {
      code: "rate_limited",
      message: `Dev safeguard: more than ${RATE_PER_MINUTE} AI calls in a minute. Slow down (or raise DESCRIBE_RATE_PER_MINUTE).`,
    };
  }
  return null;
}

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

export async function POST(request: Request): Promise<Response> {
  // 1) Validate input.
  let payload: { base64?: string; mediaType?: string };
  try {
    payload = await request.json();
  } catch {
    return json({ error: "Invalid JSON body.", code: "bad_request" }, 400);
  }

  const base64 = payload.base64;
  const mediaType = payload.mediaType ?? "image/jpeg";
  if (!base64 || typeof base64 !== "string") {
    return json({ error: "Missing image data.", code: "bad_request" }, 400);
  }
  if (base64.length > MAX_BASE64_CHARS) {
    return json(
      { error: "Image too large; it should be downscaled first.", code: "too_large" },
      413
    );
  }

  // 2) Dev cost safeguard — before we spend a single token.
  const blocked = checkRateLimit();
  if (blocked) {
    return json({ error: blocked.message, code: blocked.code }, 429);
  }

  // 3) Key must be present. If not, fail clearly so the client offers manual save.
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey || apiKey === "PASTE_YOUR_KEY_HERE") {
    return json(
      {
        error:
          "Server has no ANTHROPIC_API_KEY set. Add it to .env and restart the dev server.",
        code: "no_key",
      },
      503
    );
  }

  // Count the call now (we're committed to spending tokens).
  totalCalls += 1;
  recentCallTimes.push(Date.now());

  // 4) Call Anthropic (vision + structured output).
  try {
    const description = await describeWithClaude(apiKey, base64, mediaType);
    return json({ description });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return json(
      { error: `AI request failed: ${message}`, code: "ai_error" },
      502
    );
  }
}

const SYSTEM_PROMPT = `You identify a single clothing item from a photo for a laundry/wardrobe tracker.
Return a concise, practical description. The name should be human and specific,
e.g. "black jacket with white sleeve decals" or "faded blue denim jeans".
If a field doesn't apply, use an empty string (or null for secondaryColor).
Focus only on the most prominent garment if several are visible.`;

const RESULT_SCHEMA = {
  type: "object",
  properties: {
    name: { type: "string" },
    category: { type: "string", enum: CATEGORIES },
    primaryColor: { type: "string" },
    secondaryColor: { type: ["string", "null"] },
    pattern: { type: "string" },
    notes: { type: "string" },
  },
  required: [
    "name",
    "category",
    "primaryColor",
    "secondaryColor",
    "pattern",
    "notes",
  ],
  additionalProperties: false,
} as const;

async function describeWithClaude(
  apiKey: string,
  base64: string,
  mediaType: string
): Promise<ItemDescription> {
  const res = await fetch(ANTHROPIC_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": apiKey,
      "anthropic-version": "2023-06-01",
    },
    body: JSON.stringify({
      model: MODEL,
      max_tokens: MAX_TOKENS,
      system: SYSTEM_PROMPT,
      output_config: { format: { type: "json_schema", schema: RESULT_SCHEMA } },
      messages: [
        {
          role: "user",
          content: [
            {
              type: "image",
              source: { type: "base64", media_type: mediaType, data: base64 },
            },
            { type: "text", text: "Describe this clothing item." },
          ],
        },
      ],
    }),
  });

  if (!res.ok) {
    const detail = await res.text().catch(() => "");
    throw new Error(`Anthropic ${res.status}: ${detail.slice(0, 300)}`);
  }

  const data = await res.json();
  const text: string =
    data?.content?.find((b: any) => b.type === "text")?.text ?? "";

  return parseDescription(text);
}

/**
 * Parse the model's JSON defensively. Structured output makes valid JSON very
 * likely, but we never trust it blindly — every field is coerced/clamped, and a
 * malformed response throws so the client can fall back to manual entry.
 */
function parseDescription(text: string): ItemDescription {
  let raw: any;
  try {
    raw = JSON.parse(text);
  } catch {
    // Last-ditch: pull the first {...} block out of any surrounding prose.
    const match = text.match(/\{[\s\S]*\}/);
    if (!match) throw new Error("Model did not return JSON.");
    raw = JSON.parse(match[0]);
  }

  const category: Category = CATEGORIES.includes(raw?.category)
    ? raw.category
    : "other";

  const str = (v: unknown): string => (typeof v === "string" ? v.trim() : "");
  const name = str(raw?.name) || "Untitled item";
  const secondary = str(raw?.secondaryColor);

  return {
    name,
    category,
    primaryColor: str(raw?.primaryColor),
    secondaryColor: secondary === "" ? null : secondary,
    pattern: str(raw?.pattern),
    notes: str(raw?.notes),
  };
}
