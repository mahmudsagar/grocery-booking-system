"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.listInventory = listInventory;
exports.listLowStock = listLowStock;
exports.getInventoryByItemId = getInventoryByItemId;
exports.updateInventoryByItemId = updateInventoryByItemId;
const prisma_1 = require("../../lib/prisma");
const errorHandler_1 = require("../../middleware/errorHandler");
function stripInventory(inv) {
    const { warehouseId: _w, ...rest } = inv;
    return rest;
}
async function listInventory() {
    const rows = await prisma_1.prisma.inventory.findMany({
        include: {
            item: {
                select: {
                    name: true,
                    price: true,
                },
            },
        },
        orderBy: { quantity: 'asc' },
    });
    const data = rows.map((row) => ({
        ...stripInventory(row),
        item: row.item,
    }));
    return { data };
}
async function listLowStock() {
    const rows = await prisma_1.prisma.inventory.findMany({
        include: {
            item: {
                select: {
                    name: true,
                },
            },
        },
    });
    const filtered = rows.filter((row) => row.quantity <= row.lowStockThreshold);
    const data = filtered.map((row) => ({
        ...stripInventory(row),
        item: row.item,
    }));
    return { data };
}
async function getInventoryByItemId(itemId) {
    const row = await prisma_1.prisma.inventory.findUnique({
        where: { itemId },
        include: {
            item: {
                select: {
                    name: true,
                    price: true,
                },
            },
        },
    });
    if (!row) {
        throw new errorHandler_1.AppError(404, 'Not found');
    }
    return {
        ...stripInventory(row),
        item: row.item,
    };
}
async function updateInventoryByItemId(itemId, input) {
    const existing = await prisma_1.prisma.inventory.findUnique({
        where: { itemId },
        include: {
            item: {
                select: {
                    name: true,
                },
            },
        },
    });
    if (!existing) {
        throw new errorHandler_1.AppError(404, 'Not found');
    }
    const data = {};
    if (input.quantity !== undefined)
        data.quantity = input.quantity;
    if (input.lowStockThreshold !== undefined) {
        data.lowStockThreshold = input.lowStockThreshold;
    }
    const updated = await prisma_1.prisma.inventory.update({
        where: { itemId },
        data,
        include: {
            item: {
                select: {
                    name: true,
                },
            },
        },
    });
    return {
        ...stripInventory(updated),
        item: updated.item,
    };
}
