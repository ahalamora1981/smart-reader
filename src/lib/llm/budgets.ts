/**
 * Token budgets per task.
 *
 * Both built-in providers are *reasoning* models: they emit reasoning_content tokens
 * before any visible content, and those count against max_tokens. Budgets below ~800
 * regularly end the stream with finish_reason=length and an empty answer.
 * (Measured 2026-12-08: mimo ~110 reasoning chars; qwen4 ~270 reasoning tokens.)
 */
export const TOKEN_BUDGET = {
  scan: 1200,
  explain: 1600,
  followup: 2000,
  segment: 1800,
  probe: 800,
} as const;

export const TEMPERATURE = {
  scan: 0.2,
  explain: 0.3,
  followup: 0.4,
  segment: 0.3,
} as const;
