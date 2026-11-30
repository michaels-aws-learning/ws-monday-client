import { ArrowDownRight, ArrowUpRight, MoreHorizontal } from "lucide-react";
import { Link } from "react-router-dom";
import type { BrokerPosition } from "../../redux/api/broker-api";
import { Button } from "../ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "../ui/table";

type PortfolioAssetsTableProps = {
  positions: BrokerPosition[];
  portfolioValue: number;
  cashValue: number;
};

const currency = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
});

const percent = (value: string) => `${(Number(value) * 100).toFixed(2)}%`;

export function PortfolioAssetsTable({
  positions,
  portfolioValue,
  cashValue,
}: PortfolioAssetsTableProps) {
  return (
    <section
      className="portfolio-assets panel"
      aria-labelledby="portfolio-assets-title"
    >
      <div className="portfolio-section-heading">
        <div>
          <p className="eyebrow">Holdings</p>
          <h2 id="portfolio-assets-title">Your assets</h2>
        </div>
        <Button variant="outline" size="sm" disabled>
          Export data
        </Button>
      </div>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Asset</TableHead>
            <TableHead>Shares</TableHead>
            <TableHead>Price</TableHead>
            <TableHead>Market value</TableHead>
            <TableHead>Today</TableHead>
            <TableHead>Total return</TableHead>
            <TableHead>Allocation</TableHead>
            <TableHead />
          </TableRow>
        </TableHeader>
        <TableBody>
          {positions.map((position) => {
            const positive = Number(position.unrealized_intraday_pl) >= 0;
            const ChangeIcon = positive ? ArrowUpRight : ArrowDownRight;
            const allocation =
              portfolioValue > 0
                ? `${((Number(position.market_value) / portfolioValue) * 100).toFixed(1)}%`
                : "—";

            return (
              <TableRow key={position.asset_id}>
                <TableCell>
                  <Link
                    className="portfolio-asset-identity"
                    to={`/portfolio/${position.symbol}`}
                    aria-label={`View your ${position.symbol} position`}
                  >
                    <span className="portfolio-asset-logo">
                      {position.symbol.slice(0, 1)}
                    </span>
                    <span>
                      <strong>{position.symbol}</strong>
                      <small>{position.exchange}</small>
                    </span>
                  </Link>
                </TableCell>
                <TableCell>{Number(position.qty).toLocaleString()}</TableCell>
                <TableCell>
                  <strong>{currency.format(Number(position.current_price))}</strong>
                  <small className="table-subvalue">
                    Avg. {currency.format(Number(position.avg_entry_price))}
                  </small>
                </TableCell>
                <TableCell>
                  <strong>{currency.format(Number(position.market_value))}</strong>
                </TableCell>
                <TableCell>
                  <span
                    className={positive ? "market-positive" : "market-negative"}
                  >
                    <ChangeIcon /> {percent(position.unrealized_intraday_plpc)}
                  </span>
                  <small className="table-subvalue">
                    {currency.format(Number(position.unrealized_intraday_pl))}
                  </small>
                </TableCell>
                <TableCell>
                  <span
                    className={
                      Number(position.unrealized_pl) >= 0
                        ? "market-positive"
                        : "market-negative"
                    }
                  >
                    {percent(position.unrealized_plpc)}
                  </span>
                  <small className="table-subvalue">
                    {currency.format(Number(position.unrealized_pl))}
                  </small>
                </TableCell>
                <TableCell>{allocation}</TableCell>
                <TableCell>
                  <Button
                    variant="ghost"
                    size="icon-xs"
                    aria-label={`${position.symbol} options`}
                    disabled
                  >
                    <MoreHorizontal />
                  </Button>
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
      {positions.length === 0 && (
        <p className="portfolio-cash-row">No open positions.</p>
      )}
      <div className="portfolio-cash-row">
        <span>Cash</span>
        <strong>{currency.format(cashValue)}</strong>
        <small>
          {portfolioValue > 0
            ? `${((cashValue / portfolioValue) * 100).toFixed(1)}% of portfolio`
            : "—"}
        </small>
      </div>
    </section>
  );
}
