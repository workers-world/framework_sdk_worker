# src/inbound/extract-http-urls.ts

- stripTrailingPunct · function · L9-L11 — function stripTrailingPunct(raw: string): string
- normalizeUrl · function · L13-L24 — function normalizeUrl(raw: string): string | null
- capSource · function · L26-L36 — function capSource(text: string, html: string): { text: string; html: string }
- extractHttpUrls · function · L38-L81 — function extractHttpUrls(params: { text?: string; html?: string; /** 额外排除的主机（小写）；空则不过滤 */ skipHosts?: Iterable<string>; }): string[]
