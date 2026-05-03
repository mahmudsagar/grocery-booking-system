"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.createOrder = createOrder;
exports.listMyOrders = listMyOrders;
exports.getMyOrder = getMyOrder;
exports.listAdminOrders = listAdminOrders;
exports.getAdminOrder = getAdminOrder;
exports.updateOrderStatus = updateOrderStatus;
const client_1 = require("@prisma/client");
const prisma_1 = require("../../lib/prisma");
const paginate_1 = require("../../lib/paginate");
const errorHandler_1 = require("../../middleware/errorHandler");
const orders_schema_1 = require("./orders.schema");
function assertLegalTransition(from, to) {
    if (from === to) {
        throw new errorHandler_1.AppError(400, 'Invalid status transition');
    }
    if (from === 'CANCELLED') {
        throw new errorHandler_1.AppError(400, 'Invalid status transition');
    }
    if (from === 'PENDING' && (to === 'CONFIRMED' || to === 'CANCELLED')) {
        return;
    }
    if (from === 'CONFIRMED' && (to === 'CANCELLED' || to === 'PENDING')) {
        return;
    }
    throw new errorHandler_1.AppError(400, 'Invalid status transition');
}
async function createOrder(userId, input) {
    const itemIds = input.items.map((l) => l.itemId);
    const groceryItems = await prisma_1.prisma.groceryItem.findMany({
        where: { id: { in: itemIds } },
        include: { inventory: true },
    });
    if (groceryItems.length !== itemIds.length) {
        throw new errorHandler_1.AppError(404, 'One or more items not found');
    }
    for (const it of groceryItems) {
        if (!it.isAvailable || !it.inventory) {
            throw new errorHandler_1.AppError(404, 'One or more items not found');
        }
    }
    const byId = new Map(groceryItems.map((i) => [i.id, i]));
    const order = await prisma_1.prisma.$transaction(async (tx) => {
        for (const line of input.items) {
            const updated = await tx.inventory.updateMany({
                where: {
                    itemId: line.itemId,
                    quantity: { gte: line.quantity },
                },
                data: {
                    quantity: { decrement: line.quantity },
                },
            });
            if (updated.count === 0) {
                throw new errorHandler_1.AppError(409, 'Insufficient stock', {
                    itemId: line.itemId,
                });
            }
        }
        let totalAmount = new client_1.Prisma.Decimal(0);
        for (const line of input.items) {
            const it = byId.get(line.itemId);
            totalAmount = totalAmount.add(it.price.mul(line.quantity));
        }
        return tx.order.create({
            data: {
                userId,
                status: 'CONFIRMED',
                totalAmount,
                orderItems: {
                    create: input.items.map((line) => {
                        const it = byId.get(line.itemId);
                        return {
                            itemId: line.itemId,
                            quantity: line.quantity,
                            unitPrice: it.price,
                        };
                    }),
                },
            },
            include: {
                orderItems: {
                    include: {
                        item: {
                            select: {
                                name: true,
                            },
                        },
                    },
                },
            },
        });
    });
    return {
        order: {
            id: order.id,
            status: order.status,
            totalAmount: Number(order.totalAmount),
            createdAt: order.createdAt,
            items: order.orderItems.map((oi) => ({
                name: oi.item.name,
                quantity: oi.quantity,
                unitPrice: Number(oi.unitPrice),
            })),
        },
    };
}
async function listMyOrders(userId, query) {
    const { page, limit, skip } = (0, paginate_1.getPaginationParams)(query);
    const [total, rows] = await prisma_1.prisma.$transaction([
        prisma_1.prisma.order.count({ where: { userId } }),
        prisma_1.prisma.order.findMany({
            where: { userId },
            skip,
            take: limit,
            orderBy: { createdAt: 'desc' },
            include: {
                orderItems: {
                    include: {
                        item: {
                            select: {
                                name: true,
                            },
                        },
                    },
                },
            },
        }),
    ]);
    const data = rows.map((o) => ({
        id: o.id,
        status: o.status,
        totalAmount: Number(o.totalAmount),
        createdAt: o.createdAt,
        items: o.orderItems.map((oi) => ({
            name: oi.item.name,
            quantity: oi.quantity,
            unitPrice: Number(oi.unitPrice),
        })),
    }));
    return { data, meta: (0, paginate_1.buildMeta)(total, page, limit) };
}
async function getMyOrder(userId, orderId) {
    const order = await prisma_1.prisma.order.findFirst({
        where: {
            id: orderId,
            userId,
        },
        include: {
            orderItems: {
                include: {
                    item: {
                        select: {
                            name: true,
                        },
                    },
                },
            },
        },
    });
    if (!order) {
        throw new errorHandler_1.AppError(404, 'Not found');
    }
    return {
        id: order.id,
        status: order.status,
        totalAmount: Number(order.totalAmount),
        createdAt: order.createdAt,
        updatedAt: order.updatedAt,
        items: order.orderItems.map((oi) => ({
            name: oi.item.name,
            quantity: oi.quantity,
            unitPrice: Number(oi.unitPrice),
        })),
    };
}
function parseAdminOrdersQuery(query) {
    const parsed = orders_schema_1.adminOrdersQuerySchema.safeParse(query);
    if (!parsed.success) {
        throw new errorHandler_1.AppError(400, 'Validation error', {
            details: parsed.error.flatten(),
        });
    }
    return parsed.data;
}
async function listAdminOrders(query) {
    const filters = parseAdminOrdersQuery(query);
    const { page, limit, skip } = (0, paginate_1.getPaginationParams)({
        page: filters.page ?? 1,
        limit: filters.limit ?? 20,
    });
    const where = {};
    if (filters.status !== undefined) {
        where.status = filters.status;
    }
    if (filters.userId !== undefined) {
        where.userId = filters.userId;
    }
    const [total, rows] = await prisma_1.prisma.$transaction([
        prisma_1.prisma.order.count({ where }),
        prisma_1.prisma.order.findMany({
            where,
            skip,
            take: limit,
            orderBy: { createdAt: 'desc' },
            include: {
                user: {
                    select: {
                        id: true,
                        name: true,
                        email: true,
                    },
                },
                orderItems: {
                    include: {
                        item: {
                            select: {
                                name: true,
                            },
                        },
                    },
                },
            },
        }),
    ]);
    const data = rows.map((o) => ({
        id: o.id,
        status: o.status,
        totalAmount: Number(o.totalAmount),
        createdAt: o.createdAt,
        updatedAt: o.updatedAt,
        user: o.user,
        items: o.orderItems.map((oi) => ({
            name: oi.item.name,
            quantity: oi.quantity,
            unitPrice: Number(oi.unitPrice),
        })),
    }));
    return { data, meta: (0, paginate_1.buildMeta)(total, page, limit) };
}
async function getAdminOrder(orderId) {
    const order = await prisma_1.prisma.order.findUnique({
        where: { id: orderId },
        include: {
            user: {
                select: {
                    id: true,
                    name: true,
                    email: true,
                },
            },
            orderItems: {
                include: {
                    item: {
                        select: {
                            id: true,
                            name: true,
                        },
                    },
                },
            },
        },
    });
    if (!order) {
        throw new errorHandler_1.AppError(404, 'Not found');
    }
    return {
        id: order.id,
        status: order.status,
        totalAmount: Number(order.totalAmount),
        createdAt: order.createdAt,
        updatedAt: order.updatedAt,
        user: order.user,
        items: order.orderItems.map((oi) => ({
            itemId: oi.itemId,
            name: oi.item.name,
            quantity: oi.quantity,
            unitPrice: Number(oi.unitPrice),
        })),
    };
}
async function updateOrderStatus(orderId, nextStatus) {
    const order = await prisma_1.prisma.order.findUnique({
        where: { id: orderId },
        include: { orderItems: true },
    });
    if (!order) {
        throw new errorHandler_1.AppError(404, 'Not found');
    }
    assertLegalTransition(order.status, nextStatus);
    await prisma_1.prisma.$transaction(async (tx) => {
        if (order.status === 'PENDING' && nextStatus === 'CONFIRMED') {
            for (const line of order.orderItems) {
                const updated = await tx.inventory.updateMany({
                    where: {
                        itemId: line.itemId,
                        quantity: { gte: line.quantity },
                    },
                    data: {
                        quantity: { decrement: line.quantity },
                    },
                });
                if (updated.count === 0) {
                    throw new errorHandler_1.AppError(409, 'Insufficient stock', {
                        itemId: line.itemId,
                    });
                }
            }
        }
        if (order.status === 'CONFIRMED' &&
            (nextStatus === 'CANCELLED' || nextStatus === 'PENDING')) {
            for (const line of order.orderItems) {
                await tx.inventory.update({
                    where: { itemId: line.itemId },
                    data: {
                        quantity: { increment: line.quantity },
                    },
                });
            }
        }
        await tx.order.update({
            where: { id: orderId },
            data: { status: nextStatus },
        });
    });
    return getAdminOrder(orderId);
}
