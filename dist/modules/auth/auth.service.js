"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.register = register;
exports.login = login;
const bcrypt_1 = __importDefault(require("bcrypt"));
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const env_1 = require("../../config/env");
const prisma_1 = require("../../lib/prisma");
const errorHandler_1 = require("../../middleware/errorHandler");
async function register(input) {
    const passwordHash = await bcrypt_1.default.hash(input.password, 12);
    const user = await prisma_1.prisma.user.create({
        data: {
            name: input.name,
            email: input.email,
            password: passwordHash,
        },
        select: {
            id: true,
            name: true,
            email: true,
            role: true,
        },
    });
    const token = jsonwebtoken_1.default.sign({ sub: user.id, email: user.email, role: user.role }, env_1.env.JWT_SECRET, { expiresIn: env_1.env.JWT_EXPIRES_IN });
    return { user, token };
}
async function login(input) {
    const user = await prisma_1.prisma.user.findUnique({
        where: { email: input.email },
        select: {
            id: true,
            name: true,
            email: true,
            role: true,
            password: true,
        },
    });
    if (!user) {
        throw new errorHandler_1.AppError(401, 'Invalid credentials');
    }
    const ok = await bcrypt_1.default.compare(input.password, user.password);
    if (!ok) {
        throw new errorHandler_1.AppError(401, 'Invalid credentials');
    }
    const { password: _p, ...safe } = user;
    const token = jsonwebtoken_1.default.sign({ sub: safe.id, email: safe.email, role: safe.role }, env_1.env.JWT_SECRET, { expiresIn: env_1.env.JWT_EXPIRES_IN });
    return { user: safe, token };
}
