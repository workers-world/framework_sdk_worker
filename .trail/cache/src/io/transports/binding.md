# src/io/transports/binding.ts

- FetcherLike · type · L8-L10 — type FetcherLike = { fetch(input: RequestInfo | URL, init?: RequestInit): Promise<Response>; };
- workerIoBindingFetch · function · L12-L34 — async function workerIoBindingFetch( svc: FetcherLike, url: string, envelope: WorkerIoEnvelope, init?: Omit<RequestInit, 'body'>, ): Promise<WorkerIoEnvelope>
- workerIoBindingGet · function · L36-L44 — async function workerIoBindingGet( svc: FetcherLike, url: string, init?: Omit<RequestInit, 'body' | 'method'>, ): Promise<WorkerIoEnvelope>
