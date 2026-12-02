# src/git/dev-track.ts

- isVerifyBranch · function · L39-L52 — function isVerifyBranch(branch: string): boolean
- isPureDevBranch · function · L55-L57 — function isPureDevBranch(name: string | null | undefined): boolean
- looksLikeDevRef · function · L63-L72 — function looksLikeDevRef(ref: string): boolean
- isDevTrackBase · function · L75-L77 — function isDevTrackBase(ref: string): boolean
- isForbiddenPushTarget · function · L79-L94 — function isForbiddenPushTarget(branch: string, devRef: string): boolean
- pickDevRefFromEnv · function · L100-L110 — function pickDevRefFromEnv( env: Record<string, string | undefined> | { [key: string]: string | undefined }, ): string
