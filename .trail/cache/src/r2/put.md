# src/r2/put.ts

- R2PutOptions · interface · L1-L4 — interface R2PutOptions
- putBinary · function · L6-L17 — async function putBinary( bucket: R2Bucket, key: string, data: ArrayBuffer | ReadableStream | string, options: R2PutOptions, ): Promise<string>
- putJson · function · L19-L30 — async function putJson( bucket: R2Bucket, key: string, data: unknown, customMetadata?: Record<string, string>, ): Promise<string>
