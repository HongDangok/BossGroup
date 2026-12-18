import { apiFetch, queryString } from "@/lib/api/client";
import type { PageResponse } from "@/lib/api/types";
import type {
  CreateTakeoffRequest,
  CuttingRunView,
  TakeoffDetail,
  TakeoffLineInput,
  TakeoffLineView,
  TakeoffSummary,
} from "./types";

export const takeoffApi = {
  preview: (lines: TakeoffLineInput[]) =>
    apiFetch<TakeoffLineView[]>("takeoffs/preview", {
      method: "POST",
      body: JSON.stringify({ lines }),
    }),
  create: (payload: CreateTakeoffRequest) =>
    apiFetch<TakeoffDetail>("takeoffs", { method: "POST", body: JSON.stringify(payload) }),
  createCuttingRun: (lines: TakeoffLineInput[]) =>
    apiFetch<CuttingRunView>("cutting-runs", {
      method: "POST",
      body: JSON.stringify({ lines }),
    }),
  list: (page = 0, size = 20) =>
    apiFetch<PageResponse<TakeoffSummary>>(`takeoffs${queryString({ page, size })}`),
  get: (id: string) => apiFetch<TakeoffDetail>(`takeoffs/${id}`),
};
