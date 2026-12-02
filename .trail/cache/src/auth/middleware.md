# src/auth/middleware.ts

- BearerAuthMiddlewareOptions · interface · L5-L19 — interface BearerAuthMiddlewareOptions
- BearerAuthContext · interface · L22-L26 — interface BearerAuthContext
- json · method · L25-L25 — json(body: unknown, status?: number): Response
- shouldSkipAdminAuth · function · L28-L36 — function shouldSkipAdminAuth(env: object, options?: BearerAuthMiddlewareOptions): boolean
- createBearerAuthMiddleware · function · L41-L64 — function createBearerAuthMiddleware(envKey: string, options?: BearerAuthMiddlewareOptions)
- registerBearerAuthRoutes · function · L69-L84 — function registerBearerAuthRoutes( app: { use(path: string, handler: unknown): unknown; }, paths: string[], envKey: string, options?: BearerAuthMiddlewareOptions, ): void
- registerAdminConfigRoute · function · L89-L110 — function registerAdminConfigRoute( app: { get(path: string, handler: (c: unknown) => unknown): unknown; }, options?: { path?: string; skipFlagEnvKey?: string }, ): void
