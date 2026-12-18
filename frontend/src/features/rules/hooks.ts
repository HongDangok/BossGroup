"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { rulesApi } from "./api";

export const ruleKeys = {
  all: ["rules"] as const,
  list: () => ["rules", "list"] as const,
  detail: (code: string) => ["rules", "detail", code] as const,
};

export function useRules(enabled = true) {
  return useQuery({
    queryKey: ruleKeys.list(),
    queryFn: rulesApi.list,
    enabled,
    staleTime: 60_000,
  });
}

export function useRule(code?: string) {
  return useQuery({
    queryKey: ruleKeys.detail(code ?? "none"),
    queryFn: () => rulesApi.get(code as string),
    enabled: Boolean(code),
    staleTime: 60_000,
  });
}

export function useTestRule() {
  return useMutation({
    mutationFn: ({ code, input }: { code: string; input: Record<string, number> }) =>
      rulesApi.test(code, input),
  });
}

export function useSyncRules() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (dryRun: boolean) => rulesApi.sync(dryRun),
    onSuccess: (report) => {
      if (!report.dryRun) {
        queryClient.invalidateQueries({ queryKey: ruleKeys.all });
        queryClient.invalidateQueries({ queryKey: ["catalog"] });
      }
    },
  });
}
