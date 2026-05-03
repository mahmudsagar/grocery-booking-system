import { z } from 'zod';

export const updateInventorySchema = z
  .object({
    quantity: z.number().int().min(0).optional(),
    lowStockThreshold: z.number().int().min(0).optional(),
  })
  .refine(
    (data) =>
      data.quantity !== undefined || data.lowStockThreshold !== undefined,
    { message: 'At least one field must be present' },
  );
