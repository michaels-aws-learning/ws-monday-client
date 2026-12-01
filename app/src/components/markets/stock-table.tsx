import { ArrowDown, ArrowUp, ChevronLeft, ChevronRight } from "lucide-react";
import type { ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import { formatCompact, formatPercent, formatPrice, formatSignedPrice } from "../../pages/markets/market-data";
import { assetFlags, type SortDirection, type SortKey, type StockRow } from "../../pages/screener/stock-rows";
import { Button } from "../ui/button";
import { AssetLogo } from "./asset-logo";
import "./stock-table.css";

type Column = { key: SortKey; label: string; numeric?: boolean };

const columns: Column[] = [
  { key: "symbol", label: "Stock" },
  { key: "price", label: "Price", numeric: true },
  { key: "change", label: "Change", numeric: true },
  { key: "changePercent", label: "Change %", numeric: true },
  { key: "volume", label: "Volume", numeric: true },
];

type StockTableProps = {
  rows: StockRow[];
  sortKey: SortKey;
  sortDirection: SortDirection;
  onSort: (key: SortKey) => void;
  page: number;
  pageSize: number;
  onPageChange: (page: number) => void;
  /** Shown while snapshots for the visible rows are loading. */
  isLoadingQuotes?: boolean;
  emptyState: ReactNode;
  showTrades?: boolean;
};

export const StockTable = ({
  rows,
  sortKey,
  sortDirection,
  onSort,
  page,
  pageSize,
  onPageChange,
  isLoadingQuotes,
  emptyState,
  showTrades,
}: StockTableProps) => {
  const navigate = useNavigate();
  const pageCount = Math.max(1, Math.ceil(rows.length / pageSize));
  const currentPage = Math.min(page, pageCount);
  const visible = rows.slice((currentPage - 1) * pageSize, currentPage * pageSize);
  const quote = (value: string) => (isLoadingQuotes ? <span className="stock-table-pending">…</span> : value);

  if (rows.length === 0) return <div className="stock-table-empty">{emptyState}</div>;

  return (
    <>
      <div className="stock-table-wrap">
        <table className="stock-table">
          <thead>
            <tr>
              {columns.map((column) => {
                const active = sortKey === column.key;
                return (
                  <th
                    key={column.key}
                    className={column.numeric ? "num" : undefined}
                    aria-sort={active ? (sortDirection === "asc" ? "ascending" : "descending") : "none"}
                  >
                    <button type="button" onClick={() => onSort(column.key)}>
                      {column.label}
                      {active && (sortDirection === "asc" ? <ArrowUp /> : <ArrowDown />)}
                    </button>
                  </th>
                );
              })}
              {showTrades && <th className="num">Trades</th>}
              <th className="num">Day range</th>
              <th>Exchange</th>
            </tr>
          </thead>
          <tbody>
            {visible.map((row) => {
              const tone =
                row.change === undefined || row.change === 0 ? "" : row.change > 0 ? "market-positive" : "market-negative";
              return (
                <tr
                  key={row.symbol}
                  tabIndex={0}
                  onClick={() => navigate(`/markets/${row.symbol}`)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter") navigate(`/markets/${row.symbol}`);
                  }}
                  aria-label={`${row.symbol}${row.name ? `, ${row.name}` : ""}`}
                >
                  <td>
                    <span className="stock-table-identity">
                      <AssetLogo symbol={row.symbol} />
                      <span>
                        <strong>{row.symbol}</strong>
                        <small>{row.name ?? "—"}</small>
                        {assetFlags(row.asset).length > 0 && (
                          <span className="stock-table-flags">
                            {assetFlags(row.asset).map((flag) => (
                              <i key={flag} className={flag === "Not tradable" ? "warn" : undefined}>{flag}</i>
                            ))}
                          </span>
                        )}
                      </span>
                    </span>
                  </td>
                  <td className="num"><strong>{quote(formatPrice(row.price))}</strong></td>
                  <td className={`num ${tone}`}>{quote(formatSignedPrice(row.change))}</td>
                  <td className={`num ${tone}`}>{quote(formatPercent(row.changePercent))}</td>
                  <td className="num">{quote(formatCompact(row.volume))}</td>
                  {showTrades && <td className="num">{formatCompact(row.tradeCount)}</td>}
                  <td className="num">
                    {row.dayLow !== undefined && row.dayHigh !== undefined
                      ? `${formatPrice(row.dayLow)} – ${formatPrice(row.dayHigh)}`
                      : quote("—")}
                  </td>
                  <td>{row.exchange ?? "—"}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {pageCount > 1 && (
        <nav className="stock-table-pagination" aria-label="Results pages">
          <span>
            {(currentPage - 1) * pageSize + 1}–{Math.min(currentPage * pageSize, rows.length)} of{" "}
            {rows.length.toLocaleString()}
          </span>
          <Button
            variant="outline"
            size="icon-sm"
            aria-label="Previous page"
            disabled={currentPage <= 1}
            onClick={() => onPageChange(currentPage - 1)}
          >
            <ChevronLeft />
          </Button>
          <span>
            Page {currentPage} of {pageCount}
          </span>
          <Button
            variant="outline"
            size="icon-sm"
            aria-label="Next page"
            disabled={currentPage >= pageCount}
            onClick={() => onPageChange(currentPage + 1)}
          >
            <ChevronRight />
          </Button>
        </nav>
      )}
    </>
  );
};
