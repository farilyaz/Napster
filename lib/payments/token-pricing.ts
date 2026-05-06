export type MarginConfig = {
  vendorCostUsdPer100Tokens: number;
  marginBps: number;
};

function assertNonNegative(value: number, name: string) {
  if (!Number.isFinite(value) || value < 0) {
    throw new Error(`${name} must be a non-negative finite number.`);
  }
}

export function salePriceUsdPer100Tokens(config: MarginConfig): number {
  assertNonNegative(config.vendorCostUsdPer100Tokens, "vendorCostUsdPer100Tokens");
  assertNonNegative(config.marginBps, "marginBps");

  return config.vendorCostUsdPer100Tokens * (1 + config.marginBps / 10_000);
}

export function tokensForUsd(usdAmount: number, config: MarginConfig): number {
  assertNonNegative(usdAmount, "usdAmount");
  const pricePer100 = salePriceUsdPer100Tokens(config);
  if (pricePer100 <= 0) {
    return 0;
  }

  return Math.floor((usdAmount / pricePer100) * 100);
}

export function usdForTokens(tokens: number, config: MarginConfig): number {
  assertNonNegative(tokens, "tokens");
  const pricePer100 = salePriceUsdPer100Tokens(config);
  return (tokens / 100) * pricePer100;
}
