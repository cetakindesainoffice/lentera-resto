import { newId } from "./db";
import type { VariantGroup, VariantOption } from "./types";

export interface VariantOptionInput {
  name?: string;
  priceDelta?: number;
}

export interface VariantGroupInput {
  name?: string;
  required?: boolean;
  maxSelect?: number;
  options?: VariantOptionInput[];
}

export function normalizeVariants(groups: VariantGroupInput[] | undefined): VariantGroup[] {
  if (!groups) return [];
  return groups.map((group) => {
    const options: VariantOption[] = (group.options ?? [])
      .filter((option) => option.name?.trim())
      .map((option) => ({
        id: newId("vo"),
        name: option.name!.trim(),
        priceDelta: Math.round(Number(option.priceDelta ?? 0)),
      }));
    return {
      id: newId("vg"),
      name: group.name?.trim() || "Varian",
      required: Boolean(group.required),
      maxSelect: Math.max(1, Number(group.maxSelect ?? 1)),
      options,
    };
  });
}
