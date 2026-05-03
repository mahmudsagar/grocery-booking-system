import type { RequestHandler } from 'express';
import * as ordersService from './orders.service';

export const createOrder: RequestHandler = async (req, res, next) => {
  try {
    const result = await ordersService.createOrder(req.user!.id, req.body);
    res.status(201).json(result);
  } catch (err) {
    next(err);
  }
};

export const listOrders: RequestHandler = async (req, res, next) => {
  try {
    const result = await ordersService.listMyOrders(
      req.user!.id,
      req.query as Record<string, unknown>,
    );
    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
};

export const getOrder: RequestHandler = async (req, res, next) => {
  try {
    const id = Array.isArray(req.params.id) ? req.params.id[0]! : req.params.id!;
    const result = await ordersService.getMyOrder(req.user!.id, id);
    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
};

export const listAdminOrders: RequestHandler = async (req, res, next) => {
  try {
    const result = await ordersService.listAdminOrders(
      req.query as Record<string, unknown>,
    );
    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
};

export const getAdminOrder: RequestHandler = async (req, res, next) => {
  try {
    const id = Array.isArray(req.params.id) ? req.params.id[0]! : req.params.id!;
    const result = await ordersService.getAdminOrder(id);
    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
};

export const adminUpdateOrderStatus: RequestHandler = async (req, res, next) => {
  try {
    const id = Array.isArray(req.params.id) ? req.params.id[0]! : req.params.id!;
    const result = await ordersService.updateOrderStatus(id, req.body.status);
    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
};
