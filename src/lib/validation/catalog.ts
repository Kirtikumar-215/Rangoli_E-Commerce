import { z } from 'zod';

export const catalogQuerySchema = z.object({
  categorySlug: z
    .string()
    .trim()
    .regex(/^[a-z0-9-]+$/)
    .max(80)
    .optional(),
  collectionSlug: z
    .string()
    .trim()
    .regex(/^[a-z0-9-]+$/)
    .max(80)
    .optional(),
  search: z.string().trim().max(120).optional(),
  fabric: z.string().trim().max(60).optional(),
  has3d: z.boolean().optional(),
  sort: z.enum(['newest', 'price_asc', 'price_desc', 'name_asc']).default('newest'),
  limit: z.number().int().min(1).max(60).default(24),
  offset: z.number().int().min(0).default(0),
});

export const slugSchema = z
  .string()
  .trim()
  .min(1)
  .max(120)
  .regex(/^[a-z0-9-]+$/, 'Invalid slug format');

export const uuidSchema = z.string().uuid('Invalid UUID');

export type CatalogQueryInput = z.infer<typeof catalogQuerySchema>;
