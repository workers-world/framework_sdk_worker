# src/ai/clef.ts

- ClefNoulQuestionDef · type · L9-L13 — type ClefNoulQuestionDef = { type: 'noul'; instructions: string; criteria?: { true?: string; false?: string }; };
- ClefChoiceQuestionDef · type · L15-L19 — type ClefChoiceQuestionDef = { type: 'choice'; instructions: string; criteria: Record<string, string>; };
- ClefScoreQuestionDef · type · L21-L26 — type ClefScoreQuestionDef = { type: 'score'; instructions: string; /** 有序档位说明；索引即分值（0..n-1） */ criteria: string[]; };
- ClefQuestionDef · type · L28-L28 — type ClefQuestionDef = ClefNoulQuestionDef | ClefChoiceQuestionDef | ClefScoreQuestionDef;
- ClefAnswerEntry · type · L30-L38 — type ClefAnswerEntry = { type?: string; noul?: number; choice?: string; score?: number; confidence?: number; probabilities?: Record<string, number>; legend?: Record<string, string>; };
- ClefAnswers · type · L40-L40 — type ClefAnswers = Record<string, ClefAnswerEntry | undefined>;
- ClefRunResponse · type · L42-L45 — type ClefRunResponse = { answers?: ClefAnswers; model?: string; };
- ClefEvaluateParams · type · L47-L54 — type ClefEvaluateParams = { state: string; questions: Record<string, ClefQuestionDef>; /** 覆盖默认 `@cf/cloudflare/clef-flash` */ model?: string; /** AI Gateway / Workers AI 观测 tags */ tags?: string[]; };
- ClefNoulParams · type · L57-L62 — type ClefNoulParams = { state: string; questions: Record<string, ClefNoulQuestionDef>; tags?: string[]; model?: string; };
- ClefEvaluateResult · type · L64-L66 — type ClefEvaluateResult = | { ok: true; answers: ClefAnswers; model: string } | { ok: false; error: string };
- ClefNoulResult · type · L69-L69 — type ClefNoulResult = ClefEvaluateResult;
- resolveClefModelId · function · L71-L74 — function resolveClefModelId(model?: string): string
- clefBodyModelName · function · L77-L83 — function clefBodyModelName(bindingModel: string): string
- clefNoulAnswer · function · L86-L100 — function clefNoulAnswer( answers: ClefAnswers | undefined, questionId: string, threshold: number = CLEF_NOUL_THRESHOLD_DEFAULT, ): boolean | null
- clefChoiceAnswer · function · L103-L116 — function clefChoiceAnswer( answers: ClefAnswers | undefined, questionId: string, ): string | null
- clefScoreAnswer · function · L119-L132 — function clefScoreAnswer( answers: ClefAnswers | undefined, questionId: string, ): number | null
- runClefEvaluate · function · L138-L174 — async function runClefEvaluate( ai: Ai | undefined, params: ClefEvaluateParams, ): Promise<ClefEvaluateResult>
- runClefNoul · function · L180-L185 — async function runClefNoul( ai: Ai | undefined, params: ClefEvaluateParams, ): Promise<ClefEvaluateResult>
