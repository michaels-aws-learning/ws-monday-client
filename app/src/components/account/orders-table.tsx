import type { BrokerOrder } from "../../redux/api/broker-api";
import { dateTime, labelize, money, quantity } from "./account-format";
import { EmptyState, StatusBadge } from "./account-ui";

type OrdersTableProps = {
  orders: BrokerOrder[];
  onSelect: (orderId: string) => void;
  emptyText?: string;
  hideSymbol?: boolean;
};

const orderPrice = (order: BrokerOrder) => {
  if (order.filled_avg_price) return money(order.filled_avg_price);
  if (order.limit_price) return `Limit ${money(order.limit_price)}`;
  if (order.stop_price) return `Stop ${money(order.stop_price)}`;
  return "Market";
};

export const OrdersTable = ({ orders, onSelect, emptyText = "No orders yet.", hideSymbol }: OrdersTableProps) =>
  orders.length === 0 ? (
    <EmptyState>{emptyText}</EmptyState>
  ) : (
    <div className="account-table-wrap">
      <table className="account-table">
        <thead>
          <tr>
            <th>Submitted</th>
            {!hideSymbol && <th>Symbol</th>}
            <th>Side</th>
            <th>Type</th>
            <th className="num">Qty / amount</th>
            <th className="num">Filled</th>
            <th className="num">Price</th>
            <th>Status</th>
          </tr>
        </thead>
        <tbody>
          {orders.map((order) => (
            <tr
              key={order.id}
              className="clickable"
              tabIndex={0}
              onClick={() => onSelect(order.id)}
              onKeyDown={(event) => {
                if (event.key === "Enter" || event.key === " ") {
                  event.preventDefault();
                  onSelect(order.id);
                }
              }}
            >
              <td>{dateTime(order.submitted_at ?? order.created_at)}</td>
              {!hideSymbol && <td><strong>{order.symbol}</strong></td>}
              <td className={`account-side-${order.side}`}>{order.side}</td>
              <td>
                {labelize(order.order_type ?? order.type)}
                <small>{(order.time_in_force ?? "").toUpperCase()}</small>
              </td>
              <td className="num">{order.qty ? quantity(order.qty) : money(order.notional)}</td>
              <td className="num">{quantity(order.filled_qty)}</td>
              <td className="num">{orderPrice(order)}</td>
              <td><StatusBadge status={order.status} /></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
