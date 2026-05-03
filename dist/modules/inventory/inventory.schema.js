"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.updateInventorySchema = void 0;
const zod_1 = require("zod");
exports.updateInventorySchema = zod_1.z
    .object({
    quantity: zod_1.z.number().int().min(0).optional(),
    lowStockThreshold: zod_1.z.number().int().min(0).optional(),
})
    .refine((data) => data.quantity !== undefined || data.lowStockThreshold !== undefined, { message: 'At least one field must be present' });
