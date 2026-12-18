import { apiFetch, queryString } from "@/lib/api/client";
import type { PageResponse } from "@/lib/api/types";
import type {
  CreateQuotationRequest,
  QuotationDetail,
  QuotationSummary,
} from "./types";

export const quotationApi = {
  create: (payload: CreateQuotationRequest) =>
    apiFetch<QuotationDetail>("quotations", { method: "POST", body: JSON.stringify(payload) }),
  list: (page = 0, size = 20) =>
    apiFetch<PageResponse<QuotationSummary>>(`quotations${queryString({ page, size })}`),
  get: (id: string) => apiFetch<QuotationDetail>(`quotations/${id}`),
  pdfUrl: (id: string) => `/api/proxy/quotations/${id}/pdf`,
};
