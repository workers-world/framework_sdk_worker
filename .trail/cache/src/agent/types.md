# src/agent/types.ts

- AgentProviderId · type · L2-L2 — type AgentProviderId = 'cursor' | 'selfhosted' | 'smoke' | 'copilot';
- isAgentProviderId · function · L11-L13 — function isAgentProviderId(value: string): value is AgentProviderId
- AgentModelEntry · interface · L15-L20 — interface AgentModelEntry
- AgentModelsListResult · interface · L22-L28 — interface AgentModelsListResult
- AgentModelRef · interface · L31-L34 — interface AgentModelRef
- AgentRunRef · interface · L36-L40 — interface AgentRunRef
- AgentCreateInput · interface · L42-L52 — interface AgentCreateInput
- AgentCreateResult · interface · L54-L59 — interface AgentCreateResult
- AgentRunResult · interface · L61-L67 — interface AgentRunResult
- AgentListedRun · interface · L70-L76 — interface AgentListedRun
- AgentListByPrResult · interface · L78-L84 — interface AgentListByPrResult
- AgentArchiveCode · type · L86-L86 — type AgentArchiveCode = 'ok' | 'already_archived' | 'not_found' | 'error';
- AgentArchiveResult · interface · L88-L94 — interface AgentArchiveResult
- AgentStreamEventType · type · L97-L97 — type AgentStreamEventType = 'status' | 'message' | 'tool_call' | 'result' | 'error' | 'meta';
- AgentStreamEvent · interface · L99-L103 — interface AgentStreamEvent
- AgentStreamOptions · interface · L105-L107 — interface AgentStreamOptions
