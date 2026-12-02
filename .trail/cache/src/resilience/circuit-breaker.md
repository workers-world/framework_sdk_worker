# src/resilience/circuit-breaker.ts

- CircuitState · interface · L4-L8 — interface CircuitState
- createState · function · L10-L12 — function createState(): CircuitState
- getState · function · L16-L23 — function getState(name: string): CircuitState
- isCircuitOpen · function · L25-L37 — function isCircuitOpen(name = 'default'): boolean
- recordCircuitSuccess · function · L39-L46 — function recordCircuitSuccess(name = 'default'): void
- recordCircuitFailure · function · L48-L70 — function recordCircuitFailure(name = 'default'): void
- CircuitKv · type · L77-L80 — type CircuitKv = { get(key: string): Promise<string | null>; put(key: string, value: string, options?: { expirationTtl?: number }): Promise<void>; };
- kvKey · function · L85-L87 — function kvKey(name: string): string
- readKvState · function · L89-L105 — async function readKvState(kv: CircuitKv, name: string): Promise<CircuitState>
- writeKvState · function · L107-L109 — async function writeKvState(kv: CircuitKv, name: string, state: CircuitState): Promise<void>
- isCircuitOpenKv · function · L111-L139 — async function isCircuitOpenKv( kv: CircuitKv | undefined, name = 'default', now = Date.now(), ): Promise<boolean>
- recordCircuitSuccessKv · function · L141-L163 — async function recordCircuitSuccessKv( kv: CircuitKv | undefined, name = 'default', ): Promise<void>
- recordCircuitFailureKv · function · L165-L203 — async function recordCircuitFailureKv( kv: CircuitKv | undefined, name = 'default', now = Date.now(), ): Promise<void>
