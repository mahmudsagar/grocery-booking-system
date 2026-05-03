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
exports.getCatalogItem = exports.listCatalogItems = exports.deleteItem = exports.updateItem = exports.getAdminItem = exports.listAdminItems = exports.createItem = void 0;
const itemsService = __importStar(require("./items.service"));
const createItem = async (req, res, next) => {
    try {
        const result = await itemsService.createItem(req.body);
        res.status(201).json(result);
    }
    catch (err) {
        next(err);
    }
};
exports.createItem = createItem;
const listAdminItems = async (req, res, next) => {
    try {
        const result = await itemsService.listAdminItems(req.query);
        res.status(200).json(result);
    }
    catch (err) {
        next(err);
    }
};
exports.listAdminItems = listAdminItems;
const getAdminItem = async (req, res, next) => {
    try {
        const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
        const result = await itemsService.getAdminItem(id);
        res.status(200).json(result);
    }
    catch (err) {
        next(err);
    }
};
exports.getAdminItem = getAdminItem;
const updateItem = async (req, res, next) => {
    try {
        const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
        const result = await itemsService.updateItem(id, req.body);
        res.status(200).json(result);
    }
    catch (err) {
        next(err);
    }
};
exports.updateItem = updateItem;
const deleteItem = async (req, res, next) => {
    try {
        const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
        await itemsService.softDeleteItem(id);
        res.status(200).json({ message: 'Item removed from catalogue' });
    }
    catch (err) {
        next(err);
    }
};
exports.deleteItem = deleteItem;
const listCatalogItems = async (req, res, next) => {
    try {
        const result = await itemsService.listCatalogItems(req.query);
        res.status(200).json(result);
    }
    catch (err) {
        next(err);
    }
};
exports.listCatalogItems = listCatalogItems;
const getCatalogItem = async (req, res, next) => {
    try {
        const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
        const result = await itemsService.getCatalogItem(id);
        res.status(200).json(result);
    }
    catch (err) {
        next(err);
    }
};
exports.getCatalogItem = getCatalogItem;
