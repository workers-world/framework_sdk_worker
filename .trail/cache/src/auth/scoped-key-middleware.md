# src/auth/scoped-key-middleware.ts

- Key1AuthAdmin · type · L7-L7 — type Key1AuthAdmin = { kind: 'admin' };
- Key1AuthKey · type · L8-L13 — type Key1AuthKey = { kind: 'key'; principal: string; scopes: string[]; credentialId: string; };
- Key1AuthInfo · type · L14-L14 — type Key1AuthInfo = Key1AuthAdmin | Key1AuthKey;
- AdminOrScopedKeyOptions · type · L18-L25 — type AdminOrScopedKeyOptions = { adminEnvKey: string; key1ServiceEnvKey?: string; key1AuthEnvKey?: string; requiredScopes: string[] | ((c: ScopedKeyContext) => string[]); skipFlagEnvKey?: string; skipWhenEnvironmentDevelopment?: boolean; };
- ScopedKeyContext · interface · L27-L35 — interface ScopedKeyContext
- json · method · L33-L33 — json(body: unknown, status?: number): Response
- set · method · L34-L34 — set?(key: string, value: unknown): void
- parseBearer · function · L37-L43 — function parseBearer(authorization: string | undefined): string | undefined
- createAdminOrScopedKeyMiddleware · function · L49-L121 — function createAdminOrScopedKeyMiddleware(options: AdminOrScopedKeyOptions)
