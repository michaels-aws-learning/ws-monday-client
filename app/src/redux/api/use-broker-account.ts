import { useGetAccountsQuery } from "./broker-api";

export const useBrokerAccount = () => {
  const query = useGetAccountsQuery();
  return {
    ...query,
    account: query.data?.[0],
    accountId: query.data?.[0]?.id,
  };
};
