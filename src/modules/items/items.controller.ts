import type { RequestHandler } from 'express';
import * as itemsService from './items.service';

export const createItem: RequestHandler = async (req, res, next) => {
  try {
    const result = await itemsService.createItem(req.body);
    res.status(201).json(result);
  } catch (err) {
    next(err);
  }
};

export const listAdminItems: RequestHandler = async (req, res, next) => {
  try {
    const result = await itemsService.listAdminItems(req.query as Record<string, unknown>);
    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
};

export const getAdminItem: RequestHandler = async (req, res, next) => {
  try {
    const id = Array.isArray(req.params.id) ? req.params.id[0]! : req.params.id!;
    const result = await itemsService.getAdminItem(id);
    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
};

export const updateItem: RequestHandler = async (req, res, next) => {
  try {
    const id = Array.isArray(req.params.id) ? req.params.id[0]! : req.params.id!;
    const result = await itemsService.updateItem(id, req.body);
    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
};

export const deleteItem: RequestHandler = async (req, res, next) => {
  try {
    const id = Array.isArray(req.params.id) ? req.params.id[0]! : req.params.id!;
    await itemsService.softDeleteItem(id);
    res.status(200).json({ message: 'Item removed from catalogue' });
  } catch (err) {
    next(err);
  }
};

export const listCatalogItems: RequestHandler = async (req, res, next) => {
  try {
    const result = await itemsService.listCatalogItems(
      req.query as Record<string, unknown>,
    );
    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
};

export const getCatalogItem: RequestHandler = async (req, res, next) => {
  try {
    const id = Array.isArray(req.params.id) ? req.params.id[0]! : req.params.id!;
    const result = await itemsService.getCatalogItem(id);
    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
};
