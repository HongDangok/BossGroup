"use client";

import { useParams } from "next/navigation";
import { QuotationDetailView } from "@/features/quotation/components/quotation-detail-view";

export default function QuotationDetailPage() {
  const params = useParams<{ id: string }>();
  return <QuotationDetailView id={params?.id as string} backHref="/quotations" />;
}
