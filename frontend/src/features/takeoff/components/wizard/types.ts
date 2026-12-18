import type { TakeoffLineView } from "@/features/takeoff/types";

export type WizardLine = {
  key: string;
  ruleCode: string;
  variantCode: string;
  categoryCode: string;
  openingCode: string;
  quantity: number;
  input: Record<string, number>;
  view: TakeoffLineView;
};

export type WizardStepId = 0 | 1 | 2 | 3 | 4;
