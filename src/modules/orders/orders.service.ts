import { OrderStatus, Prisma } from '@prisma/client';
import { prisma } from '../../lib/prisma';
import { buildMeta, getPaginationParams } from '../../lib/paginate';
import { AppError } from '../../middleware/errorHandler';
import { adminOrdersQuerySchema } from './orders.schema';

function assertLegalTransition(from: OrderStatus, to: OrderStatus) {
  if (from === to) {
    throw new AppError(400, 'Invalid status transition');
  }
  if (from === 'CANCELLED') {
    throw new AppError(400, 'Invalid status transition');
  }
  if (from === 'PENDING' && (to === 'CONFIRMED' || to === 'CANCELLED')) {
    return;
  }
  if (from === 'CONFIRMED' && (to === 'CANCELLED' || to === 'PENDING')) {
    return;
  }
  throw new AppError(400, 'Invalid status transition');
}

export async function createOrder(
  userId: string,
  input: { items: { itemId: string; quantity: number }[] },
) {
  const itemIds = input.items.map((l) => l.itemId);
  const groceryItems = await prisma.groceryItem.findMany({
    where: { id: { in: itemIds } },
    include: { inventory: true },
  });

  if (groceryItems.length !== itemIds.length) {
    throw new AppError(404, 'One or more items not found');
  }

  for (const it of groceryItems) {
    if (!it.isAvailable || !it.inventory) {
      throw new AppError(404, 'One or more items not found');
    }
  }

  const byId = new Map(groceryItems.map((i) => [i.id, i]));

  const order = await prisma.$transaction(async (tx) => {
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
        throw new AppError(409, 'Insufficient stock', {
          itemId: line.itemId,
        });
      }
    }

    let totalAmount = new Prisma.Decimal(0);
    for (const line of input.items) {
      const it = byId.get(line.itemId)!;
      totalAmount = totalAmount.add(it.price.mul(line.quantity));
    }

    return tx.order.create({
      data: {
        userId,
        status: 'CONFIRMED',
        totalAmount,
        orderItems: {
          create: input.items.map((line) => {
            const it = byId.get(line.itemId)!;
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

export async function listMyOrders(
  userId: string,
  query: Record<string, unknown>,
) {
  const { page, limit, skip } = getPaginationParams(query);

  const [total, rows] = await prisma.$transaction([
    prisma.order.count({ where: { userId } }),
    prisma.order.findMany({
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

  return { data, meta: buildMeta(total, page, limit) };
}

export async function getMyOrder(userId: string, orderId: string) {
  const order = await prisma.order.findFirst({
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
    throw new AppError(404, 'Not found');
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

function parseAdminOrdersQuery(query: Record<string, unknown>) {
  const parsed = adminOrdersQuerySchema.safeParse(query);
  if (!parsed.success) {
    throw new AppError(400, 'Validation error', {
      details: parsed.error.flatten(),
    });
  }
  return parsed.data;
}

export async function listAdminOrders(query: Record<string, unknown>) {
  const filters = parseAdminOrdersQuery(query);
  const { page, limit, skip } = getPaginationParams({
    page: filters.page ?? 1,
    limit: filters.limit ?? 20,
  });

  const where: Prisma.OrderWhereInput = {};
  if (filters.status !== undefined) {
    where.status = filters.status;
  }
  if (filters.userId !== undefined) {
    where.userId = filters.userId;
  }

  const [total, rows] = await prisma.$transaction([
    prisma.order.count({ where }),
    prisma.order.findMany({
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

  return { data, meta: buildMeta(total, page, limit) };
}

export async function getAdminOrder(orderId: string) {
  const order = await prisma.order.findUnique({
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
    throw new AppError(404, 'Not found');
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

export async function updateOrderStatus(
  orderId: string,
  nextStatus: OrderStatus,
) {
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: { orderItems: true },
  });
  if (!order) {
    throw new AppError(404, 'Not found');
  }

  assertLegalTransition(order.status, nextStatus);

  await prisma.$transaction(async (tx) => {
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
          throw new AppError(409, 'Insufficient stock', {
            itemId: line.itemId,
          });
        }
      }
    }

    if (
      order.status === 'CONFIRMED' &&
      (nextStatus === 'CANCELLED' || nextStatus === 'PENDING')
    ) {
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
