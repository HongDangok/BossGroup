import type {
  PricedBom,
  TakeoffLineInput,
  TakeoffResult,
} from "@/features/takeoff/types";

export type QuotationLineView = {
  lineNo: number;
  description: string;
  variant: string;
  category: string;
  opening: string;
  quantity: number;
  unitPrice: number;
  amount: number;
  input: Record<string, number>;
  bom: TakeoffResult;
  pricing: PricedBom;
};

export type QuotationDetail = {
  id: string;
  code: string;
  customerName: string;
  customerPhone: string | null;
  customerAddress: string | null;
  status: string;
  vatRate: number;
  discountPercent: number;
  subtotal: number;
  discountAmount: number;
  vatAmount: number;
  totalAmount: number;
  validUntil: string | null;
  notes: string | null;
  createdAt: string;
  lines: QuotationLineView[];
};

export type QuotationSummary = {
  id: string;
  code: string;
  customerName: string;
  status: string;
  totalAmount: number;
  createdAt: string;
};

export type CreateQuotationRequest = {
  customerName: string;
  customerPhone?: string;
  customerAddress?: string;
  vatRate?: number;
  discountPercent?: number;
  validUntil?: string;
  notes?: string;
  lines: TakeoffLineInput[];
};
