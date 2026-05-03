import type { RequestHandler } from 'express';
import * as inventoryService from './inventory.service';

export const listInventory: RequestHandler = async (_req, res, next) => {
  try {
    const result = await inventoryService.listInventory();
    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
};

export const listLowStock: RequestHandler = async (_req, res, next) => {
  try {
    const result = await inventoryService.listLowStock();
    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
};

export const getInventoryByItemId: RequestHandler = async (req, res, next) => {
  try {
    const itemId = Array.isArray(req.params.itemId)
      ? req.params.itemId[0]!
      : req.params.itemId!;
    const result = await inventoryService.getInventoryByItemId(itemId);
    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
};

export const updateInventory: RequestHandler = async (req, res, next) => {
  try {
    const itemId = Array.isArray(req.params.itemId)
      ? req.params.itemId[0]!
      : req.params.itemId!;
    const result = await inventoryService.updateInventoryByItemId(
      itemId,
      req.body,
    );
    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
};
