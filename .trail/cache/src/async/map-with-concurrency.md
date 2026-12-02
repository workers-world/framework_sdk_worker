# src/async/map-with-concurrency.ts

- mapWithConcurrency · function · L1-L34 — async function mapWithConcurrency<T, R>( items: readonly T[], concurrency: number, mapper: (item: T, index: number) => Promise<R>, ): Promise<R[]>
- worker · function · L15-L30 — async function worker(): Promise<void>
