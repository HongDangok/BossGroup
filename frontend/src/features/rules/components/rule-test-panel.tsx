"use client";

import { useEffect, useMemo, useState } from "react";
import { FlaskConical, Loader2 } from "lucide-react";
import type { RuleDetail } from "@/features/rules/types";
import { useTestRule } from "@/features/rules/hooks";
import type { TakeoffResult } from "@/features/takeoff/types";
import { BomView } from "@/features/takeoff/components/bom-view";
import { Alert } from "@/components/shared/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ApiError } from "@/lib/api/problem";
import { formatNumber } from "@/lib/format";

export function RuleTestPanel({ rule }: { rule: RuleDetail }) {
  const [width, setWidth] = useState(2000);
  const [height, setHeight] = useState(2400);
  const [params, setParams] = useState<Record<string, number>>(rule.params);
  const [result, setResult] = useState<TakeoffResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const mutation = useTestRule();

  useEffect(() => {
    setParams(rule.params);
    setResult(null);
    setError(null);
  }, [rule]);

  const paramEntries = useMemo(
    () => Object.entries(params).filter(([, value]) => Number.isFinite(value)),
    [params],
  );

  async function run() {
    setError(null);
    const input: Record<string, number> = { W: width, H: height };
    for (const [key, value] of paramEntries) input[key] = value;
    try {
      const output = await mutation.mutateAsync({ code: rule.code, input });
      setResult(output);
    } catch (caught) {
      setResult(null);
      setError(caught instanceof ApiError ? caught.message : "Không chạy được rule.");
    }
  }

  return (
    <div className="space-y-4">
      {!rule.ready ? (
        <Alert tone="warning" title="Rule chưa có BOM">
          Rule này chưa khai báo `parts`; bổ sung YAML rồi đồng bộ trước khi thử nghiệm.
        </Alert>
      ) : null}

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="space-y-1.5">
          <Label htmlFor="test-w">Chiều rộng (W)</Label>
          <Input
            id="test-w"
            type="number"
            value={width}
            min={200}
            step={10}
            className="tabular-nums"
            onChange={(event) => setWidth(Number(event.target.value))}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="test-h">Chiều cao (H)</Label>
          <Input
            id="test-h"
            type="number"
            value={height}
            min={200}
            step={10}
            className="tabular-nums"
            onChange={(event) => setHeight(Number(event.target.value))}
          />
        </div>
        {paramEntries.map(([key, value]) => (
          <div key={key} className="space-y-1.5">
            <Label htmlFor={`test-param-${key}`} className="font-mono text-[11px]">
              {key}
            </Label>
            <Input
              id={`test-param-${key}`}
              type="number"
              step={0.01}
              value={value}
              className="tabular-nums"
              onChange={(event) =>
                setParams((prev) => ({ ...prev, [key]: Number(event.target.value) }))
              }
            />
          </div>
        ))}
      </div>

      <Button onClick={run} disabled={mutation.isPending || !rule.ready}>
        {mutation.isPending ? (
          <Loader2 className="size-4 animate-spin" />
        ) : (
          <FlaskConical className="size-4" />
        )}
        {mutation.isPending ? "Đang chạy…" : "Chạy thử BOM"}
      </Button>

      {error ? <Alert tone="danger" title="Rule báo lỗi">{error}</Alert> : null}

      {result ? (
        <div className="space-y-3 rounded-2xl border border-border bg-card p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="eyebrow">Kết quả</p>
              <p className="text-sm font-semibold text-brand-950">{result.ruleName}</p>
            </div>
            <p className="text-[11px] text-muted-foreground">
              {formatNumber(width)} × {formatNumber(height)} mm
            </p>
          </div>
          <BomView result={result} />
        </div>
      ) : null}
    </div>
  );
}
