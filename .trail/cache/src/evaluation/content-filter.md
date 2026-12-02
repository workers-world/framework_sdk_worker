# src/evaluation/content-filter.ts

- defaultActionForStage · function · L45-L47 — function defaultActionForStage(stage: ContentFilterStage): ContentFilterAction
- normalizeActionForStage · function · L50-L60 — function normalizeActionForStage( stage: ContentFilterStage, action?: ContentFilterAction, ): ContentFilterAction
- shouldContinuePipeline · function · L62-L64 — function shouldContinuePipeline(hit: FilterHit | null): boolean
- fieldValue · function · L66-L81 — function fieldValue(input: ContentFilterInput, field: ContentFilterField): string
- matchesKeyword · function · L83-L99 — function matchesKeyword( match: Extract<ContentFilterMatch, { type: 'keyword' }>, input: ContentFilterInput, ): boolean
- sanitizeRegexFlags · function · L105-L107 — function sanitizeRegexFlags(flags: string | undefined): string
- matchesRegex · function · L109-L122 — function matchesRegex( match: Extract<ContentFilterMatch, { type: 'regex' }>, input: ContentFilterInput, compiled?: RegExp, ): boolean
- matchesRule · function · L124-L145 — function matchesRule( rule: ContentFilterRule, input: ContentFilterInput, regexCache?: Map<string, RegExp>, ): boolean
- evaluateContentFilter · function · L148-L175 — function evaluateContentFilter( config: ContentFilterConfig | null | undefined, input: ContentFilterInput, ): ContentFilterResult
- dispatchContentFilterAction · function · L190-L199 — function dispatchContentFilterAction( hit: FilterHit, handlers?: Partial<Record<ContentFilterAction, ContentFilterHandler>>, ): ContentFilterOutcome
- shouldStopPipeline · function · L202-L207 — function shouldStopPipeline(hit: FilterHit | null): boolean
- contentFilterKvKey · function · L210-L212 — function contentFilterKvKey(stage: ContentFilterStage, ruleScope: string): string
- ValidateContentFilterOptions · interface · L222-L225 — interface ValidateContentFilterOptions
- validateContentFilterConfig · function · L228-L298 — function validateContentFilterConfig( config: ContentFilterConfig, options: ValidateContentFilterOptions = {}, ): void
- emptyContentFilterConfig · function · L300-L302 — function emptyContentFilterConfig(): ContentFilterConfig
