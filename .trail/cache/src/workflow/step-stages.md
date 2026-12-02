# src/workflow/step-stages.ts

- WorkflowStepStageEvent · interface · L10-L21 — interface WorkflowStepStageEvent
- WorkflowStepStage · interface · L23-L31 — interface WorkflowStepStage
- StepUiStatus · type · L33-L33 — type StepUiStatus = 'done' | 'skipped' | 'active' | 'error' | 'pending';
- toMpgStatus · function · L35-L48 — function toMpgStatus(status: StepUiStatus): string
- isTerminalUi · function · L50-L52 — function isTerminalUi(st: StepUiStatus): boolean
- formatDetailOutput · function · L56-L73 — function formatDetailOutput(output: unknown): string | null
- appendStepDetailLine · function · L75-L110 — function appendStepDetailLine( lines: Map<string, string[]>, stepName: string, e: WorkflowStepStageEvent, ): void
- stepStages · function · L112-L193 — function stepStages( events: readonly WorkflowStepStageEvent[], currentStepName: string | null, ): WorkflowStepStage[]
