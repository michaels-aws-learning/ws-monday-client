import type { BrokerAsset } from "../../redux/api/broker-api";
import type { SortDirection, SortKey, StockRow } from "./stock-rows";

export type Universe = "most_active" | "most_traded" | "gainers" | "losers" | "all";

export const universes: { value: Universe; label: string; description: string }[] = [
  { value: "most_active", label: "Most active", description: "Top 100 stocks by today's share volume." },
  { value: "most_traded", label: "Most traded", description: "Top 100 stocks by today's number of trades." },
  { value: "gainers", label: "Top gainers", description: "Today's biggest percentage gainers." },
  { value: "losers", label: "Top losers", description: "Today's biggest percentage decliners." },
  {
    value: "all",
    label: "All U.S. stocks",
    description: "Every active U.S. equity. Narrow with exchange or attribute filters for quotes on more names.",
  },
];

export type AttributeFilter = "tradable" | "fractionable" | "marginable" | "shortable" | "easy_to_borrow";

export const attributeOptions: { value: AttributeFilter; label: string }[] = [
  { value: "tradable", label: "Tradable" },
  { value: "fractionable", label: "Fractional shares" },
  { value: "marginable", label: "Marginable" },
  { value: "shortable", label: "Shortable" },
  { value: "easy_to_borrow", label: "Easy to borrow" },
];

export type ScreenerFilters = {
  universe: Universe;
  /** Symbol / company-name search. */
  query: string;
  priceMin?: number;
  priceMax?: number;
  changeMin?: number;
  changeMax?: number;
  volumeMin?: number;
  exchanges: string[];
  attributes: AttributeFilter[];
  sort: SortKey;
  direction: SortDirection;
  page: number;
};

/** Sensible default ordering for each universe. */
export const defaultSort: Record<Universe, { sort: SortKey; direction: SortDirection }> = {
  most_active: { sort: "rank", direction: "asc" },
  most_traded: { sort: "rank", direction: "asc" },
  gainers: { sort: "changePercent", direction: "desc" },
  losers: { sort: "changePercent", direction: "asc" },
  all: { sort: "symbol", direction: "asc" },
};

/** Searching "All U.S. stocks" orders by relevance unless a column sort is chosen. */
export const sortFallback = (universe: Universe, query: string) =>
  universe === "all" && query ? { sort: "rank" as SortKey, direction: "asc" as SortDirection } : defaultSort[universe];

/** Upper bound on symbols we fetch quotes for in the "All U.S. stocks" universe. */
export const ALL_UNIVERSE_LIMIT = 500;

const num = (value: string | null) => {
  if (value === null || value.trim() === "") return undefined;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : undefined;
};

const isUniverse = (value: string | null): value is Universe =>
  universes.some((universe) => universe.value === value);

const sortKeys: SortKey[] = ["rank", "symbol", "price", "change", "changePercent", "volume"];

export const parseFilters = (params: URLSearchParams): ScreenerFilters => {
  const universe = isUniverse(params.get("u")) ? (params.get("u") as Universe) : "most_active";
  const query = params.get("q")?.trim() ?? "";
  const fallback = sortFallback(universe, query);
  const sortParam = params.get("sort") as SortKey | null;
  const sort = sortParam && sortKeys.includes(sortParam) ? sortParam : fallback.sort;
  const direction =
    params.get("dir") === "asc" || params.get("dir") === "desc"
      ? (params.get("dir") as SortDirection)
      : fallback.direction;
  return {
    universe,
    query,
    priceMin: num(params.get("pmin")),
    priceMax: num(params.get("pmax")),
    changeMin: num(params.get("cmin")),
    changeMax: num(params.get("cmax")),
    volumeMin: num(params.get("vmin")),
    exchanges: params.get("ex")?.split(",").filter(Boolean) ?? [],
    attributes: (params.get("attr")?.split(",").filter(Boolean) ?? []).filter((value): value is AttributeFilter =>
      attributeOptions.some((option) => option.value === value),
    ),
    sort,
    direction,
    page: Math.max(1, Math.floor(num(params.get("page")) ?? 1)),
  };
};

export const toSearchParams = (filters: ScreenerFilters) => {
  const params = new URLSearchParams();
  const set = (key: string, value: string | number | undefined) => {
    if (value !== undefined && value !== "") params.set(key, String(value));
  };
  if (filters.universe !== "most_active") set("u", filters.universe);
  set("q", filters.query.trim());
  set("pmin", filters.priceMin);
  set("pmax", filters.priceMax);
  set("cmin", filters.changeMin);
  set("cmax", filters.changeMax);
  set("vmin", filters.volumeMin);
  if (filters.exchanges.length) set("ex", filters.exchanges.join(","));
  if (filters.attributes.length) set("attr", filters.attributes.join(","));
  const fallback = sortFallback(filters.universe, filters.query);
  if (filters.sort !== fallback.sort || filters.direction !== fallback.direction) {
    set("sort", filters.sort);
    set("dir", filters.direction);
  }
  if (filters.page > 1) set("page", filters.page);
  return params;
};

export const hasQuoteFilters = (filters: ScreenerFilters) =>
  [filters.priceMin, filters.priceMax, filters.changeMin, filters.changeMax, filters.volumeMin].some(
    (value) => value !== undefined,
  );

/** Case-insensitive symbol or company-name match. */
export const matchesQuery = (symbol: string, name: string | undefined, query: string) => {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  return symbol.toLowerCase().includes(q) || (name?.toLowerCase().includes(q) ?? false);
};

export const activeFilterCount = (filters: ScreenerFilters) =>
  [filters.priceMin, filters.priceMax, filters.changeMin, filters.changeMax, filters.volumeMin].filter(
    (value) => value !== undefined,
  ).length +
  filters.exchanges.length +
  filters.attributes.length;

/** Filters that only need broker asset data (applied before fetching quotes). */
export const matchesAssetFilters = (asset: BrokerAsset | undefined, filters: ScreenerFilters) => {
  if (filters.exchanges.length && !(asset && filters.exchanges.includes(asset.exchange))) return false;
  for (const attribute of filters.attributes) {
    if (!asset || !asset[attribute]) return false;
  }
  return true;
};

const within = (value: number | undefined, min?: number, max?: number) => {
  if (min === undefined && max === undefined) return true;
  if (value === undefined) return false;
  return (min === undefined || value >= min) && (max === undefined || value <= max);
};

export const matchesQuoteFilters = (row: StockRow, filters: ScreenerFilters) =>
  within(row.price, filters.priceMin, filters.priceMax) &&
  within(row.changePercent, filters.changeMin, filters.changeMax) &&
  within(row.volume, filters.volumeMin, undefined);

/** One-click starting points. Each replaces the quote filters only. */
export const presets: { label: string; apply: Partial<ScreenerFilters> }[] = [
  { label: "Under $10", apply: { priceMin: undefined, priceMax: 10 } },
  { label: "$10 – $100", apply: { priceMin: 10, priceMax: 100 } },
  { label: "Over $100", apply: { priceMin: 100, priceMax: undefined } },
  { label: "Up 5%+", apply: { changeMin: 5, changeMax: undefined } },
  { label: "Down 5%+", apply: { changeMin: undefined, changeMax: -5 } },
  { label: "Volume 10M+", apply: { volumeMin: 10_000_000 } },
];
