export type PartSpec = {
  role: string | null;
  profile: string | null;
  name: string | null;
  qty: string | null;
  length: string | null;
  angle: string | null;
};

export type GlassSpec = {
  code: string | null;
  qty: string | null;
  width: string | null;
  height: string | null;
  thickness: string | null;
};

export type PanelSpec = {
  code: string | null;
  qty: string | null;
  width: string | null;
  height: string | null;
  thickness: string | null;
};

export type AccessorySpec = {
  code: string | null;
  name: string | null;
  unit: string | null;
  qty: string | null;
};

export type RuleSummary = {
  code: string;
  name: string;
  variant: string;
  category: string;
  opening: string;
  version: number | null;
  ready: boolean;
  sourcePath: string;
  contentHash: string;
};

export type RuleDetail = RuleSummary & {
  effectiveFrom: string | null;
  params: Record<string, number>;
  derived: Record<string, string>;
  parts: PartSpec[];
  glass: GlassSpec[];
  panels: PanelSpec[];
  accessories: AccessorySpec[];
};

export type RuleSyncReport = {
  dryRun: boolean;
  rulesScanned: number;
  created: string[];
  updated: string[];
  skipped: string[];
};
