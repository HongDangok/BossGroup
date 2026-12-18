"use client";

import { useParams } from "next/navigation";
import { useAuth } from "@/components/providers/auth-provider";
import { VariantDetail } from "@/features/catalog/components/variant-detail";

export default function DealerCatalogVariantPage() {
  const params = useParams<{ code: string }>();
  const { can } = useAuth();
  const code = params?.code as string;
  return (
    <VariantDetail
      variantCode={code}
      canViewRules={can("rule.read")}
      takeoffHref={`/dealer/takeoff/new?variant=${encodeURIComponent(code)}`}
      backHref="/dealer/catalog"
    />
  );
}
