"use client";

import { useQuery } from "@tanstack/react-query";
import { catalogApi } from "./api";

export const catalogKeys = {
  all: ["catalog"] as const,
  brands: () => ["catalog", "brands"] as const,
  systems: (brandCode?: string) => ["catalog", "systems", brandCode ?? "all"] as const,
  variants: (brandCode?: string) => ["catalog", "variants", brandCode ?? "all"] as const,
  categories: () => ["catalog", "categories"] as const,
  openings: (variantCode?: string) => ["catalog", "openings", variantCode ?? "none"] as const,
  profiles: (variantCode?: string) => ["catalog", "profiles", variantCode ?? "none"] as const,
  glass: () => ["catalog", "glass"] as const,
  panels: () => ["catalog", "panels"] as const,
  accessories: () => ["catalog", "accessories"] as const,
};

export function useBrands() {
  return useQuery({ queryKey: catalogKeys.brands(), queryFn: catalogApi.brands, staleTime: 300_000 });
}

export function useSystems(brandCode?: string) {
  return useQuery({
    queryKey: catalogKeys.systems(brandCode),
    queryFn: () => catalogApi.systems(brandCode),
    staleTime: 300_000,
  });
}

export function useVariants(brandCode?: string, enabled = true) {
  return useQuery({
    queryKey: catalogKeys.variants(brandCode),
    queryFn: () => catalogApi.variants(brandCode),
    staleTime: 300_000,
    enabled,
  });
}

export function useCategories() {
  return useQuery({
    queryKey: catalogKeys.categories(),
    queryFn: catalogApi.categories,
    staleTime: 300_000,
  });
}

export function useOpenings(variantCode?: string) {
  return useQuery({
    queryKey: catalogKeys.openings(variantCode),
    queryFn: () => catalogApi.openings(variantCode as string),
    enabled: Boolean(variantCode),
    staleTime: 300_000,
  });
}

export function useProfiles(variantCode?: string) {
  return useQuery({
    queryKey: catalogKeys.profiles(variantCode),
    queryFn: () => catalogApi.profiles(variantCode as string),
    enabled: Boolean(variantCode),
    staleTime: 300_000,
  });
}

export function useGlassTypes() {
  return useQuery({ queryKey: catalogKeys.glass(), queryFn: catalogApi.glassTypes, staleTime: 300_000 });
}

export function usePanelTypes() {
  return useQuery({ queryKey: catalogKeys.panels(), queryFn: catalogApi.panelTypes, staleTime: 300_000 });
}

export function useAccessories() {
  return useQuery({
    queryKey: catalogKeys.accessories(),
    queryFn: catalogApi.accessories,
    staleTime: 300_000,
  });
}
