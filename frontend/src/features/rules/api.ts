import { apiFetch, queryString } from "@/lib/api/client";
import type { TakeoffResult } from "@/features/takeoff/types";
import type { RuleDetail, RuleSyncReport, RuleSummary } from "./types";

export const rulesApi = {
  list: () => apiFetch<RuleSummary[]>("rules"),
  get: (code: string) => apiFetch<RuleDetail>(`rules/${encodeURIComponent(code)}`),
  test: (code: string, input: Record<string, number>) =>
    apiFetch<TakeoffResult>(`rules/${encodeURIComponent(code)}/test`, {
      method: "POST",
      body: JSON.stringify(input),
    }),
  sync: (dryRun: boolean) =>
    apiFetch<RuleSyncReport>(`rules/sync${queryString({ dryRun })}`, { method: "POST" }),
};
