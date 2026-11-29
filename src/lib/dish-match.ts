// Dish-name matching shared by the browser (while typing) and the server (on save).

const FILLER = new Set(["the", "a", "an", "homemade", "my", "our", "some"]);
const IE_WORDS = new Set(["cookie", "brownie", "pie", "smoothie", "blondie"]);
const PHRASE_ALIASES: ReadonlyArray<readonly [RegExp, string]> = [
  [/\bcheese cake\b/g, "cheesecake"],
  [/\bginger bread\b/g, "gingerbread"],
  [/\bcup cake\b/g, "cupcake"],
  [/\bshort bread\b/g, "shortbread"],
  [/\bpeanutbutter\b/g, "peanut butter"],
  [/\bpb\b/g, "peanut butter"],
  [/\bchoc\b/g, "chocolate"],
  [/\bchocolatechip\b/g, "chocolate chip"],
  [/\bxmas\b/g, "christmas"],
];

function singular(token: string): string {
  if (token.length <= 3) return token;
  if (token.endsWith("ies")) {
    const stem = token.slice(0, -1);
    return IE_WORDS.has(stem) ? stem : `${token.slice(0, -3)}y`;
  }
  if (/(ss|ch|sh|x)es$/.test(token)) return token.slice(0, -2);
  if (token.endsWith("s") && !token.endsWith("ss") && !token.endsWith("us")) {
    return token.slice(0, -1);
  }
  return token;
}

export function dishTokens(name: string): string[] {
  let text = name
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/['’`]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
  for (const [pattern, replacement] of PHRASE_ALIASES) text = text.replace(pattern, replacement);
  return text
    .split(/\s+/)
    .filter((t) => t.length > 0 && t !== "and" && !FILLER.has(t))
    .map(singular);
}

/** Order-independent key: "Chocolate-chip cookies" and "chocolate chip cookies" share one. */
export function normalizeDishName(name: string): string {
  return [...dishTokens(name)].sort().join(" ");
}

function editDistance(a: string, b: string): number {
  const prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    let diag = prev[0] ?? 0;
    prev[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const above = prev[j] ?? 0;
      const left = prev[j - 1] ?? 0;
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      prev[j] = Math.min(above + 1, left + 1, diag + cost);
      diag = above;
    }
  }
  return prev[b.length] ?? 0;
}

function typoOf(a: string, b: string): boolean {
  if (a === b) return true;
  const shortest = Math.min(a.length, b.length);
  if (shortest < 5) return false;
  return editDistance(a, b) <= (shortest >= 8 ? 2 : 1) && a[0] === b[0];
}

export type DishMatchKind = "exact" | "similar" | "different";

export function compareDishNames(a: string, b: string): DishMatchKind {
  const ta = [...new Set(dishTokens(a))].sort();
  const tb = [...new Set(dishTokens(b))].sort();
  if (ta.length === 0 || tb.length === 0) return "different";
  if (ta.join(" ") === tb.join(" ")) return "exact";

  const setB = new Set(tb);
  const shared = ta.filter((t) => setB.has(t)).length;
  const union = ta.length + tb.length - shared;
  // Most words in common, e.g. "double chocolate chip cookies" vs "chocolate chip cookies".
  if (shared / union >= 0.6) return "similar";
  // One name fully contained in the other, when it is specific enough (two or more words).
  const smaller = Math.min(ta.length, tb.length);
  if (smaller >= 2 && shared === smaller) return "similar";
  // Same words apart from a small typo, e.g. "choclate chip cookies".
  if (ta.length === tb.length) {
    const typoMatch = ta.every((t, i) => typoOf(t, tb[i] ?? ""));
    if (typoMatch) return "similar";
  }
  return "different";
}

export interface MatchableDish {
  id: string;
  name: string;
  category: string;
  household: string;
}

export interface DishMatch<T extends MatchableDish> {
  kind: "exact" | "similar";
  dish: T;
}

export function findDishMatch<T extends MatchableDish>(
  name: string,
  category: string,
  dishes: readonly T[],
  excludeId?: string | null,
): DishMatch<T> | null {
  let similar: DishMatch<T> | null = null;
  for (const dish of dishes) {
    if (dish.category !== category || dish.id === excludeId) continue;
    const kind = compareDishNames(name, dish.name);
    if (kind === "exact") return { kind, dish };
    if (kind === "similar" && !similar) similar = { kind, dish };
  }
  return similar;
}

export function normalizeSongKey(song: string, artist: string): string {
  const clean = (v: string) =>
    v
      .normalize("NFKD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/['’`]/g, "")
      .replace(/[^a-z0-9]+/g, " ")
      .trim();
  return `${clean(song)}|${clean(artist)}`;
}
