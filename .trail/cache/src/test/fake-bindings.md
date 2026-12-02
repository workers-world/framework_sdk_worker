# src/test/fake-bindings.ts

- makeFakeFetcher · function · L1-L14 — function makeFakeFetcher( handler?: (url: string | URL | Request, init?: RequestInit) => Response | Promise<Response>, ): Fetcher
- fallback · function · L4-L4 — fallback = ()
- fetch · method · L8-L12 — fetch(input: string | URL | Request, init?: RequestInit)
- makeFakeQueue · function · L16-L24 — function makeFakeQueue<T>(): { send: (body: T) => Promise<void>; sent: T[] }
- makeFakeKv · function · L26-L34 — function makeFakeKv(): KVNamespace
