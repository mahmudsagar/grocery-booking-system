import { z } from 'zod';

export const createItemSchema = z.object({
  name: z.string().min(1).max(100),
  description: z.string().optional(),
  price: z.number().positive(),
  imageUrl: z.string().url().optional(),
  quantity: z.number().int().min(0),
  lowStockThreshold: z.number().int().min(0).optional().default(10),
});

export const updateItemSchema = createItemSchema
  .partial()
  .extend({
    isAvailable: z.boolean().optional(),
  });
