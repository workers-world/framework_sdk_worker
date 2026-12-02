# src/inbound/parse-email.ts

- ParsedEmailFields · interface · L11-L19 — interface ParsedEmailFields
- ParseEmailMessageLike · interface · L21-L25 — interface ParseEmailMessageLike
- parseEmailDateHeader · function · L27-L33 — function parseEmailDateHeader(raw: string | undefined): Date | undefined
- parseEmailToFields · function · L38-L60 — async function parseEmailToFields( message: ParseEmailMessageLike, rawBuffer: ArrayBuffer, ): Promise<ParsedEmailFields>
- parseEmailToEnvelope · function · L62-L94 — async function parseEmailToEnvelope( message: ParseEmailMessageLike, rawBuffer: ArrayBuffer, options?: { scene?: string; extractUrls?: boolean; skipHosts?: Iterable<string>; }, ): Promise<InboundEnvelope>
- synthesizeAdminInbound · function · L97-L117 — function synthesizeAdminInbound(params: { url: string; scene?: string; emailTo?: string; from?: string; messageId?: string; meta?: Record<string, unknown>; }): InboundEnvelope
