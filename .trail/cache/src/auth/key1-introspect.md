# src/auth/key1-introspect.ts

- Key1IntrospectSuccess · type · L3-L8 — type Key1IntrospectSuccess = { ok: true; principal: string; scopes: string[]; credentialId: string; };
- Key1IntrospectFailure · type · L10-L14 — type Key1IntrospectFailure = { ok: false; status: number; error: string; };
- Key1IntrospectResult · type · L16-L16 — type Key1IntrospectResult = Key1IntrospectSuccess | Key1IntrospectFailure;
- asRecord · function · L18-L23 — function asRecord(v: unknown): Record<string, unknown> | null
- introspectKey1Token · function · L32-L76 — async function introspectKey1Token(opts: { fetcher: Fetcher; authToken: SecretLike | undefined; presentedToken: string; }): Promise<Key1IntrospectResult>
