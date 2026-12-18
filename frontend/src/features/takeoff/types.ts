export type BomPart = {
  role: string;
  profile: string | null;
  name: string | null;
  angle: string | null;
  length: number;
  qty: number;
  lengthExpr: string | null;
  qtyExpr: string | null;
};

export type GlassLine = {
  code: string;
  width: number;
  height: number;
  qty: number;
  thickness: number | null;
  areaM2: number;
  widthExpr: string | null;
  heightExpr: string | null;
};

export type PanelLine = {
  code: string;
  width: number;
  height: number;
  qty: number;
  thickness: number | null;
  areaM2: number;
  widthExpr: string | null;
  heightExpr: string | null;
};

export type AccessoryLine = {
  code: string;
  name: string | null;
  unit: string;
  qty: number;
  qtyExpr: string | null;
};

export type TakeoffResult = {
  ruleCode: string;
  ruleName: string;
  variant: string;
  category: string;
  opening: string;
  ruleVersion: number | null;
  variables: Record<string, number>;
  parts: BomPart[];
  glass: GlassLine[];
  panels: PanelLine[];
  accessories: AccessoryLine[];
};

export type PricedComponent = {
  itemType: string;
  code: string;
  name: string | null;
  unit: string;
  quantity: number;
  unitPrice: number;
  amount: number;
};

export type PricedBom = {
  priceListCode: string | null;
  components: PricedComponent[];
  total: number;
  warnings: string[];
};

export type TakeoffLineInput = {
  variant?: string;
  category?: string;
  opening?: string;
  ruleCode?: string;
  quantity?: number;
  input: Record<string, number>;
};

export type TakeoffLineView = {
  ruleCode: string;
  ruleName: string;
  variant: string;
  category: string;
  opening: string;
  quantity: number;
  input: Record<string, number>;
  result: TakeoffResult;
  pricing: PricedBom;
  unitCost: number;
  amount: number;
};

export type CuttingRunView = {
  id: string;
  createdAt: string;
  kerfMm: number;
  newStockBars: number;
  previousRemnantsUsed: number;
  kerfLossMm: number;
  scrapMm: number;
  remnantsSaved: number;
  bars: {
    variantCode: string;
    profileCode: string;
    profileName: string;
    initialLengthMm: number;
    usedLengthMm: number;
    kerfLossMm: number;
    remnantLengthMm: number;
    sourceRemnantId: string | null;
    pieces: {
      ruleCode: string;
      ruleName: string;
      role: string;
      angle: string | null;
      lengthMm: number;
    }[];
  }[];
};

export type CreateTakeoffRequest = {
  title: string;
  note?: string;
  lines: TakeoffLineInput[];
};

export type TakeoffDetail = {
  id: string;
  code: string;
  title: string;
  status: string;
  note: string | null;
  createdAt: string;
  lines: TakeoffLineView[];
};

export type TakeoffSummary = {
  id: string;
  code: string;
  title: string;
  status: string;
  createdAt: string;
};
