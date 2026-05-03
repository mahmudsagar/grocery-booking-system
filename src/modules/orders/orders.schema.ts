import { OrderStatus } from '@prisma/client';
import { z } from 'zod';

export const createOrderSchema = z
  .object({
    items: z
      .array(
        z.object({
          itemId: z.string().uuid(),
          quantity: z.number().int().min(1),
        }),
      )
      .min(1),
  })
  .refine(
    (body) =>
      new Set(body.items.map((i) => i.itemId)).size === body.items.length,
    { message: 'Duplicate item IDs are not allowed' },
  );

export const adminOrdersQuerySchema = z.object({
  page: z.coerce.number().int().min(1).optional(),
  limit: z.coerce.number().int().min(1).max(100).optional(),
  status: z.nativeEnum(OrderStatus).optional(),
  userId: z.string().uuid().optional(),
});

export const patchOrderStatusSchema = z.object({
  status: z.nativeEnum(OrderStatus),
});
