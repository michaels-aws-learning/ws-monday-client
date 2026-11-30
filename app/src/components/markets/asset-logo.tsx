import { useState } from "react";
import { useGetLogoQuery } from "../../redux/api/market-data-api";
import { cn } from "../../lib/utils";

type AssetLogoProps = {
  symbol: string;
  size?: "default" | "large";
  className?: string;
};

/** Company logo from the market data API, falling back to the symbol's first letter. */
export const AssetLogo = ({ symbol, size = "default", className }: AssetLogoProps) => {
  const { data: logoUrl, isError } = useGetLogoQuery(symbol);
  const [imageFailed, setImageFailed] = useState(false);
  const showImage = logoUrl && !isError && !imageFailed;

  return (
    <span
      className={cn("asset-logo", size === "large" && "large", showImage && "has-image", className)}
      aria-hidden="true"
    >
      {showImage ? (
        <img src={logoUrl} alt="" onError={() => setImageFailed(true)} />
      ) : (
        symbol.slice(0, 1)
      )}
    </span>
  );
};
