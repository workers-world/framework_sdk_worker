# src/workflow/create-if-absent.ts

- WorkflowCreateBatchError · type · L14-L19 — type WorkflowCreateBatchError = { index?: number; id?: string; code?: number | string; message?: string; };
- WorkflowCreateBatchResult · type · L22-L25 — type WorkflowCreateBatchResult = { created: WorkflowInstance[]; errors: WorkflowCreateBatchError[]; };
- WorkflowWithObjectCreateBatch · type · L31-L35 — type WorkflowWithObjectCreateBatch = { createBatch(options: { instances: Array<{ id: string; params?: unknown }>; }): Promise<WorkflowCreateBatchResult>; };
- CreateWorkflowIfAbsentOptions · type · L37-L40 — type CreateWorkflowIfAbsentOptions = { id: string; params?: unknown; };
- createWorkflowIfAbsent · function · L50-L75 — async function createWorkflowIfAbsent( workflow: WorkflowWithObjectCreateBatch | Workflow, options: CreateWorkflowIfAbsentOptions, ): Promise<WorkflowInstance | null>
