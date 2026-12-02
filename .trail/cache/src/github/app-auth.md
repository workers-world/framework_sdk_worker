# src/github/app-auth.ts

- GithubAppConfig · interface · L12-L16 — interface GithubAppConfig
- requireConfig · function · L18-L25 — function requireConfig(config: GithubAppConfig): GithubAppConfig
- normalizePem · function · L27-L29 — function normalizePem(pem: string): string
- pemToArrayBuffer · function · L31-L42 — function pemToArrayBuffer(pem: string): ArrayBuffer
- base64UrlEncode · function · L44-L56 — function base64UrlEncode(data: ArrayBuffer | string): string
- createGithubAppJwt · function · L59-L81 — async function createGithubAppJwt(config: GithubAppConfig): Promise<string>
- GithubAppAuth · interface · L83-L88 — interface GithubAppAuth
- getInstallationToken · method · L85-L85 — getInstallationToken(installationId: number): Promise<string>
- invalidate · method · L87-L87 — invalidate(installationId: number): void
- createGithubAppAuth · function · L94-L134 — function createGithubAppAuth( config: GithubAppConfig, fetchImpl: typeof fetch = fetch, ): GithubAppAuth
- getInstallationToken · method · L100-L129 — async getInstallationToken(installationId: number): Promise<string>
- invalidate · method · L130-L132 — invalidate(installationId: number): void
