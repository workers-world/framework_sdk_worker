# src/hono/create-app.ts

- CreateWorkerAppOptions · interface · L6-L8 — interface CreateWorkerAppOptions
- RegisterableApp · interface · L15-L29 — interface RegisterableApp
- use · method · L16-L16 — use(path: string, handler: unknown): unknown
- get · method · L17-L22 — get( path: string, handler: (c: { json: (body: unknown, status?: number) => Response; }) => Response | Promise<Response>, ): unknown
- onError · method · L23-L28 — onError( handler: ( err: unknown, c: { json: (body: unknown, status?: number) => Response }, ) => Response | Promise<Response>, ): unknown
- createWorkerApp · function · L31-L39 — function createWorkerApp(options?: CreateWorkerAppOptions): Hono<Env>
- registerHealthRoute · function · L41-L43 — function registerHealthRoute(app: RegisterableApp): void
- registerOpenApiRoute · function · L46-L48 — function registerOpenApiRoute(app: RegisterableApp, doc: OpenApiDoc): void
- registerNotFoundRoute · function · L50-L52 — function registerNotFoundRoute(app: RegisterableApp): void
- registerGlobalErrorHandler · function · L54-L63 — function registerGlobalErrorHandler( app: RegisterableApp, message = '内部错误', code = 'INTERNAL_ERROR', ): void
