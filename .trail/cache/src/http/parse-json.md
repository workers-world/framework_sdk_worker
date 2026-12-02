# src/http/parse-json.ts

- JsonRequestContext · interface · L1-L9 — interface JsonRequestContext
- json · method · L8-L8 — json(body: unknown, status?: number): Response
- ParseJsonResult · type · L11-L11 — type ParseJsonResult<T> = { ok: true; data: T } | { ok: false; response: Response };
- parseJsonBody · function · L15-L46 — async function parseJsonBody<T = unknown>( c: JsonRequestContext, options?: { debug?: boolean }, ): Promise<ParseJsonResult<T>>
