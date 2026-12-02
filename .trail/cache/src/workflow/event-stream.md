# src/workflow/event-stream.ts

- WorkflowEventSubscription · interface · L14-L16 — interface WorkflowEventSubscription
- next · method · L15-L15 — next(): Promise<IteratorResult<unknown>>
- WorkflowEventSource · interface · L18-L22 — interface WorkflowEventSource
- get · method · L19-L21 — get(id: string): Promise<{ subscribe(): Promise<WorkflowEventSubscription>; }>
- CreateWorkflowSseStreamOptions · interface · L24-L32 — interface CreateWorkflowSseStreamOptions
- createWorkflowSseStream · function · L38-L162 — function createWorkflowSseStream( workflow: WorkflowEventSource, opts: CreateWorkflowSseStreamOptions, ): ReadableStream<Uint8Array>
- start · method · L47-L157 — async start(controller)
- enqueue · function · L48-L50 — enqueue = (text: string)
- cleanup · function · L64-L78 — cleanup = ()
- onAbort · function · L80-L87 — onAbort = ()
- cancel · method · L158-L160 — cancel()
- workflowEventSseResponse · function · L164-L173 — function workflowEventSseResponse(stream: ReadableStream<Uint8Array>): Response
- noWorkflowInstanceResponse · function · L175-L188 — function noWorkflowInstanceResponse( taskId: string | number, opts: { source?: string; instanceId?: string } = {}, ): Response
