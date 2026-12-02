# src/workflow/step-result.ts

- WorkflowStepStatus · type · L6-L6 — type WorkflowStepStatus = 'ok' | 'skipped' | 'error';
- WorkflowStepResult · interface · L8-L14 — interface WorkflowStepResult<T = unknown>
- workflowStepOk · function · L16-L25 — function workflowStepOk<T = Record<string, never>>( message: string, payload?: T, ): WorkflowStepResult<T>
- workflowStepSkip · function · L27-L36 — function workflowStepSkip<T = Record<string, never>>( message: string, payload?: T, ): WorkflowStepResult<T>
- workflowStepErr · function · L38-L47 — function workflowStepErr<T = Record<string, never>>( message: string, payload?: T, ): WorkflowStepResult<T>
- isWorkflowStepResult · function · L49-L59 — function isWorkflowStepResult(output: unknown): output is WorkflowStepResult
- isWorkflowStepError · function · L62-L67 — function isWorkflowStepError(output: unknown): boolean
- isWorkflowStepSkipped · function · L70-L75 — function isWorkflowStepSkipped(output: unknown): boolean
- workflowStepMessage · function · L77-L83 — function workflowStepMessage(output: unknown): string | null
- WithWorkflowStepCatchOptions · type · L85-L90 — type WithWorkflowStepCatchOptions<T> = { /** 异常时并入 workflowStepErr 的 payload（如 { code }） */ extraPayload?: T; /** catch 后副作用（写 run log 等）；不改变返回信封 */ onCatch?: (message: string, error: unknown) => void | Promise<void>; };
- withWorkflowStepCatch · function · L96-L109 — async function withWorkflowStepCatch<T = Record<string, never>>( fn: () => Promise<WorkflowStepResult<T>>, opts?: WithWorkflowStepCatchOptions<T>, ): Promise<WorkflowStepResult<T>>
- unwrapWorkflowStep · function · L115-L123 — async function unwrapWorkflowStep<T>( result: WorkflowStepResult<T>, onError: (message: string, result: WorkflowStepResult<T>) => Promise<never> | never, ): Promise<T>
