import { useState } from "react";
import {
  useGetActivitiesQuery,
  type BrokerActivity,
  type BrokerActivitiesQuery,
  type BrokerTradeActivity,
} from "../../redux/api/broker-api";
import { activityLabel, dateOnly, dateTime, money, quantity, tone } from "../../components/account/account-format";
import { EmptyState, QueryState, StatusBadge } from "../../components/account/account-ui";
import { Button } from "../../components/ui/button";

const PAGE_SIZE = 50;

const isTrade = (activity: BrokerActivity): activity is BrokerTradeActivity =>
  activity.activity_type === "FILL";

const ActivityRow = ({ activity }: { activity: BrokerActivity }) => {
  if (isTrade(activity)) {
    const amount = Number(activity.qty) * Number(activity.price);
    const signed = activity.side === "buy" ? -amount : amount;
    return (
      <tr>
        <td>{dateTime(activity.transaction_time)}</td>
        <td>
          Trade
          <small>{activity.type === "partial_fill" ? "Partial fill" : "Fill"}</small>
        </td>
        <td className="wrap">
          <span className={`account-side-${activity.side}`}>
            {activity.side === "buy" ? "Bought" : activity.side === "sell_short" ? "Sold short" : "Sold"}
          </span>{" "}
          {quantity(activity.qty)} <strong>{activity.symbol}</strong> @ {money(activity.price)}
        </td>
        <td className={`num ${tone(signed)}-text`}>{money(signed)}</td>
        <td><StatusBadge status={activity.order_status} /></td>
      </tr>
    );
  }

  return (
    <tr>
      <td>{activity.date ? dateOnly(activity.date) : dateTime(activity.created_at)}</td>
      <td>
        {activityLabel(activity.activity_type)}
        {activity.activity_sub_type && <small>{activity.activity_sub_type}</small>}
      </td>
      <td className="wrap">
        {activity.description || activity.symbol || "—"}
        {activity.per_share_amount && activity.qty && (
          <small>
            {quantity(activity.qty)} shares × {money(activity.per_share_amount)}
          </small>
        )}
      </td>
      <td className={`num ${tone(activity.net_amount)}-text`}>{money(activity.net_amount)}</td>
      <td>{activity.status ? <StatusBadge status={activity.status} /> : "—"}</td>
    </tr>
  );
};

/** One page of activities; the last page renders the "Load more" control. */
const ActivityPage = ({
  query,
  isLast,
  isFirst,
  onLoadMore,
}: {
  query: BrokerActivitiesQuery;
  isLast: boolean;
  isFirst: boolean;
  onLoadMore: (pageToken: string) => void;
}) => {
  const { data: activities = [], isLoading, isFetching, error } = useGetActivitiesQuery(query);
  const lastId = activities.at(-1)?.id;

  return (
    <>
      {isLoading || error ? (
        <tr>
          <td colSpan={5}>
            <QueryState isLoading={isLoading} error={error} loadingText="Loading activity…">
              {null}
            </QueryState>
          </td>
        </tr>
      ) : isFirst && activities.length === 0 ? (
        <tr>
          <td colSpan={5}>
            <EmptyState>No account activity yet.</EmptyState>
          </td>
        </tr>
      ) : (
        activities.map((activity) => <ActivityRow key={activity.id} activity={activity} />)
      )}
      {isLast && lastId && activities.length >= PAGE_SIZE && (
        <tr>
          <td colSpan={5}>
            <div className="account-load-more">
              <Button variant="outline" size="sm" disabled={isFetching} onClick={() => onLoadMore(lastId)}>
                Load more
              </Button>
            </div>
          </td>
        </tr>
      )}
    </>
  );
};

export const ActivityFeed = ({
  accountId,
  category,
}: {
  accountId: string;
  category?: BrokerActivitiesQuery["category"];
}) => {
  // undefined = first page; each later entry is the previous page's last activity id.
  const [pageTokens, setPageTokens] = useState<(string | undefined)[]>([undefined]);

  return (
    <div className="account-table-wrap">
      <table className="account-table">
        <thead>
          <tr>
            <th>Date</th>
            <th>Type</th>
            <th>Details</th>
            <th className="num">Amount</th>
            <th>Status</th>
          </tr>
        </thead>
        <tbody>
          {pageTokens.map((pageToken, index) => (
            <ActivityPage
              key={pageToken ?? "first"}
              query={{ accountId, category, pageSize: PAGE_SIZE, pageToken, direction: "desc" }}
              isFirst={index === 0}
              isLast={index === pageTokens.length - 1}
              onLoadMore={(token) => setPageTokens((tokens) => [...tokens, token])}
            />
          ))}
        </tbody>
      </table>
    </div>
  );
};
