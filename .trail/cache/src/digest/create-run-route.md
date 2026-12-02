# src/digest/create-run-route.ts

- JsonCtx · type · L16-L20 — type JsonCtx = { req: { json(): Promise<unknown> }; json(body: unknown, status?: number): Response; env: unknown; };
- CreateDigestRunRouteOptions · interface · L22-L33 — interface CreateDigestRunRouteOptions<TEnv>
- createDigestRunHandler · function · L35-L112 — function createDigestRunHandler<TEnv>(options: CreateDigestRunRouteOptions<TEnv>)
- listDigestCapabilities · function · L114-L124 — function listDigestCapabilities<TEnv>( definitions: DigestDefinition<TEnv>[], ): DigestCapabilityDescriptor[]
