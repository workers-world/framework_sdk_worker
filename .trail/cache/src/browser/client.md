# src/browser/client.ts

- BrowserAction · type · L14-L14 — type BrowserAction = 'markdown' | 'pdf' | 'screenshot';
- BrowserActionFailReason · type · L16-L22 — type BrowserActionFailReason = | 'rate_limit' | 'render_error' | 'unauthorized' | 'network' | 'config' | 'empty';
- BrowserGotoOptions · interface · L24-L27 — interface BrowserGotoOptions
- BrowserActionParams · interface · L29-L36 — interface BrowserActionParams
- BrowserRunEnv · interface · L38-L41 — interface BrowserRunEnv
- BrowserActionResult · type · L43-L66 — type BrowserActionResult = | { ok: true; action: 'markdown'; text: string; engine?: string; browserMsUsed?: number; } | { ok: true; action: 'pdf' | 'screenshot'; bytes: ArrayBuffer; contentType: string; engine?: string; browserMsUsed?: number; } | { ok: false; error: string; failReason: BrowserActionFailReason; status?: number; retryAfterSec?: number; engine?: string; };
- BrowserErrorBody · interface · L68-L73 — interface BrowserErrorBody
- BrowserMarkdownBody · interface · L75-L80 — interface BrowserMarkdownBody
- parseRetryAfterHeader · function · L82-L88 — function parseRetryAfterHeader(raw: string | null): number | undefined
- parseBrowserMsUsed · function · L90-L96 — function parseBrowserMsUsed(raw: string | null): number | undefined
- mapFailReason · function · L98-L115 — function mapFailReason(status: number, code?: string): BrowserActionFailReason
- actionPath · function · L117-L119 — function actionPath(action: BrowserAction): string
- runBrowserAction · function · L125-L236 — async function runBrowserAction( env: BrowserRunEnv, action: BrowserAction, params: BrowserActionParams, ): Promise<BrowserActionResult>
- browserMarkdown · function · L238-L243 — async function browserMarkdown( env: BrowserRunEnv, params: BrowserActionParams, ): Promise<BrowserActionResult>
- browserPdf · function · L245-L250 — async function browserPdf( env: BrowserRunEnv, params: BrowserActionParams, ): Promise<BrowserActionResult>
- browserScreenshot · function · L252-L257 — async function browserScreenshot( env: BrowserRunEnv, params: BrowserActionParams, ): Promise<BrowserActionResult>
