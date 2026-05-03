"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.adminUpdateOrderStatus = exports.getAdminOrder = exports.listAdminOrders = exports.getOrder = exports.listOrders = exports.createOrder = void 0;
const ordersService = __importStar(require("./orders.service"));
const createOrder = async (req, res, next) => {
    try {
        const result = await ordersService.createOrder(req.user.id, req.body);
        res.status(201).json(result);
    }
    catch (err) {
        next(err);
    }
};
exports.createOrder = createOrder;
const listOrders = async (req, res, next) => {
    try {
        const result = await ordersService.listMyOrders(req.user.id, req.query);
        res.status(200).json(result);
    }
    catch (err) {
        next(err);
    }
};
exports.listOrders = listOrders;
const getOrder = async (req, res, next) => {
    try {
        const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
        const result = await ordersService.getMyOrder(req.user.id, id);
        res.status(200).json(result);
    }
    catch (err) {
        next(err);
    }
};
exports.getOrder = getOrder;
const listAdminOrders = async (req, res, next) => {
    try {
        const result = await ordersService.listAdminOrders(req.query);
        res.status(200).json(result);
    }
    catch (err) {
        next(err);
    }
};
exports.listAdminOrders = listAdminOrders;
const getAdminOrder = async (req, res, next) => {
    try {
        const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
        const result = await ordersService.getAdminOrder(id);
        res.status(200).json(result);
    }
    catch (err) {
        next(err);
    }
};
exports.getAdminOrder = getAdminOrder;
const adminUpdateOrderStatus = async (req, res, next) => {
    try {
        const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
        const result = await ordersService.updateOrderStatus(id, req.body.status);
        res.status(200).json(result);
    }
    catch (err) {
        next(err);
    }
};
exports.adminUpdateOrderStatus = adminUpdateOrderStatus;
