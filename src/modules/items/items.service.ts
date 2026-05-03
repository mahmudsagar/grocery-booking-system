import { Prisma } from '@prisma/client';
import { prisma } from '../../lib/prisma';
import { buildMeta, getPaginationParams } from '../../lib/paginate';
import { AppError } from '../../middleware/errorHandler';

function stripItem<T extends { categoryId?: string | null }>(item: T) {
  const { categoryId: _c, ...rest } = item;
  return rest;
}

function stripInventory<T extends { warehouseId?: string | null }>(inv: T) {
  const { warehouseId: _w, ...rest } = inv;
  return rest;
}

export async function createItem(input: {
  name: string;
  description?: string;
  price: number;
  imageUrl?: string;
  quantity: number;
  lowStockThreshold: number;
}) {
  const result = await prisma.$transaction(async (tx) => {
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

export async function listAdminItems(query: Record<string, unknown>) {
  const { page, limit, skip } = getPaginationParams(query);
  const [total, rows] = await prisma.$transaction([
    prisma.groceryItem.count(),
    prisma.groceryItem.findMany({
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
  return { data, meta: buildMeta(total, page, limit) };
}

export async function getAdminItem(id: string) {
  const row = await prisma.groceryItem.findUnique({
    where: { id },
    include: { inventory: true },
  });
  if (!row) {
    throw new AppError(404, 'Not found');
  }
  return {
    ...stripItem(row),
    inventory: row.inventory ? stripInventory(row.inventory) : null,
  };
}

export async function updateItem(
  id: string,
  input: Partial<{
    name: string;
    description: string;
    price: number;
    imageUrl: string;
    quantity: number;
    lowStockThreshold: number;
    isAvailable: boolean;
  }>,
) {
  const data: Prisma.GroceryItemUpdateInput = {};
  if (input.name !== undefined) data.name = input.name;
  if (input.description !== undefined) data.description = input.description;
  if (input.price !== undefined) data.price = input.price;
  if (input.imageUrl !== undefined) data.imageUrl = input.imageUrl;
  if (input.isAvailable !== undefined) data.isAvailable = input.isAvailable;

  const row = await prisma.groceryItem.update({
    where: { id },
    data,
  });
  return stripItem(row);
}

export async function softDeleteItem(id: string) {
  await prisma.groceryItem.update({
    where: { id },
    data: { isAvailable: false },
  });
}

export async function listCatalogItems(
  query: Record<string, unknown>,
) {
  const { page, limit, skip } = getPaginationParams(query);

  const countRows = await prisma.$queryRaw<[{ c: bigint }]>`
    SELECT COUNT(*)::bigint AS c
    FROM "GroceryItem" gi
    INNER JOIN "Inventory" inv ON inv."itemId" = gi.id
    WHERE gi."isAvailable" = true
      AND (inv.quantity - inv."reservedQty") > 0
  `;
  const total = Number(countRows[0].c);

  const pageRows = await prisma.$queryRaw<{ id: string }[]>`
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
    return { data: [], meta: buildMeta(total, page, limit) };
  }

  const items = await prisma.groceryItem.findMany({
    where: { id: { in: ids } },
    include: { inventory: true },
  });
  const orderMap = new Map(ids.map((id, i) => [id, i]));
  items.sort((a, b) => orderMap.get(a.id)! - orderMap.get(b.id)!);

  const data = items.map((item) => {
    const inv = item.inventory!;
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

  return { data, meta: buildMeta(total, page, limit) };
}

export async function getCatalogItem(id: string) {
  const item = await prisma.groceryItem.findUnique({
    where: { id },
    include: { inventory: true },
  });
  if (!item || !item.isAvailable || !item.inventory) {
    throw new AppError(404, 'Not found');
  }
  const availableStock =
    item.inventory.quantity - item.inventory.reservedQty;
  if (availableStock <= 0) {
    throw new AppError(404, 'Not found');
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
