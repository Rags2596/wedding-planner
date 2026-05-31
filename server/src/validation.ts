import { z } from "zod";
import { COLLECTIONS, type CollectionKey } from "./types.js";

export const collectionKeySchema = z.enum(COLLECTIONS as [CollectionKey, ...CollectionKey[]]);

export const onboardingSchema = z.object({
  partnerA: z.string().min(1),
  partnerB: z.string().min(1),
  date: z.string().min(1),
  venueCity: z.string(),
  events: z.array(z.string()),
  eventDefs: z
    .array(
      z.object({
        id: z.string().min(1),
        label: z.string().min(1),
        hint: z.string(),
        order: z.number(),
      }),
    )
    .default([]),
  budgetTotal: z.number().nonnegative(),
});

/** Any item body must have an `id`; everything else we validate per-collection. */
export const itemSchema = z
  .object({ id: z.union([z.string(), z.number()]) })
  .passthrough();

export const patchSchema = z.record(z.string(), z.unknown());

export const settingsKeySchema = z.enum(["couple", "budgetTotal"]);
