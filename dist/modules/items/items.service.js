"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.createItem = createItem;
exports.listAdminItems = listAdminItems;
exports.getAdminItem = getAdminItem;
exports.updateItem = updateItem;
exports.softDeleteItem = softDeleteItem;
exports.listCatalogItems = listCatalogItems;
exports.getCatalogItem = getCatalogItem;
const prisma_1 = require("../../lib/prisma");
const paginate_1 = require("../../lib/paginate");
const errorHandler_1 = require("../../middleware/errorHandler");
function stripItem(item) {
    const { categoryId: _c, ...rest } = item;
    return rest;
}
function stripInventory(inv) {
    const { warehouseId: _w, ...rest } = inv;
    return rest;
}
async function createItem(input) {
    const result = await prisma_1.prisma.$transaction(async (tx) => {
        const item = await tx.groceryItem.create({
            data: {
                name: input.name,
                description: input.description,
                price: input.price,
                imageUrl: input.imageUrl,
            },
        });
        const inventory = await tx.inventory.create({
            data: {
                itemId: item.id,
                quantity: input.quantity,
                lowStockThreshold: input.lowStockThreshold,
            },
        });
        return { ...item, inventory };
    });
    return {
        ...stripItem(result),
        inventory: stripInventory(result.inventory),
    };
}
async function listAdminItems(query) {
    const { page, limit, skip } = (0, paginate_1.getPaginationParams)(query);
    const [total, rows] = await prisma_1.prisma.$transaction([
        prisma_1.prisma.groceryItem.count(),
        prisma_1.prisma.groceryItem.findMany({
            skip,
            take: limit,
            include: { inventory: true },
            orderBy: { createdAt: 'desc' },
        }),
    ]);
    const data = rows.map((row) => ({
        ...stripItem(row),
        inventory: row.inventory ? stripInventory(row.inventory) : null,
    }));
    return { data, meta: (0, paginate_1.buildMeta)(total, page, limit) };
}
async function getAdminItem(id) {
    const row = await prisma_1.prisma.groceryItem.findUnique({
        where: { id },
        include: { inventory: true },
    });
    if (!row) {
        throw new errorHandler_1.AppError(404, 'Not found');
    }
    return {
        ...stripItem(row),
        inventory: row.inventory ? stripInventory(row.inventory) : null,
    };
}
async function updateItem(id, input) {
    const data = {};
    if (input.name !== undefined)
        data.name = input.name;
    if (input.description !== undefined)
        data.description = input.description;
    if (input.price !== undefined)
        data.price = input.price;
    if (input.imageUrl !== undefined)
        data.imageUrl = input.imageUrl;
    if (input.isAvailable !== undefined)
        data.isAvailable = input.isAvailable;
    const row = await prisma_1.prisma.groceryItem.update({
        where: { id },
        data,
    });
    return stripItem(row);
}
async function softDeleteItem(id) {
    await prisma_1.prisma.groceryItem.update({
        where: { id },
        data: { isAvailable: false },
    });
}
async function listCatalogItems(query) {
    const { page, limit, skip } = (0, paginate_1.getPaginationParams)(query);
    const countRows = await prisma_1.prisma.$queryRaw `
    SELECT COUNT(*)::bigint AS c
    FROM "GroceryItem" gi
    INNER JOIN "Inventory" inv ON inv."itemId" = gi.id
    WHERE gi."isAvailable" = true
      AND (inv.quantity - inv."reservedQty") > 0
  `;
    const total = Number(countRows[0].c);
    const pageRows = await prisma_1.prisma.$queryRaw `
    SELECT gi.id
    FROM "GroceryItem" gi
    INNER JOIN "Inventory" inv ON inv."itemId" = gi.id
    WHERE gi."isAvailable" = true
      AND (inv.quantity - inv."reservedQty") > 0
    ORDER BY gi."createdAt" DESC
    OFFSET ${skip} LIMIT ${limit}
  `;
    const ids = pageRows.map((r) => r.id);
    if (ids.length === 0) {
        return { data: [], meta: (0, paginate_1.buildMeta)(total, page, limit) };
    }
    const items = await prisma_1.prisma.groceryItem.findMany({
        where: { id: { in: ids } },
        include: { inventory: true },
    });
    const orderMap = new Map(ids.map((id, i) => [id, i]));
    items.sort((a, b) => orderMap.get(a.id) - orderMap.get(b.id));
    const data = items.map((item) => {
        const inv = item.inventory;
        const availableStock = inv.quantity - inv.reservedQty;
        return {
            id: item.id,
            name: item.name,
            description: item.description,
            price: Number(item.price),
            imageUrl: item.imageUrl,
            availableStock,
        };
    });
    return { data, meta: (0, paginate_1.buildMeta)(total, page, limit) };
}
async function getCatalogItem(id) {
    const item = await prisma_1.prisma.groceryItem.findUnique({
        where: { id },
        include: { inventory: true },
    });
    if (!item || !item.isAvailable || !item.inventory) {
        throw new errorHandler_1.AppError(404, 'Not found');
    }
    const availableStock = item.inventory.quantity - item.inventory.reservedQty;
    if (availableStock <= 0) {
        throw new errorHandler_1.AppError(404, 'Not found');
    }
    return {
        id: item.id,
        name: item.name,
        description: item.description,
        price: Number(item.price),
        imageUrl: item.imageUrl,
        availableStock,
    };
}
