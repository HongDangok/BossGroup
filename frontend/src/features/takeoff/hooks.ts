"use client";

import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { takeoffApi } from "./api";
import type { CreateTakeoffRequest, TakeoffLineInput } from "./types";

export const takeoffKeys = {
  all: ["takeoffs"] as const,
  list: (page: number) => ["takeoffs", "list", page] as const,
  detail: (id: string) => ["takeoffs", "detail", id] as const,
};

export function useTakeoffs(page = 0, size = 20, enabled = true) {
  return useQuery({
    queryKey: takeoffKeys.list(page),
    queryFn: () => takeoffApi.list(page, size),
    placeholderData: keepPreviousData,
    enabled,
  });
}

export function useTakeoff(id?: string) {
  return useQuery({
    queryKey: takeoffKeys.detail(id ?? "none"),
    queryFn: () => takeoffApi.get(id as string),
    enabled: Boolean(id),
  });
}

export function usePreviewTakeoff() {
  return useMutation({
    mutationFn: (lines: TakeoffLineInput[]) => takeoffApi.preview(lines),
  });
}

export function useCreateTakeoff() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreateTakeoffRequest) => takeoffApi.create(payload),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: takeoffKeys.all }),
  });
}

export function useCreateCuttingRun() {
  return useMutation({
    mutationFn: (lines: TakeoffLineInput[]) => takeoffApi.createCuttingRun(lines),
  });
}
