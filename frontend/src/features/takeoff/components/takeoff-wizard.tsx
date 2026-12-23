"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowRight, Boxes, Calculator, Check, Loader2, Ruler, ScanLine, ShoppingCart } from "lucide-react";
import { toast } from "sonner";
import type { OpeningType, SystemVariant } from "@/features/catalog/types";
import { useOpenings, useVariants } from "@/features/catalog/hooks";
import { useRule } from "@/features/rules/hooks";
import { useCreateCuttingRun, usePreviewTakeoff } from "@/features/takeoff/hooks";
import type { CuttingRunView, TakeoffLineInput, TakeoffLineView } from "@/features/takeoff/types";
import { exportPreviewToExcel } from "@/features/takeoff/export/preview-excel";
import { useAuth } from "@/components/providers/auth-provider";
import { Alert } from "@/components/shared/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { ApiError } from "@/lib/api/problem";
import { categoryName } from "@/lib/constants";
import { formatNumber, formatVnd } from "@/lib/format";
import { cn } from "@/lib/utils";
import { StepCategory } from "./wizard/step-category";
import { StepDimensions } from "./wizard/step-dimensions";
import { StepOpening } from "./wizard/step-opening";
import { StepReview } from "./wizard/step-review";
import { StepSystem } from "./wizard/step-system";
import type { WizardLine } from "./wizard/types";
import type { QuickConfigApply } from "./wizard/quick-config";
import { WIZARD_STEPS, WizardStepper } from "./wizard/wizard-stepper";
import { PreviewCombined } from "./wizard/preview-combined";
import type { CombinedPreviewItem } from "./wizard/preview-combined";

type DimensionDraft = {
  openingCode: string;
  categoryCode: string;
  width: number;
  height: number;
  quantity: number;
  params: Record<string, number>;
  preview: TakeoffLineView | null;
  previewKey: string | null;
  previewError: string | null;
};

function cleanParamsOf(params: Record<string, number>) {
  const result: Record<string, number> = {};
  for (const [key, value] of Object.entries(params)) {
    if (Number.isFinite(value)) result[key] = value;
  }
  return result;
}

function draftKey(ruleCode: string, width: number, height: number, params: Record<string, number>) {
  return JSON.stringify({
    rule: ruleCode,
    W: width,
    H: height,
    params: cleanParamsOf(params),
  });
}

function defaultDraft(item: OpeningType): DimensionDraft {
  return {
    openingCode: item.code,
    categoryCode: item.categoryCode,
    width: 2000,
    height: 2400,
    quantity: 1,
    params: {},
    preview: null,
    previewKey: null,
    previewError: null,
  };
}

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
  const [batchOpenings, setBatchOpenings] = useState<OpeningType[]>([]);
  const [openingBatchInProgress, setOpeningBatchInProgress] = useState(false);
  const [opening, setOpening] = useState<OpeningType | null>(null);
  const [drafts, setDrafts] = useState<Record<string, DimensionDraft>>({});
  const [cuttingRun, setCuttingRun] = useState<CuttingRunView | null>(null);
  const [cuttingError, setCuttingError] = useState<string | null>(null);
  const [showAllPreview, setShowAllPreview] = useState(false);
  const [exportingExcel, setExportingExcel] = useState(false);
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
    selectOpening(found);
    setStep(3);
  }, [openingsForPrefill.data, openingParam, variant]);

  useEffect(() => {
    if (!opening || !ruleQuery.data || ruleQuery.data.code !== opening.ruleCode) return;
    setDrafts((prev) => {
      const draft = prev[opening.id];
      if (!draft) return prev;
      // Gộp tham số mặc định của rule UNDER override sẵn có (luồng vẽ nhanh
      // prefill một phần params) — giá trị người dùng đã sửa luôn thắng.
      const withParams = { ...draft, params: { ...ruleQuery.data.params, ...draft.params } };
      // Preview tính với engine tự bù tham số còn thiếu bằng mặc định của rule —
      // khi rule nạp xong thì refresh key để không bị đánh dấu stale giả,
      // trừ khi W/H đã đổi sau khi tính
      if (draft.preview && draft.previewKey) {
        try {
          const parsed = JSON.parse(draft.previewKey) as { rule?: string; W?: number; H?: number };
          if (parsed && parsed.rule === opening.ruleCode && parsed.W === draft.width && parsed.H === draft.height) {
            withParams.previewKey = draftKey(
              opening.ruleCode,
              withParams.width,
              withParams.height,
              withParams.params,
            );
          }
        } catch {
          // giữ nguyên key cũ
        }
      }
      if (
        Object.keys(withParams.params).length === Object.keys(draft.params).length &&
        withParams.previewKey === draft.previewKey
      ) {
        return prev;
      }
      return { ...prev, [opening.id]: withParams };
    });
  }, [opening, ruleQuery.data]);

  const activeDraft = opening ? drafts[opening.id] ?? null : null;
  const activeKey = useMemo(
    () =>
      opening && activeDraft
        ? draftKey(opening.ruleCode, activeDraft.width, activeDraft.height, activeDraft.params)
        : null,
    [activeDraft, opening],
  );
  const previewStale = Boolean(
    activeDraft?.preview && activeDraft.previewKey !== activeKey,
  );

  const combinedItems = useMemo<CombinedPreviewItem[]>(() => {
    if (batchOpenings.length <= 1) return [];
    const addedKeys = new Set(lines.map((line) => `${line.categoryCode}/${line.openingCode}`));
    return batchOpenings.flatMap((item) => {
      const draft = drafts[item.id];
      if (!draft?.preview) return [];
      return [
        {
          key: item.id,
          name: item.name,
          categoryCode: item.categoryCode,
          width: draft.width,
          height: draft.height,
          quantity: draft.quantity,
          preview: draft.preview,
          stale: draft.previewKey !== draftKey(item.ruleCode, draft.width, draft.height, draft.params),
          added: addedKeys.has(`${item.categoryCode}/${item.code}`),
        },
      ];
    });
  }, [batchOpenings, drafts, lines]);

  function selectVariant(next: SystemVariant) {
    setVariant(next);
    setCategoryCodes([]);
    setSelectedOpenings([]);
    setPendingOpenings([]);
    setBatchOpenings([]);
    setOpeningBatchInProgress(false);
    setOpening(null);
    setShowAllPreview(false);
    setDrafts({});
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
      setDrafts((prev) => {
        const next: Record<string, DimensionDraft> = {};
        for (const [id, draft] of Object.entries(prev)) {
          if (draft.categoryCode !== code) next[id] = draft;
        }
        return next;
      });
    }
    if (removingCurrentOpening) {
      setOpening(null);
      setShowAllPreview(false);
    }
  }

  function updateDraft(id: string, patch: Partial<DimensionDraft>) {
    setDrafts((prev) =>
      prev[id] ? { ...prev, [id]: { ...prev[id], ...patch } } : prev,
    );
  }

  function selectOpening(next: OpeningType) {
    setOpening(next);
    setDrafts((prev) =>
      prev[next.id] ? prev : { ...prev, [next.id]: defaultDraft(next) },
    );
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
    setBatchOpenings(selectedOpenings);
    setSelectedOpenings([]);
    setPendingOpenings(remaining);
    setOpeningBatchInProgress(true);
    setShowAllPreview(false);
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

  async function runPreviewFor(
    target: OpeningType,
    width: number,
    height: number,
    quantity: number,
    params: Record<string, number>,
  ) {
    const setError = (message: string | null) =>
      setDrafts((prev) =>
        prev[target.id] ? { ...prev, [target.id]: { ...prev[target.id], previewError: message } } : prev,
      );
    setError(null);
    if (!Number.isFinite(width) || !Number.isFinite(height) || width < 200 || height < 200) {
      setError("Chiều rộng và chiều cao tối thiểu 200 mm.");
      return;
    }
    const requestedKey = draftKey(target.ruleCode, width, height, params);
    try {
      const views = await previewMutation.mutateAsync([
        {
          ruleCode: target.ruleCode,
          quantity,
          input: { W: width, H: height, ...cleanParamsOf(params) },
        },
      ]);
      const first = views[0];
      if (!first) {
        setDrafts((prev) =>
          prev[target.id]
            ? {
                ...prev,
                [target.id]: { ...prev[target.id], preview: null, previewKey: null, previewError: "Máy chủ không trả về kết quả bóc tách." },
              }
            : prev,
        );
        return;
      }
      setDrafts((prev) => {
        const draft = prev[target.id];
        if (!draft) return prev;
        // Nếu đầu vào chưa đổi (kể cả khi rule đã gộp thêm tham số mặc định)
        // thì đánh key theo draft hiện tại để preview không bị stale giả;
        // ngược lại giữ key theo lúc gọi để preview bị đánh dấu stale.
        const unchanged =
          draft.width === width &&
          draft.height === height &&
          Object.entries(params).every(([key, value]) => draft.params[key] === value);
        const key = unchanged
          ? draftKey(target.ruleCode, draft.width, draft.height, draft.params)
          : requestedKey;
        return { ...prev, [target.id]: { ...draft, preview: first, previewKey: key, previewError: null } };
      });
    } catch (caught) {
      setDrafts((prev) =>
        prev[target.id]
          ? {
              ...prev,
              [target.id]: {
                ...prev[target.id],
                preview: null,
                previewKey: null,
                previewError:
                  caught instanceof ApiError ? caught.message : "Không tính được BOM. Vui lòng thử lại.",
              },
            }
          : prev,
      );
    }
  }

  async function handlePreview() {
    if (!opening) return;
    const draft = drafts[opening.id];
    if (!draft) return;
    setShowAllPreview(false);
    await runPreviewFor(opening, draft.width, draft.height, draft.quantity, draft.params);
  }

  function applyQuickConfig(apply: QuickConfigApply) {
    setBatchOpenings([]);
    setPendingOpenings([]);
    setOpeningBatchInProgress(false);
    setShowAllPreview(false);
    selectOpening(apply.opening);
    setDrafts((prev) => ({
      ...prev,
      [apply.opening.id]: {
        ...defaultDraft(apply.opening),
        width: apply.width,
        height: apply.height,
        params: apply.params,
      },
    }));
    setStep(3);
    void runPreviewFor(apply.opening, apply.width, apply.height, 1, apply.params);
  }

  async function handlePreviewAll() {
    if (batchOpenings.length === 0) return;
    const pending: { id: string; ruleCode: string; key: string; request: TakeoffLineInput }[] = [];
    const errors: Record<string, string> = {};
    const created: Record<string, DimensionDraft> = {};
    for (const item of batchOpenings) {
      const draft = drafts[item.id] ?? (created[item.id] = defaultDraft(item));
      if (
        !Number.isFinite(draft.width) ||
        !Number.isFinite(draft.height) ||
        draft.width < 200 ||
        draft.height < 200
      ) {
        errors[item.id] = "Chiều rộng và chiều cao tối thiểu 200 mm.";
        continue;
      }
      pending.push({
        id: item.id,
        ruleCode: item.ruleCode,
        // key tính từ giá trị lúc gọi — nếu người dùng sửa trong lúc chờ thì preview được đánh dấu stale
        key: draftKey(item.ruleCode, draft.width, draft.height, draft.params),
        request: {
          ruleCode: item.ruleCode,
          quantity: draft.quantity,
          input: { W: draft.width, H: draft.height, ...cleanParamsOf(draft.params) },
        },
      });
    }
    setDrafts((prev) => {
      const next = { ...prev, ...created };
      for (const item of batchOpenings) {
        const draft = next[item.id];
        if (!draft) continue;
        next[item.id] = { ...draft, previewError: errors[item.id] ?? null };
      }
      return next;
    });
    if (pending.length === 0) return;
    try {
      const views = await previewMutation.mutateAsync(pending.map((p) => p.request));
      const computed: { id: string; view: TakeoffLineView; key: string }[] = [];
      pending.forEach((p, index) => {
        const view = views[index];
        if (view) computed.push({ id: p.id, view, key: p.key });
      });
      setDrafts((prev) => {
        const next = { ...prev, ...created };
        for (const item of computed) {
          const draft = next[item.id];
          if (!draft) continue;
          next[item.id] = { ...draft, preview: item.view, previewKey: item.key, previewError: null };
        }
        return next;
      });
      if (computed.length > 0) {
        setShowAllPreview(true);
        toast.success(`Đã tính BOM cho ${computed.length} kiểu mở`);
      }
    } catch (caught) {
      const message =
        caught instanceof ApiError ? caught.message : "Không tính được BOM. Vui lòng thử lại.";
      setDrafts((prev) => {
        const next = { ...prev, ...created };
        for (const p of pending) {
          const draft = next[p.id];
          if (!draft) continue;
          next[p.id] = { ...draft, previewError: message };
        }
        return next;
      });
    }
  }

  async function handleExportExcel() {
    if (combinedItems.length === 0) return;
    setExportingExcel(true);
    try {
      await exportPreviewToExcel(
        combinedItems.map((item) => ({
          name: item.name,
          ruleCode: item.preview.ruleCode,
          categoryCode: item.categoryCode,
          width: item.width,
          height: item.height,
          quantity: item.quantity,
          variables: item.preview.result.variables,
          preview: item.preview,
        })),
      );
      toast.success("Đã xuất file Excel");
    } catch (caught) {
      toast.error(
        caught instanceof Error && caught.message
          ? caught.message
          : "Xuất Excel thất bại. Vui lòng thử lại.",
      );
    } finally {
      setExportingExcel(false);
    }
  }

  function addLine() {
    if (!opening || !variant) return;
    const draft = drafts[opening.id];
    if (!draft?.preview || draft.previewKey !== draftKey(opening.ruleCode, draft.width, draft.height, draft.params)) return;
    const line: WizardLine = {
      key: `${Date.now()}-${lines.length}`,
      ruleCode: opening.ruleCode,
      variantCode: variant.code,
      categoryCode: opening.categoryCode,
      openingCode: opening.code,
      quantity: draft.quantity,
      input: { ...draft.preview.input },
      view: {
        ...draft.preview,
        quantity: draft.quantity,
        amount: draft.preview.unitCost * draft.quantity,
      },
    };
    setLines((prev) => [...prev, line]);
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
              onQuickConfig={applyQuickConfig}
              canViewRules={canViewRules}
            />
          ) : (
            <InvalidStep onBack={() => setStep(1)} />
          )
        ) : null}

        {step === 3 ? (
          opening && variant && activeDraft ? (
            <div className="space-y-4">
              {batchOpenings.length > 1 ? (
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <OpeningTabs
                    openings={batchOpenings}
                    activeId={opening.id}
                    addedKeys={new Set(lines.map((line) => `${line.categoryCode}/${line.openingCode}`))}
                    onSelect={selectOpening}
                  />
                  <Button
                    variant="outline"
                    onClick={handlePreviewAll}
                    disabled={previewMutation.isPending}
                    className="shrink-0"
                  >
                    {previewMutation.isPending ? (
                      <Loader2 className="size-4 animate-spin" />
                    ) : (
                      <Calculator className="size-4" />
                    )}
                    Tính BOM tất cả
                  </Button>
                </div>
              ) : null}
              <StepDimensions
                key={opening.id}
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
                width={activeDraft.width}
                height={activeDraft.height}
                quantity={activeDraft.quantity}
                params={activeDraft.params}
                onWidth={(value) => updateDraft(opening.id, { width: value })}
                onHeight={(value) => updateDraft(opening.id, { height: value })}
                onQuantity={(value) => updateDraft(opening.id, { quantity: value })}
                onParam={(key, value) =>
                  updateDraft(opening.id, { params: { ...activeDraft.params, [key]: value } })
                }
                preview={activeDraft.preview}
                previewStale={previewStale}
                previewError={activeDraft.previewError}
                previewing={previewMutation.isPending}
                hidePreview={showAllPreview}
                onPreview={handlePreview}
                onAdd={addLine}
                onBack={returnToOpeningSelection}
              />
              {showAllPreview && combinedItems.length > 0 ? (
                <PreviewCombined
                  items={combinedItems}
                  exporting={exportingExcel}
                  onExport={handleExportExcel}
                />
              ) : null}
            </div>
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
              setBatchOpenings([]);
              setShowAllPreview(false);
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
              value={
                opening && activeDraft
                  ? `${formatNumber(activeDraft.width)} × ${formatNumber(activeDraft.height)} mm`
                  : "—"
              }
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

function OpeningTabs({
  openings,
  activeId,
  addedKeys,
  onSelect,
}: {
  openings: OpeningType[];
  activeId: string;
  addedKeys: Set<string>;
  onSelect: (opening: OpeningType) => void;
}) {
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {openings.map((item) => {
        const active = item.id === activeId;
        const added = addedKeys.has(`${item.categoryCode}/${item.code}`);
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => onSelect(item)}
            className={cn(
              "inline-flex max-w-full items-center gap-1.5 rounded-full border px-3 py-1.5 text-[12px] font-medium transition-colors",
              active
                ? "border-brand-950 bg-brand-950 text-white"
                : "border-border bg-card text-brand-950 hover:border-brand-300",
            )}
          >
            {added ? (
              <Check className={cn("size-3.5 shrink-0", active ? "text-emerald-300" : "text-emerald-600")} />
            ) : (
              <Ruler className="size-3.5 shrink-0 opacity-70" />
            )}
            <span className="truncate">{item.name}</span>
          </button>
        );
      })}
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
