# src/secrets/resolve.ts

- SecretLike · type · L5-L5 — type SecretLike = string | { get(): Promise<string> };
- resolveSecret · function · L7-L29 — async function resolveSecret( value: SecretLike | undefined | null, ): Promise<string | undefined>
