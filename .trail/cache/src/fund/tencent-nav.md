# src/fund/tencent-nav.ts

- isTransientFundError · function · L15-L26 — function isTransientFundError(status?: number, message = ''): boolean
- TencentFundRow · interface · L28-L35 — interface TencentFundRow
- fetchTencentNav · function · L37-L90 — async function fetchTencentNav( code: string, timeoutMs = DEFAULT_FUND_FETCH_TIMEOUT_MS, ): Promise<FundNav>
- fetchTencentNavWithRetry · function · L92-L111 — async function fetchTencentNavWithRetry( code: string, timeoutMs = DEFAULT_FUND_FETCH_TIMEOUT_MS, ): Promise<FundNav>
- fetchTencentNavBatch · function · L113-L134 — async function fetchTencentNavBatch( codes: string[], timeoutMs = DEFAULT_FUND_FETCH_TIMEOUT_MS, ): Promise<FundNav[]>
