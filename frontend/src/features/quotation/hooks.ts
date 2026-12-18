"use client";

import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { quotationApi } from "./api";
import type { CreateQuotationRequest } from "./types";

export const quotationKeys = {
  all: ["quotations"] as const,
  list: (page: number) => ["quotations", "list", page] as const,
  recent: (size: number) => ["quotations", "recent", size] as const,
  detail: (id: string) => ["quotations", "detail", id] as const,
};

export function useQuotations(page = 0, size = 20, enabled = true) {
  return useQuery({
    queryKey: quotationKeys.list(page),
    queryFn: () => quotationApi.list(page, size),
    placeholderData: keepPreviousData,
    enabled,
  });
}

export function useRecentQuotations(size = 5) {
  return useQuery({
    queryKey: quotationKeys.recent(size),
    queryFn: () => quotationApi.list(0, size),
  });
}

export function useQuotation(id?: string) {
  return useQuery({
    queryKey: quotationKeys.detail(id ?? "none"),
    queryFn: () => quotationApi.get(id as string),
    enabled: Boolean(id),
  });
}

export function useCreateQuotation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreateQuotationRequest) => quotationApi.create(payload),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: quotationKeys.all }),
  });
}
