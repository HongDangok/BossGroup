export type Brand = {
  id: string;
  code: string;
  name: string;
  sortOrder: number;
};

export type DoorSystem = {
  id: string;
  brandId: string;
  code: string;
  name: string;
  cutAngle: number | null;
  barLengthMm: number | null;
};

export type SystemVariant = {
  id: string;
  code: string;
  name: string;
  ruleDir: string;
  glassThickness: number | null;
};

export type ProductCategory = {
  id: string;
  code: string;
  name: string;
  unitMode: string;
  sortOrder: number;
};

export type OpeningType = {
  id: string;
  code: string;
  name: string;
  ruleCode: string;
  categoryCode: string;
};

export type ProfileDto = {
  code: string;
  name: string;
  role: string;
  weightPerM: number | null;
  pricePerM: number | null;
};

export type GlassTypeDto = {
  code: string;
  name: string;
  thickness: number | null;
  pricePerM2: number | null;
};

export type PanelTypeDto = {
  code: string;
  name: string;
  thickness: number | null;
  pricePerM2: number | null;
};

export type AccessoryDto = {
  code: string;
  name: string;
  accessoryGroup: string;
  unit: string;
  price: number | null;
};
