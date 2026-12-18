"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowRight, Boxes, Ruler, ScanLine, ShoppingCart } from "lucide-react";
import type { OpeningType, SystemVariant } from "@/features/catalog/types";
import { useOpenings, useVariants } from "@/features/catalog/hooks";
import { useRule } from "@/features/rules/hooks";
import { useCreateCuttingRun, usePreviewTakeoff } from "@/features/takeoff/hooks";
import type { CuttingRunView, TakeoffLineView } from "@/features/takeoff/types";
import { useAuth } from "@/components/providers/auth-provider";
import { Alert } from "@/components/shared/alert";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { ApiError } from "@/lib/api/problem";
import { categoryName } from "@/lib/constants";
import { formatNumber, formatVnd } from "@/lib/format";
import { StepCategory } from "./wizard/step-category";
import { StepDimensions } from "./wizard/step-dimensions";
import { StepOpening } from "./wizard/step-opening";
import { StepReview } from "./wizard/step-review";
import { StepSystem } from "./wizard/step-system";
import type { WizardLine } from "./wizard/types";
import { WIZARD_STEPS, WizardStepper } from "./wizard/wizard-stepper";

export function TakeoffWizard({ mode = "admin" }: { mode?: "admin" | "dealer" }) {
  const searchParams = useSearchParams();
  const { can } = useAuth();
  const canViewRules = can("rule.read");
  const canSaveTakeoff = mode === "admin" && can("takeoff.create");
  const canQuote = can("quotation.create");
  const quotesBase = mode === "dealer" ? "/dealer/quotations" : "/quotations";

  const [step, setStep] = useState(0);
  const [brandCode, setBrandCode] = useState<string | undefined>();
  const [variant, setVariant] = useState<SystemVariant | null>(null);
  const [categoryCodes, setCategoryCodes] = useState<string[]>([]);
  const [selectedOpenings, setSelectedOpenings] = useState<OpeningType[]>([]);
  const [pendingOpenings, setPendingOpenings] = useState<OpeningType[]>([]);
  const [openingBatchInProgress, setOpeningBatchInProgress] = useState(false);
  const [opening, setOpening] = useState<OpeningType | null>(null);
  const [width, setWidth] = useState(2000);
  const [height, setHeight] = useState(2400);
  const [quantity, setQuantity] = useState(1);
  const [params, setParams] = useState<Record<string, number>>({});
  const [preview, setPreview] = useState<TakeoffLineView | null>(null);
  const [previewKey, setPreviewKey] = useState<string | null>(null);
  const [previewError, setPreviewError] = useState<string | null>(null);
  const [cuttingRun, setCuttingRun] = useState<CuttingRunView | null>(null);
  const [cuttingError, setCuttingError] = useState<string | null>(null);
  const [lines, setLines] = useState<WizardLine[]>([]);

  const ruleQuery = useRule(canViewRules ? opening?.ruleCode : undefined);
  const previewMutation = usePreviewTakeoff();
  const cuttingMutation = useCreateCuttingRun();
  const openingsForPrefill = useOpenings(variant?.code);
  const allVariants = useVariants();

  const variantParam = searchParams.get("variant");
  const categoryParam = searchParams.get("category");
  const openingParam = searchParams.get("opening");
  const prefillVariantRef = useRef(false);
  const prefillDetailRef = useRef(false);

  useEffect(() => {
    if (prefillVariantRef.current || !variantParam) return;
    const found = allVariants.data?.find(
      (item) => item.code.toLowerCase() === variantParam.toLowerCase(),
    );
    if (!found) return;
    prefillVariantRef.current = true;
    setVariant(found);
    setBrandCode(found.ruleDir.includes("/") ? found.ruleDir.split("/")[0] : undefined);
    if (categoryParam) setCategoryCodes([categoryParam]);
    setStep(categoryParam ? 2 : 1);
  }, [allVariants.data, variantParam, categoryParam]);

  useEffect(() => {
    if (prefillDetailRef.current || !openingParam || !variant) return;
    const found = (openingsForPrefill.data ?? []).find((item) => item.code === openingParam);
    if (!found) return;
    prefillDetailRef.current = true;
    setCategoryCodes([found.categoryCode]);
    setOpening(found);
    setStep(3);
  }, [openingsForPrefill.data, openingParam, variant]);

  useEffect(() => {
    if (!opening || !ruleQuery.data || ruleQuery.data.code !== opening.ruleCode) return;
    setParams(ruleQuery.data.params);
    setPreview(null);
    setPreviewKey(null);
    setPreviewError(null);
  }, [opening, ruleQuery.data]);

  const cleanParams = useMemo(() => {
    const result: Record<string, number> = {};
    for (const [key, value] of Object.entries(params)) {
      if (Number.isFinite(value)) result[key] = value;
    }
    return result;
  }, [params]);

  const currentKey = useMemo(
    () =>
      JSON.stringify({
        rule: opening?.ruleCode ?? "",
        W: width,
        H: height,
        params: cleanParams,
      }),
    [opening?.ruleCode, width, height, cleanParams],
  );
  const previewStale = Boolean(preview) && previewKey !== currentKey;

  function selectVariant(next: SystemVariant) {
    setVariant(next);
    setCategoryCodes([]);
    setSelectedOpenings([]);
    setPendingOpenings([]);
    setOpeningBatchInProgress(false);
    setOpening(null);
    setPreview(null);
    setPreviewKey(null);
    setPreviewError(null);
    setParams({});
  }

  function toggleCategory(code: string) {
    const removingCurrentOpening = categoryCodes.includes(code) && opening?.categoryCode === code;
    const removingCategory = categoryCodes.includes(code);
    setCategoryCodes((current) =>
      current.includes(code) ? current.filter((item) => item !== code) : [...current, code],
    );
    if (removingCategory) {
      setSelectedOpenings((current) => current.filter((item) => item.categoryCode !== code));
      setPendingOpenings((current) => current.filter((item) => item.categoryCode !== code));
    }
    if (removingCurrentOpening) {
      setOpening(null);
      setPreview(null);
      setPreviewKey(null);
      setPreviewError(null);
    }
  }

  function selectOpening(next: OpeningType) {
    setOpening(next);
    setWidth(2000);
    setHeight(2400);
    setQuantity(1);
    setParams({});
    setPreview(null);
    setPreviewKey(null);
    setPreviewError(null);
  }

  function toggleOpening(next: OpeningType) {
    setSelectedOpenings((current) =>
      current.some((item) => item.id === next.id)
        ? current.filter((item) => item.id !== next.id)
        : [...current, next],
    );
  }

  function startOpeningBatch() {
    const [first, ...remaining] = selectedOpenings;
    if (!first) return;
    setSelectedOpenings([]);
    setPendingOpenings(remaining);
    setOpeningBatchInProgress(true);
    selectOpening(first);
    setStep(3);
  }

  function returnToOpeningSelection() {
    navigateStep(2);
  }

  function navigateStep(nextStep: number) {
    if (openingBatchInProgress) {
      if (nextStep < 3) {
        setSelectedOpenings(opening ? [opening, ...pendingOpenings] : pendingOpenings);
        setPendingOpenings([]);
        setOpeningBatchInProgress(false);
      }
    }
    setStep(nextStep);
  }

  async function handlePreview() {
    if (!opening) return;
    setPreviewError(null);
    if (!Number.isFinite(width) || !Number.isFinite(height) || width < 200 || height < 200) {
      setPreviewError("Chiều rộng và chiều cao tối thiểu 200 mm.");
      return;
    }
    try {
      const views = await previewMutation.mutateAsync([
        {
          ruleCode: opening.ruleCode,
          quantity,
          input: { W: width, H: height, ...cleanParams },
        },
      ]);
      const first = views[0];
      if (!first) {
        setPreview(null);
        setPreviewError("Máy chủ không trả về kết quả bóc tách.");
        return;
      }
      setPreview(first);
      setPreviewKey(currentKey);
    } catch (caught) {
      setPreview(null);
      setPreviewKey(null);
      setPreviewError(
        caught instanceof ApiError ? caught.message : "Không tính được BOM. Vui lòng thử lại.",
      );
    }
  }

  function addLine() {
    if (!preview || previewStale || !opening || !variant) return;
    const line: WizardLine = {
      key: `${Date.now()}-${lines.length}`,
      ruleCode: opening.ruleCode,
      variantCode: variant.code,
      categoryCode: opening.categoryCode,
      openingCode: opening.code,
      quantity,
      input: { ...preview.input },
      view: { ...preview, quantity, amount: preview.unitCost * quantity },
    };
    setLines((prev) => [...prev, line]);
    setPreview(null);
    setPreviewKey(null);
    setCuttingRun(null);
    setCuttingError(null);
    const [next, ...remaining] = pendingOpenings;
    if (next) {
      setPendingOpenings(remaining);
      selectOpening(next);
      setStep(3);
    } else {
      setPendingOpenings([]);
      setOpeningBatchInProgress(false);
      setStep(2);
    }
  }

  function removeLine(key: string) {
    const next = lines.filter((line) => line.key !== key);
    setLines(next);
    setCuttingRun(null);
    setCuttingError(null);
    if (next.length === 0) navigateStep(2);
  }

  function updateQuantity(key: string, quantityValue: number) {
    setLines((prev) =>
      prev.map((line) =>
        line.key === key
          ? {
              ...line,
              quantity: quantityValue,
              view: { ...line.view, quantity: quantityValue, amount: line.view.unitCost * quantityValue },
            }
          : line,
      ),
    );
    setCuttingRun(null);
    setCuttingError(null);
  }

  const subtotal = lines.reduce((sum, line) => sum + line.view.unitCost * line.quantity, 0);
  const warningSet = new Set(lines.flatMap((line) => line.view.pricing.warnings));
  const quoteLines = lines.map((line) => ({
    ruleCode: line.ruleCode,
    variant: line.variantCode,
    category: line.categoryCode,
    opening: line.openingCode,
    quantity: line.quantity,
    input: line.input,
  }));

  async function handleOptimizeCutting() {
    setCuttingError(null);
    try {
      const result = await cuttingMutation.mutateAsync(quoteLines);
      setCuttingRun(result);
    } catch (caught) {
      setCuttingRun(null);
      setCuttingError(
        caught instanceof ApiError
          ? caught.message
          : "Không tối ưu được. Vui lòng kiểm tra các dòng sản phẩm rồi thử lại.",
      );
    }
  }

  const maxReached =
    lines.length > 0 ? 4 : opening ? 3 : categoryCodes.length > 0 ? 2 : variant ? 1 : 0;

  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_300px]">
      <div className="surface space-y-5 p-5 sm:p-6">
        <WizardStepper current={step} maxReached={maxReached} onSelect={navigateStep} />
        <Separator />

        {step === 0 ? (
          <StepSystem
            brandCode={brandCode}
            onBrandChange={setBrandCode}
            variant={variant}
            onSelectVariant={selectVariant}
            onNext={() => setStep(1)}
          />
        ) : null}

        {step === 1 ? (
          variant ? (
            <StepCategory
              variant={variant}
              categoryCodes={categoryCodes}
              onToggle={toggleCategory}
              onBack={() => setStep(0)}
              onNext={() => setStep(2)}
            />
          ) : (
            <InvalidStep onBack={() => setStep(0)} />
          )
        ) : null}

        {step === 2 ? (
          variant && categoryCodes.length > 0 ? (
            <StepOpening
              variant={variant}
              categoryCodes={categoryCodes}
              selectedOpenings={selectedOpenings}
              lineCount={lines.length}
              onToggle={toggleOpening}
              onBack={() => setStep(1)}
              onNext={startOpeningBatch}
              onViewCart={() => setStep(4)}
              canViewRules={canViewRules}
            />
          ) : (
            <InvalidStep onBack={() => setStep(1)} />
          )
        ) : null}

        {step === 3 ? (
          opening && variant ? (
            <StepDimensions
              opening={opening}
              rule={ruleQuery.data}
              ruleLoading={canViewRules && ruleQuery.isLoading}
              ruleError={
                canViewRules && ruleQuery.isError
                  ? ruleQuery.error instanceof Error
                    ? ruleQuery.error.message
                    : "Lỗi tải rule"
                  : null
              }
              width={width}
              height={height}
              quantity={quantity}
              params={params}
              onWidth={(value) => setWidth(value)}
              onHeight={(value) => setHeight(value)}
              onQuantity={setQuantity}
              onParam={(key, value) => setParams((prev) => ({ ...prev, [key]: value }))}
              preview={preview}
              previewStale={previewStale}
              previewError={previewError}
              previewing={previewMutation.isPending}
              onPreview={handlePreview}
              onAdd={addLine}
              onBack={returnToOpeningSelection}
            />
          ) : (
            <InvalidStep onBack={() => setStep(2)} />
          )
        ) : null}

        {step === 4 ? (
          <StepReview
            lines={lines}
            subtotal={subtotal}
            quoteLines={quoteLines}
            warnings={[...warningSet]}
            canSaveTakeoff={canSaveTakeoff}
            canQuote={canQuote}
            quotesBase={quotesBase}
            cuttingRun={cuttingRun}
            cuttingPending={cuttingMutation.isPending}
            cuttingError={cuttingError}
            onRemove={removeLine}
            onQuantity={updateQuantity}
            onBack={returnToOpeningSelection}
            onOptimizeCutting={handleOptimizeCutting}
            onAddMore={() => {
              setOpening(null);
              setPendingOpenings([]);
              setOpeningBatchInProgress(false);
              setPreview(null);
              setSelectedOpenings([]);
              setStep(2);
            }}
          />
        ) : null}
      </div>

      <aside className="space-y-3">
        <div className="surface sticky top-24 space-y-4 p-4">
          <div>
            <p className="eyebrow">Cấu hình đang chọn</p>
            <p className="mt-1 text-sm font-semibold text-brand-950">
              {variant ? variant.name : "Chưa chọn hệ nhôm"}
            </p>
          </div>

          <div className="space-y-2.5 text-[12px]">
            <SummaryRow
              icon={Boxes}
              label="Danh mục"
              value={
                opening
                  ? categoryName(opening.categoryCode)
                  : categoryCodes.length > 0
                    ? categoryCodes.map(categoryName).join(", ")
                    : "—"
              }
            />
            <SummaryRow icon={ScanLine} label="Kiểu mở" value={opening?.name ?? "—"} />
            <SummaryRow
              icon={Ruler}
              label="Kích thước"
              value={opening ? `${formatNumber(width)} × ${formatNumber(height)} mm` : "—"}
            />
            <SummaryRow
              icon={ShoppingCart}
              label="Giỏ bóc tách"
              value={`${lines.length} dòng`}
              extra={subtotal > 0 ? formatVnd(subtotal) : undefined}
            />
          </div>

          <div className="rounded-xl bg-brand-950 p-3.5 text-white">
            <p className="text-[10px] uppercase tracking-wider text-white/60">Tạm tính</p>
            <p className="mt-1 text-xl font-semibold tabular-nums">
              {warningSet.size > 0 ? "Chưa đủ giá" : formatVnd(subtotal)}
            </p>
            <p className="mt-0.5 text-[10px] text-white/60">Chưa gồm VAT, theo bảng giá hiện hành</p>
          </div>

          <div className="flex items-center justify-between text-[11px] text-muted-foreground">
            <span>Bước {Math.min(step + 1, WIZARD_STEPS.length)}/5</span>
            <span>{WIZARD_STEPS[step].label}</span>
          </div>

          {mode === "admin" && !canViewRules ? (
            <Alert tone="info" title="Không có quyền xem rule">
              Vẫn tính được BOM, nhưng không hiển thị tham số kỹ thuật chi tiết.
            </Alert>
          ) : null}

          {lines.length > 0 && step !== 4 ? (
            <Link
              href="#"
              onClick={(event) => {
                event.preventDefault();
                setStep(4);
              }}
              className="inline-flex items-center gap-1 text-[12px] font-medium text-brand-700 hover:underline"
            >
              Xem giỏ bóc tách
              <ArrowRight className="size-3.5" />
            </Link>
          ) : null}

          {step === 4 && lines.length > 0 ? (
            <Badge variant="success" className="w-fit">
              Sẵn sàng lưu hoặc báo giá
            </Badge>
          ) : null}
        </div>
      </aside>
    </div>
  );
}

function SummaryRow({
  icon: Icon,
  label,
  value,
  extra,
}: {
  icon: typeof Boxes;
  label: string;
  value: string;
  extra?: string;
}) {
  return (
    <div className="flex items-start justify-between gap-2">
      <span className="inline-flex items-center gap-1.5 text-muted-foreground">
        <Icon className="size-3.5" />
        {label}
      </span>
      <span className="max-w-[150px] text-right font-medium text-foreground">
        {value}
        {extra ? <span className="block text-[10px] text-muted-foreground">{extra}</span> : null}
      </span>
    </div>
  );
}

function InvalidStep({ onBack }: { onBack: () => void }) {
  return (
    <div className="space-y-3 py-6 text-center">
      <p className="text-sm text-muted-foreground">Thiếu lựa chọn cho bước này.</p>
      <button type="button" onClick={onBack} className="text-sm font-medium text-brand-700 hover:underline">
        Quay lại bước trước
      </button>
    </div>
  );
}
