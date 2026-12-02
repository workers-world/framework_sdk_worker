# src/notify/client.ts

- NotifyAttachment · type · L16-L16 — type NotifyAttachment = AttachmentContent;
- NotifyPayload · interface · L18-L27 — interface NotifyPayload
- NotifyResult · interface · L29-L36 — interface NotifyResult
- NotifyAsyncResult · interface · L38-L45 — interface NotifyAsyncResult
- DigestScheduleId · type · L49-L49 — type DigestScheduleId = (typeof DIGEST_SCHEDULE_IDS)[number];
- isDigestScheduleId · function · L59-L61 — function isDigestScheduleId(raw: unknown): raw is DigestScheduleId
- DigestItemBase · interface · L63-L79 — interface DigestItemBase
- DigestItemLlm · interface · L82-L87 — interface DigestItemLlm extends DigestItemBase
- DigestItemRaw · interface · L90-L96 — interface DigestItemRaw extends DigestItemBase
- DigestItem · type · L98-L98 — type DigestItem = DigestItemLlm | DigestItemRaw;
- NotifyJsonParseResult · type · L100-L102 — type NotifyJsonParseResult<T> = | { ok: true; data: T } | { ok: false; error: string; status: number };
- parseNotifyJsonResponse · function · L104-L125 — async function parseNotifyJsonResponse< T extends { error?: string }, >(resp: Response): Promise<NotifyJsonParseResult<T>>
- normalizeNotifyFetchError · function · L128-L130 — function normalizeNotifyFetchError(e: unknown): string
- sendNotify · function · L137-L188 — async function sendNotify( notify: Fetcher | undefined, token: SecretLike | undefined, payload: NotifyPayload, ): Promise<NotifyResult>
- sendNotifyAsync · function · L194-L245 — async function sendNotifyAsync( notify: Fetcher | undefined, token: SecretLike | undefined, item: DigestItem, ): Promise<NotifyAsyncResult>
