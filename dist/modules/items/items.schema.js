"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.updateItemSchema = exports.createItemSchema = void 0;
const zod_1 = require("zod");
exports.createItemSchema = zod_1.z.object({
    name: zod_1.z.string().min(1).max(100),
    description: zod_1.z.string().optional(),
    price: zod_1.z.number().positive(),
    imageUrl: zod_1.z.string().url().optional(),
    quantity: zod_1.z.number().int().min(0),
    lowStockThreshold: zod_1.z.number().int().min(0).optional().default(10),
});
exports.updateItemSchema = exports.createItemSchema
    .partial()
    .extend({
    isAvailable: zod_1.z.boolean().optional(),
});
