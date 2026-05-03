"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.errorHandler = exports.AppError = void 0;
const client_1 = require("@prisma/client");
const env_1 = require("../config/env");
class AppError extends Error {
    constructor(statusCode, message, payload) {
        super(message);
        this.statusCode = statusCode;
        this.payload = payload;
        Object.setPrototypeOf(this, AppError.prototype);
    }
}
exports.AppError = AppError;
const errorHandler = (err, _req, res, _next) => {
    if (env_1.env.NODE_ENV !== 'production') {
        console.error(err);
    }
    if (err instanceof AppError) {
        if (err.payload) {
            res.status(err.statusCode).json({ error: err.message, ...err.payload });
            return;
        }
        res.status(err.statusCode).json({ error: err.message });
        return;
    }
    if (err instanceof client_1.Prisma.PrismaClientKnownRequestError) {
        if (err.code === 'P2002') {
            res.status(409).json({ error: 'Already exists' });
            return;
        }
        if (err.code === 'P2025') {
            res.status(404).json({ error: 'Not found' });
            return;
        }
    }
    res.status(500).json({ error: 'Internal server error' });
};
exports.errorHandler = errorHandler;
