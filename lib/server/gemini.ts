import "server-only";

/**
 * Gemini intent parsing for AI Search / For You (server-only).
 * The user's free-text plot/mood description is turned into structured
 * intent { genres, mood, minutesMax, searchTerms } by Gemini when a key
 * is available (env GEMINI_API_KEY, or the visitor's own key sent in the
 * x-gemini-key header from Settings → Integrations). Without a key or on
 * any failure this returns null and callers fall back to local keyword
 * matching — AI features never hard-depend on Gemini.
 */
export interface GeminiIntent {
  genres: string[];
  mood: string;
  minutesMax: number | null;
  searchTerms: string[];
}

const GENRE_WORDS = [
  "Action", "Adventure", "Animation", "Comedy", "Crime", "Documentary", "Drama",
  "Family", "Fantasy", "History", "Horror", "Music", "Mystery", "Romance",
  "Science Fiction", "Thriller", "War", "Western",
];

// Cap how often the server's own GEMINI_API_KEY can be spent per isolate
// (anonymous visitors cannot drain the quota in a burst). Visitors who paste
// their own key in Settings are not counted.
const SERVER_KEY_WINDOW_MS = 10 * 60 * 1000;
const SERVER_KEY_MAX_CALLS = 60;
const serverKeyCalls: number[] = [];

function consumeServerKeyBudget(now: number): boolean {
  while (serverKeyCalls.length > 0 && now - serverKeyCalls[0] > SERVER_KEY_WINDOW_MS) serverKeyCalls.shift();
  if (serverKeyCalls.length >= SERVER_KEY_MAX_CALLS) return false;
  serverKeyCalls.push(now);
  return true;
}

export async function geminiIntent(query: string, apiKeyOverride?: string | null): Promise<GeminiIntent | null> {
  const userKey = apiKeyOverride?.trim();
  // Basic shape check for visitor-supplied keys before forwarding them.
  if (userKey && !/^[A-Za-z0-9_-]{20,120}$/.test(userKey)) return null;
  const envKey = process.env.GEMINI_API_KEY?.trim();
  const apiKey = userKey || envKey;
  if (!apiKey) return null;
  if (!userKey && !consumeServerKeyBudget(Date.now())) return null;

  const prompt = [
    "You parse a movie recommendation request into structured intent.",
    `User request: "${query.slice(0, 400)}"`,
    "Reply with ONLY a JSON object, no prose, shaped exactly:",
    '{"genres": string[], "mood": string, "minutesMax": number|null, "searchTerms": string[]}',
    `genres: pick only from [${GENRE_WORDS.join(", ")}], best matches first, empty if none fit.`,
    "mood: 2-4 word mood in lowercase (e.g. 'dark gritty slow-burn'), or empty string.",
    "minutesMax: maximum runtime in minutes if the user implies a length limit (short/quick/under/X minutes), otherwise null.",
    "searchTerms: 3-8 concrete plot/theme keywords from the request (nouns/themes, no stopwords).",
  ].join("\n");

  try {
    const res = await fetch(
      "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent",
      {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { temperature: 0.2, responseMimeType: "application/json" },
        }),
        signal: AbortSignal.timeout(7000),
        cache: "no-store",
      },
    );
    if (!res.ok) return null;
    const data = (await res.json()) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    };
    const text = data.candidates?.[0]?.content?.parts?.[0]?.text ?? "";
    const cleaned = text.replace(/```json|```/g, "").trim();
    const parsed = JSON.parse(cleaned) as Partial<GeminiIntent>;
    const genres = (Array.isArray(parsed.genres) ? parsed.genres : [])
      .map((g) => GENRE_WORDS.find((w) => w.toLowerCase() === String(g).toLowerCase()))
      .filter((g): g is string => Boolean(g))
      .slice(0, 3);
    const searchTerms = (Array.isArray(parsed.searchTerms) ? parsed.searchTerms : [])
      .map((t) => String(t).toLowerCase().trim())
      .filter(Boolean)
      .slice(0, 8);
    return {
      genres,
      mood: typeof parsed.mood === "string" ? parsed.mood : "",
      minutesMax:
        typeof parsed.minutesMax === "number" && parsed.minutesMax > 30 && parsed.minutesMax < 400
          ? parsed.minutesMax
          : null,
      searchTerms,
    };
  } catch {
    return null;
  }
}
