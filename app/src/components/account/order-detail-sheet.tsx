import { X } from "lucide-react";
import { useState, type FormEvent } from "react";
import {
  getApiErrorMessage,
  useCancelOrderMutation,
  useGetOrderQuery,
  useReplaceOrderMutation,
  type BrokerOrder,
} from "../../redux/api/broker-api";
import { Button } from "../ui/button";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "../ui/sheet";
import { dateTime, isOrderOpen, isOrderReplaceable, labelize, money, quantity } from "./account-format";
import { DetailList, QueryState, StatusBadge } from "./account-ui";

type OrderDetailSheetProps = {
  accountId: string;
  orderId?: string;
  onClose: () => void;
  /** A replace creates a new order; the sheet switches to it. */
  onOrderChange: (orderId: string) => void;
};

const orderType = (order: BrokerOrder) => order.order_type ?? order.type ?? "";

const ReplaceForm = ({
  accountId,
  order,
  onReplaced,
}: {
  accountId: string;
  order: BrokerOrder;
  onReplaced: (order: BrokerOrder) => void;
}) => {
  const type = orderType(order);
  const hasLimit = type === "limit" || type === "stop_limit";
  const hasStop = type === "stop" || type === "stop_limit";
  const [qty, setQty] = useState(order.qty ?? "");
  const [limitPrice, setLimitPrice] = useState(order.limit_price ?? "");
  const [stopPrice, setStopPrice] = useState(order.stop_price ?? "");
  const [replaceOrder, { isLoading, error }] = useReplaceOrderMutation();

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const changes = {
      ...(qty && qty !== order.qty ? { qty } : {}),
      ...(hasLimit && limitPrice && limitPrice !== order.limit_price ? { limit_price: limitPrice } : {}),
      ...(hasStop && stopPrice && stopPrice !== order.stop_price ? { stop_price: stopPrice } : {}),
    };
    if (!Object.keys(changes).length) return;
    try {
      onReplaced(await replaceOrder({ accountId, orderId: order.id, changes }).unwrap());
    } catch {
      // Shown below.
    }
  };

  return (
    <form className="account-inline-form" onSubmit={submit}>
      {order.qty && (
        <label className="account-field">
          Quantity
          <input value={qty} onChange={(e) => setQty(e.target.value)} inputMode="decimal" />
        </label>
      )}
      {hasLimit && (
        <label className="account-field">
          Limit price
          <input value={limitPrice} onChange={(e) => setLimitPrice(e.target.value)} inputMode="decimal" />
        </label>
      )}
      {hasStop && (
        <label className="account-field">
          Stop price
          <input value={stopPrice} onChange={(e) => setStopPrice(e.target.value)} inputMode="decimal" />
        </label>
      )}
      {error && (
        <p className="error-message span-2" role="alert">{getApiErrorMessage(error)}</p>
      )}
      <Button type="submit" variant="outline" className="span-2" disabled={isLoading}>
        {isLoading ? "Updating…" : "Update order"}
      </Button>
    </form>
  );
};

export const OrderDetailSheet = ({ accountId, orderId, onClose, onOrderChange }: OrderDetailSheetProps) => {
  const { data: order, isLoading, error } = useGetOrderQuery(
    { accountId, orderId: orderId ?? "" },
    { skip: !orderId },
  );
  const [cancelOrder, { isLoading: isCanceling, error: cancelError }] = useCancelOrderMutation();

  const cancel = async () => {
    if (!order || !window.confirm(`Cancel this ${order.side} order for ${order.symbol}?`)) return;
    try {
      await cancelOrder({ accountId, orderId: order.id }).unwrap();
    } catch {
      // Shown below.
    }
  };

  return (
    <Sheet open={Boolean(orderId)} onOpenChange={(open) => !open && onClose()}>
      <SheetContent className="account-sheet" side="right" showCloseButton={false}>
        <header className="account-sheet-header">
          <div>
            <p className="eyebrow">Order</p>
            <SheetTitle className="account-sheet-title">
              {order ? `${labelize(order.side)} ${order.symbol}` : "Order details"}
            </SheetTitle>
            <SheetDescription>
              {order ? <StatusBadge status={order.status} /> : "Loading order…"}
            </SheetDescription>
          </div>
          <Button variant="ghost" size="icon-sm" aria-label="Close" onClick={onClose}>
            <X />
          </Button>
        </header>

        <QueryState isLoading={isLoading} error={error} loadingText="Loading order…">
          {order && (
            <>
              <DetailList
                columns={1}
                items={[
                  { label: "Symbol", value: order.symbol },
                  { label: "Side", value: labelize(order.side) },
                  { label: "Type", value: labelize(orderType(order)) },
                  order.order_class ? { label: "Class", value: labelize(order.order_class) } : null,
                  { label: "Time in force", value: (order.time_in_force ?? "").toUpperCase() || "—" },
                  order.qty ? { label: "Quantity", value: quantity(order.qty) } : null,
                  order.notional ? { label: "Notional", value: money(order.notional) } : null,
                  { label: "Filled", value: quantity(order.filled_qty) },
                  { label: "Avg. fill price", value: money(order.filled_avg_price) },
                  order.limit_price ? { label: "Limit price", value: money(order.limit_price) } : null,
                  order.stop_price ? { label: "Stop price", value: money(order.stop_price) } : null,
                  order.trail_price ? { label: "Trail price", value: money(order.trail_price) } : null,
                  order.trail_percent ? { label: "Trail percent", value: `${order.trail_percent}%` } : null,
                  { label: "Extended hours", value: order.extended_hours ? "Yes" : "No" },
                  order.commission && Number(order.commission) ? { label: "Commission", value: money(order.commission) } : null,
                  { label: "Submitted", value: dateTime(order.submitted_at ?? order.created_at) },
                  order.filled_at ? { label: "Filled at", value: dateTime(order.filled_at) } : null,
                  order.canceled_at ? { label: "Canceled at", value: dateTime(order.canceled_at) } : null,
                  order.expired_at ? { label: "Expired at", value: dateTime(order.expired_at) } : null,
                  order.failed_at ? { label: "Failed at", value: dateTime(order.failed_at) } : null,
                  order.replaced_by
                    ? {
                        label: "Replaced by",
                        value: (
                          <button type="button" className="account-link" onClick={() => onOrderChange(order.replaced_by!)}>
                            View new order
                          </button>
                        ),
                      }
                    : null,
                  order.replaces
                    ? {
                        label: "Replaces",
                        value: (
                          <button type="button" className="account-link" onClick={() => onOrderChange(order.replaces!)}>
                            View original order
                          </button>
                        ),
                      }
                    : null,
                  { label: "Order ID", value: <small>{order.id}</small> },
                ]}
              />

              {order.legs && order.legs.length > 0 && (
                <>
                  <h3 className="account-subheading">Legs</h3>
                  {order.legs.map((leg) => (
                    <DetailList
                      key={leg.id}
                      columns={1}
                      items={[
                        { label: `${labelize(leg.side)} ${labelize(orderType(leg))}`, value: <StatusBadge status={leg.status} /> },
                        { label: "Price", value: money(leg.limit_price ?? leg.stop_price) },
                      ]}
                    />
                  ))}
                </>
              )}

              {isOrderOpen(order.status) && (
                <div className="account-sheet-actions">
                  {isOrderReplaceable(order.status) && orderType(order) !== "market" && (
                    <ReplaceForm
                      key={order.id}
                      accountId={accountId}
                      order={order}
                      onReplaced={(next) => onOrderChange(next.id)}
                    />
                  )}
                  {cancelError && (
                    <p className="error-message" role="alert">{getApiErrorMessage(cancelError)}</p>
                  )}
                  <Button type="button" variant="destructive" onClick={cancel} disabled={isCanceling}>
                    {isCanceling ? "Canceling…" : "Cancel order"}
                  </Button>
                </div>
              )}
            </>
          )}
        </QueryState>
      </SheetContent>
    </Sheet>
  );
};
