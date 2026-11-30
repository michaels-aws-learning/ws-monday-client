import { useAccountClaims } from "../../context/account-claims-context";
import { useGetAccountsQuery } from "./broker-api";

/**
 * The signed-in user's brokerage account. The account ID comes from the
 * `https://wsmonday.com/alpaca_account_id` token claim, which is set once
 * onboarding has created the Alpaca account.
 */
export const useBrokerAccount = () => {
  const { accountId, isLoading: isLoadingClaims } = useAccountClaims();
  const query = useGetAccountsQuery(accountId ?? "", { skip: !accountId });

  return {
    ...query,
    isLoading: isLoadingClaims || query.isLoading,
    account: query.data,
    accountId,
  };
};
