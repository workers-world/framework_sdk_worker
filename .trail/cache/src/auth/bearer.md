# src/auth/bearer.ts

- BearerAuthResult · interface · L1-L5 — interface BearerAuthResult
- timingSafeEqualStrings · function · L12-L19 — function timingSafeEqualStrings(a: string, b: string): boolean
- checkBearerToken · function · L21-L43 — function checkBearerToken( authorizationHeader: string | null | undefined, expectedToken: string | undefined, options?: { requireConfigured?: boolean; missingConfigMessage?: string }, ): BearerAuthResult
- authorizeRequest · function · L45-L47 — function authorizeRequest(request: Request, expectedToken: string | undefined): boolean
