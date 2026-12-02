# src/attachment/types.ts

- Attachment · interface · L8-L11 — interface Attachment
- AttachmentContent · interface · L14-L16 — interface AttachmentContent extends Attachment
- AttachmentReference · interface · L19-L27 — interface AttachmentReference extends Attachment
- DigestAttachmentReference · interface · L33-L35 — interface DigestAttachmentReference extends AttachmentReference
- hasDigestAttachBytes · function · L38-L42 — function hasDigestAttachBytes( ref: DigestAttachmentReference, ): ref is DigestAttachmentReference & { r2Key: string }
- hasDigestHrefOnly · function · L45-L47 — function hasDigestHrefOnly(ref: DigestAttachmentReference): boolean
