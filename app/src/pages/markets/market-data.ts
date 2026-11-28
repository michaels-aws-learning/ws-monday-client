import type { BrokerAsset } from "../../redux/api/broker-api";

export type MarketAsset = {
  symbol: string;
  name: string;
  exchange: string;
  price: string;
  change: string;
  changePercent: string;
  positive: boolean;
  sector: string;
  marketCap: string;
  volume: string;
  peRatio: string;
  dividendYield: string;
  description: string;
  chart: {
    time: string;
    open: number;
    high: number;
    low: number;
    close: number;
    volume: number;
  }[];
};

export const toMarketAsset = (asset: BrokerAsset): MarketAsset => ({
  symbol: asset.symbol,
  name: asset.name,
  exchange: asset.exchange,
  price: "Unavailable",
  change: "—",
  changePercent: "—",
  positive: true,
  sector: asset.class,
  marketCap: "—",
  volume: "—",
  peRatio: "—",
  dividendYield: "—",
  description: "Company details are not provided by the connected broker API.",
  chart: [],
});
