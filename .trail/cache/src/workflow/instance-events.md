# src/workflow/instance-events.ts

- CfWorkflowInstanceEvent · type · L13-L26 — type CfWorkflowInstanceEvent = { instanceId: string; eventId: number; timestamp: number; type: string; stepName?: string; attempt?: number; durationMs?: number; retryDelayMs?: number; eventType?: string; output?: unknown; error?: { name: string; message: string }; params?: unknown; };
- WorkflowInstanceEventData · interface · L28-L39 — interface WorkflowInstanceEventData
- WorkflowInstanceIoEnvelope · type · L41-L41 — type WorkflowInstanceIoEnvelope = WorkerIoEnvelope<WorkflowInstanceEventData>;
- categoryForCfType · function · L49-L72 — function categoryForCfType(type: string): WorkerIoCategory
- summaryForCf · function · L74-L123 — function summaryForCf(cf: CfWorkflowInstanceEvent): string
- cfTypeToWorkerIoType · function · L129-L132 — function cfTypeToWorkerIoType(cfType: string, ns: string = DEFAULT_WORKFLOW_IO_NS): string
- isCfWorkflowTerminalType · function · L134-L136 — function isCfWorkflowTerminalType(type: string): boolean
- mapWorkflowInstanceEvent · function · L138-L181 — function mapWorkflowInstanceEvent( cf: CfWorkflowInstanceEvent, ctx: { taskId: string | number; source?: string; ns?: string }, ): WorkflowInstanceIoEnvelope
- createWorkflowStreamControl · function · L184-L217 — function createWorkflowStreamControl( kind: 'ready' | 'error' | 'end', ctx: { taskId: string | number; instanceId: string; source?: string; error?: { name: string; message: string }; }, ): WorkflowInstanceIoEnvelope
- isWorkflowIoStepStarted · function · L223-L229 — function isWorkflowIoStepStarted(type: string): boolean
- isWorkflowIoStepCompleted · function · L231-L237 — function isWorkflowIoStepCompleted(type: string): boolean
- isWorkflowIoStepErrored · function · L239-L241 — function isWorkflowIoStepErrored(type: string): boolean
- isWorkflowIoAttemptStarted · function · L243-L245 — function isWorkflowIoAttemptStarted(type: string): boolean
- isWorkflowIoAttemptCompleted · function · L247-L249 — function isWorkflowIoAttemptCompleted(type: string): boolean
- isWorkflowIoAttemptErrored · function · L251-L253 — function isWorkflowIoAttemptErrored(type: string): boolean
- isWorkflowIoWaitTimedOut · function · L256-L258 — function isWorkflowIoWaitTimedOut(type: string): boolean
- workflowIoStepEventKind · function · L261-L283 — function workflowIoStepEventKind(type: string): { started: boolean; completed: boolean; errored: boolean; }
- isWorkflowStreamControlId · function · L286-L288 — function isWorkflowStreamControlId(id: string): boolean
