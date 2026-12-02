# src/r2/gold-price.ts

- FetchLatestGoldPriceOptions · interface · L5-L7 — interface FetchLatestGoldPriceOptions
- LatestGoldPrice · interface · L9-L12 — interface LatestGoldPrice
- fetchLatestGoldPrice · function · L17-L23 — async function fetchLatestGoldPrice( bucket: R2Bucket, options?: FetchLatestGoldPriceOptions, ): Promise<number | null>
- fetchLatestGoldPriceDetail · function · L25-L81 — async function fetchLatestGoldPriceDetail( bucket: R2Bucket, options?: FetchLatestGoldPriceOptions, ): Promise<LatestGoldPrice | null>
- goldPriceObjectPrefix · function · L83-L85 — function goldPriceObjectPrefix(benchmark: string, providerCode: string): string
- goldPriceObjectKey · function · L87-L95 — function goldPriceObjectKey( benchmark: string, providerCode: string, priceTime: string, ): string
- priceTimeFromGoldKey · function · L97-L103 — function priceTimeFromGoldKey(key: string): string | null
- addDaysYmd · function · L105-L111 — function addDaysYmd(yyyymmdd: string, days: number): string
