"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.patchOrderStatusSchema = exports.adminOrdersQuerySchema = exports.createOrderSchema = void 0;
const client_1 = require("@prisma/client");
const zod_1 = require("zod");
exports.createOrderSchema = zod_1.z
    .object({
    items: zod_1.z
        .array(zod_1.z.object({
        itemId: zod_1.z.string().uuid(),
        quantity: zod_1.z.number().int().min(1),
    }))
        .min(1),
})
    .refine((body) => new Set(body.items.map((i) => i.itemId)).size === body.items.length, { message: 'Duplicate item IDs are not allowed' });
exports.adminOrdersQuerySchema = zod_1.z.object({
    page: zod_1.z.coerce.number().int().min(1).optional(),
    limit: zod_1.z.coerce.number().int().min(1).max(100).optional(),
    status: zod_1.z.nativeEnum(client_1.OrderStatus).optional(),
    userId: zod_1.z.string().uuid().optional(),
});
exports.patchOrderStatusSchema = zod_1.z.object({
    status: zod_1.z.nativeEnum(client_1.OrderStatus),
});
