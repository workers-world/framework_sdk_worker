# src/email/message-size.ts

- EmailSizeAttachment · interface · L17-L19 — interface EmailSizeAttachment
- utf8ByteLength · function · L21-L23 — function utf8ByteLength(text: string): number
- estimateEmailMessageBytes · function · L26-L44 — function estimateEmailMessageBytes( body?: string, html?: string, attachments?: EmailSizeAttachment[], ): number
- parseEmailMaxMessageBytes · function · L46-L58 — function parseEmailMaxMessageBytes( raw: string | undefined, fallback = DEFAULT_EMAIL_MAX_MESSAGE_BYTES, ): number
- estimateBase64Length · function · L61-L63 — function estimateBase64Length(rawBytes: number): number
