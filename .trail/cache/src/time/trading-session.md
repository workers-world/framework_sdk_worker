# src/time/trading-session.ts

- TradingSession · type · L9-L14 — type TradingSession = { /** 当日 0 点起的分钟数（含） */ startMin: number; /** 当日 0 点起的分钟数（不含）；若 < startMin 表示跨午夜 */ endMin: number; };
- parseHmToMin · function · L19-L30 — function parseHmToMin(hm: string): number | null
- parseTradingSessions · function · L36-L55 — function parseTradingSessions(spec: string): TradingSession[]
- isWithinTradingSession · function · L58-L71 — function isWithinTradingSession(now: Date, sessions: TradingSession[]): boolean
- resolveGoldTradeSessions · function · L74-L81 — function resolveGoldTradeSessions(envVar?: string): TradingSession[]
