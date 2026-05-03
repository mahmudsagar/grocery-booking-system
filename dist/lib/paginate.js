"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getPaginationParams = getPaginationParams;
exports.buildMeta = buildMeta;
function getPaginationParams(query) {
    const page = Math.max(1, parseInt(String(query.page ?? 1)));
    const limit = Math.min(100, Math.max(1, parseInt(String(query.limit ?? 20))));
    const skip = (page - 1) * limit;
    return { page, limit, skip };
}
function buildMeta(total, page, limit) {
    return { total, page, limit, totalPages: Math.ceil(total / limit) };
}
