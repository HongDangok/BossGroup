import { apiFetch, queryString } from "@/lib/api/client";
import type {
  AccessoryDto,
  Brand,
  DoorSystem,
  GlassTypeDto,
  OpeningType,
  PanelTypeDto,
  ProductCategory,
  ProfileDto,
  SystemVariant,
} from "./types";

export const catalogApi = {
  brands: () => apiFetch<Brand[]>("catalog/brands"),
  systems: (brandCode?: string) =>
    apiFetch<DoorSystem[]>(`catalog/systems${queryString({ brandCode })}`),
  variants: (brandCode?: string) =>
    apiFetch<SystemVariant[]>(`catalog/variants${queryString({ brandCode })}`),
  categories: () => apiFetch<ProductCategory[]>("catalog/categories"),
  openings: (variantCode: string) =>
    apiFetch<OpeningType[]>(`catalog/variants/${encodeURIComponent(variantCode)}/openings`),
  profiles: (variantCode: string) =>
    apiFetch<ProfileDto[]>(`catalog/variants/${encodeURIComponent(variantCode)}/profiles`),
  glassTypes: () => apiFetch<GlassTypeDto[]>("catalog/glass-types"),
  panelTypes: () => apiFetch<PanelTypeDto[]>("catalog/panel-types"),
  accessories: () => apiFetch<AccessoryDto[]>("catalog/accessories"),
};
