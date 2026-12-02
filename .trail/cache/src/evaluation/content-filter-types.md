# src/evaluation/content-filter-types.ts

- ContentFilterStage · type · L7-L7 — type ContentFilterStage = 'before' | 'after';
- ContentFilterAction · type · L9-L15 — type ContentFilterAction = | 'block' | 'skip_llm' | 'block_notify' | 'force_digest' | 'force_alert' | 'tag_only';
- ContentFilterField · type · L17-L17 — type ContentFilterField = 'title' | 'snippet' | 'body' | 'llmSummary' | 'llmTags';
- ContentFilterMatchKeyword · interface · L19-L24 — interface ContentFilterMatchKeyword
- ContentFilterMatchRegex · interface · L26-L31 — interface ContentFilterMatchRegex
- ContentFilterMatch · type · L33-L33 — type ContentFilterMatch = ContentFilterMatchKeyword | ContentFilterMatchRegex;
- ContentFilterRule · interface · L35-L41 — interface ContentFilterRule
- ContentFilterConfig · interface · L43-L46 — interface ContentFilterConfig
- ContentFilterInput · interface · L48-L55 — interface ContentFilterInput
- FilterHit · interface · L57-L62 — interface FilterHit
- ContentFilterResult · interface · L64-L66 — interface ContentFilterResult
- ContentFilterOutcome · type · L69-L69 — type ContentFilterOutcome = 'continue' | 'stop';
- ContentFilterHandler · type · L71-L71 — type ContentFilterHandler = (hit: FilterHit) => ContentFilterOutcome;
