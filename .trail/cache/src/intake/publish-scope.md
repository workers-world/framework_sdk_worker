# src/intake/publish-scope.ts

- IntakePublishScopeState · interface · L17-L21 — interface IntakePublishScopeState
- getIntakePublishScope · function · L25-L27 — function getIntakePublishScope(): IntakePublishScopeState | undefined
- resolveHopFromPublishScope · function · L30-L42 — function resolveHopFromPublishScope(explicit?: IntakeHopMeta): IntakeHopMeta | undefined
- snapshotScope · function · L45-L57 — function snapshotScope(state: IntakePublishScopeState): IntakePublishScopeState
- run · method · L65-L82 — run<T>(state: IntakePublishScopeState, fn: () => T): T
- runAsync · method · L84-L101 — async runAsync<T>(state: IntakePublishScopeState, fn: () => Promise<T>): Promise<T>
