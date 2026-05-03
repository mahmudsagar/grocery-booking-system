import { prisma } from '../../lib/prisma';
import { AppError } from '../../middleware/errorHandler';

function stripInventory<T extends { warehouseId?: string | null }>(inv: T) {
  const { warehouseId: _w, ...rest } = inv;
  return rest;
}

export async function listInventory() {
  const rows = await prisma.inventory.findMany({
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

export async function listLowStock() {
  const rows = await prisma.inventory.findMany({
    include: {
      item: {
        select: {
          name: true,
        },
      },
    },
  });
  const filtered = rows.filter(
    (row) => row.quantity <= row.lowStockThreshold,
  );
  const data = filtered.map((row) => ({
    ...stripInventory(row),
    item: row.item,
  }));
  return { data };
}

export async function getInventoryByItemId(itemId: string) {
  const row = await prisma.inventory.findUnique({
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
    throw new AppError(404, 'Not found');
  }
  return {
    ...stripInventory(row),
    item: row.item,
  };
}

export async function updateInventoryByItemId(
  itemId: string,
  input: { quantity?: number; lowStockThreshold?: number },
) {
  const existing = await prisma.inventory.findUnique({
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
    throw new AppError(404, 'Not found');
  }
  const data: { quantity?: number; lowStockThreshold?: number } = {};
  if (input.quantity !== undefined) data.quantity = input.quantity;
  if (input.lowStockThreshold !== undefined) {
    data.lowStockThreshold = input.lowStockThreshold;
  }
  const updated = await prisma.inventory.update({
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
