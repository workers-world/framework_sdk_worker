# src/fund/calendar.ts

- TradingDayResult · interface · L7-L10 — interface TradingDayResult
- TradingDaysRangeResult · interface · L12-L17 — interface TradingDaysRangeResult
- FundCalendarEnv · interface · L19-L22 — interface FundCalendarEnv
- ApiEnvelope · type · L24-L24 — type ApiEnvelope<T> = { code: number; message: string; data: T | null };
- fundInfoGet · function · L29-L57 — async function fundInfoGet<T>( env: FundCalendarEnv, pathWithQuery: string, ): Promise<{ ok: true; data: T } | { ok: false; error: string }>
- fetchTradingDay · function · L60-L66 — async function fetchTradingDay( env: FundCalendarEnv, date: string, ): Promise<{ ok: true; data: TradingDayResult } | { ok: false; error: string }>
- fetchTradingDays · function · L69-L76 — async function fetchTradingDays( env: FundCalendarEnv, start: string, end: string, ): Promise<{ ok: true; data: TradingDaysRangeResult } | { ok: false; error: string }>
