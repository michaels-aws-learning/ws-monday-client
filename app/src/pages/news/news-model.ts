import type { GoogleNewsArticle, NewsTopic, SymbolNews } from "../../redux/api/market-data-api";

/** An article with every symbol whose feed returned it. */
export type TaggedArticle = GoogleNewsArticle & { symbols: string[] };

export const articleKey = (article: GoogleNewsArticle) => article.id ?? article.url;

const publishedTime = (article: GoogleNewsArticle) =>
  article.published_at ? new Date(article.published_at).getTime() || 0 : 0;

export const byNewest = (a: GoogleNewsArticle, b: GoogleNewsArticle) => publishedTime(b) - publishedTime(a);

/** Flattens per-symbol feeds into one newest-first list, merging stories that appear under several symbols. */
export const mergeSymbolNews = (news: SymbolNews[] | undefined): TaggedArticle[] => {
  const merged = new Map<string, TaggedArticle>();
  for (const entry of news ?? []) {
    for (const article of entry.articles) {
      const key = articleKey(article);
      const existing = merged.get(key);
      if (existing) {
        if (!existing.symbols.includes(entry.symbol)) existing.symbols.push(entry.symbol);
      } else {
        merged.set(key, { ...article, symbols: [entry.symbol] });
      }
    }
  }
  return [...merged.values()].sort(byNewest);
};

/** De-duplicates a plain feed and sorts it newest first. */
export const dedupeArticles = (articles: GoogleNewsArticle[] | undefined) => {
  const seen = new Set<string>();
  return (articles ?? [])
    .filter((article) => {
      const key = articleKey(article);
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .sort(byNewest);
};

/** Only follow http(s) links from the feed. */
export const safeUrl = (url: string | null | undefined) => {
  if (!url) return undefined;
  try {
    const parsed = new URL(url);
    return parsed.protocol === "https:" || parsed.protocol === "http:" ? parsed.href : undefined;
  } catch {
    return undefined;
  }
};

const relativeTime = new Intl.RelativeTimeFormat("en-US", { numeric: "auto" });
const dateFormat = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric" });

/** "5 minutes ago", "3 hours ago", "yesterday", then a date after a week. */
export const formatArticleAge = (published: string | null, now = Date.now()) => {
  if (!published) return "";
  const time = new Date(published).getTime();
  if (!Number.isFinite(time)) return "";
  const minutes = Math.round((time - now) / 60000);
  if (Math.abs(minutes) < 1) return "just now";
  if (Math.abs(minutes) < 60) return relativeTime.format(minutes, "minute");
  const hours = Math.round(minutes / 60);
  if (Math.abs(hours) < 24) return relativeTime.format(hours, "hour");
  const days = Math.round(hours / 24);
  if (Math.abs(days) < 7) return relativeTime.format(days, "day");
  return dateFormat.format(time);
};

export const topicLabels: Record<NewsTopic, string> = {
  business: "Business",
  technology: "Technology",
  world: "World",
  nation: "U.S.",
  science: "Science",
  health: "Health",
  entertainment: "Entertainment",
  sports: "Sports",
};

/** Topics offered on the News page (most relevant to investors first). */
export const pageTopics: NewsTopic[] = ["business", "technology", "world", "nation", "science", "health"];

export type NewsWindowOption = { value: "" | "12h" | "1d" | "7d"; label: string };
export const newsWindows: NewsWindowOption[] = [
  { value: "", label: "Any time" },
  { value: "12h", label: "12 hours" },
  { value: "1d", label: "24 hours" },
  { value: "7d", label: "7 days" },
];
