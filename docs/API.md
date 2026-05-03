# Grocery Booking System — API reference

Base URL: `http://localhost:{PORT}/api/v1` (default `PORT` from `.env` is `3000`).

All JSON bodies use `Content-Type: application/json`.

## Authentication

Protected routes expect:

```http
Authorization: Bearer <jwt>
```

JWT payload shape: `{ sub: userId, email, role }`.

Register and login responses include `{ user, token }`. Use `token` in the header above.

---

## Errors

| Status | Meaning |
|--------|---------|
| 400 | Validation error — body includes `details` (Zod `flatten()`) |
| 401 | Missing/invalid token, or invalid login |
| 403 | Authenticated but wrong role |
| 404 | Not found (or order not yours — same message) |
| 409 | Duplicate unique field (e.g. email), or insufficient stock (orders) |
| 500 | Internal server error (no stack trace in response) |

Stock conflict body:

```json
{ "error": "Insufficient stock", "itemId": "<uuid>" }
```

---

## Auth

### `POST /auth/register`

Public. Creates a user with role `USER`.

**Body**

| Field | Type | Rules |
|-------|------|--------|
| name | string | min length 2 |
| email | string | valid email |
| password | string | min length 8 |

**201** — `{ user: { id, name, email, role }, token }`  
**409** — email already exists (`{ error: "Already exists" }`)

---

### `POST /auth/login`

Public.

**Body**

| Field | Type |
|-------|------|
| email | string (email) |
| password | string |

**200** — `{ user: { id, name, email, role }, token }`  
**401** — `{ error: "Invalid credentials" }` (wrong email or password)

---

## Admin — Items

Requires `Authorization: Bearer` and role **ADMIN**.

### `POST /admin/items`

Create catalogue item and its inventory row in one transaction.

**Body**

| Field | Type | Rules |
|-------|------|--------|
| name | string | 1–100 chars |
| description | string | optional |
| price | number | \> 0 |
| imageUrl | string | optional, valid URL |
| quantity | integer | ≥ 0 (initial stock) |
| lowStockThreshold | integer | optional, default `10`, ≥ 0 |

**201** — item JSON including nested `inventory` (warehouse fields omitted from responses where applicable).

---

### `GET /admin/items`

List all items (including unavailable), with inventory.

**Query**

| Param | Default | Rules |
|-------|---------|--------|
| page | 1 | ≥ 1 |
| limit | 20 | 1–100 |

**200** — `{ data: [...], meta: { total, page, limit, totalPages } }`

---

### `GET /admin/items/:id`

**200** — single item with inventory.

---

### `PATCH /admin/items/:id`

Updates **only** `GroceryItem` fields present in the body. Does **not** change inventory (use inventory endpoints for stock).

**Body** — partial object; allowed keys include `name`, `description`, `price`, `imageUrl`, `isAvailable` (and schema-valid optional fields from create schema where partial).

**200** — updated item.

---

### `DELETE /admin/items/:id`

Soft delete: sets `isAvailable` to `false`. Row is not removed.

**200** — `{ message: "Item removed from catalogue" }`

---

## Admin — Inventory

Requires **ADMIN**.

### `GET /admin/inventory`

All inventory rows, ordered by `quantity` ascending. Includes linked item `name` and `price`.

**200** — `{ data: [...] }`

---

### `GET /admin/inventory/low-stock`

Rows where `quantity <= lowStockThreshold`. Includes item `name`.

**200** — `{ data: [...] }`

---

### `GET /admin/inventory/:itemId`

`:itemId` is the **grocery item id** (same as for `PATCH`). Returns one inventory row with nested item `name` and `price`.

**200** — inventory object (same shape as a single element from the list, plus `price` on `item`)  
**404** — no inventory row for that item id

---

### `PATCH /admin/inventory/:itemId`

`:itemId` is the **grocery item id**, not the inventory row id.

**Body** — at least one field:

| Field | Type | Rules |
|-------|------|--------|
| quantity | integer | optional, ≥ 0 |
| lowStockThreshold | integer | optional, ≥ 0 |

**200** — updated inventory plus item `name`.

---

## Admin — Orders

Requires **ADMIN** (`Authorization: Bearer`).

### `GET /admin/orders`

All orders. Paginated, ordered by `createdAt` descending.

**Query (optional)**

| Param | Description |
|-------|-------------|
| `page` | default `1` |
| `limit` | default `20`, max `100` |
| `status` | `PENDING`, `CONFIRMED`, or `CANCELLED` |
| `userId` | filter to a specific customer (UUID) |

**200** — `{ data: [...], meta: { total, page, limit, totalPages } }`  
Each order includes `user: { id, name, email }` and a summary `items` array (name, quantity, unitPrice).

---

### `GET /admin/orders/:id`

Any order by id (not restricted to a single user).

**200** — order with `user: { id, name, email }` and `items: [{ itemId, name, quantity, unitPrice }]`  
**404** — not found

---

### `PATCH /admin/orders/:id/status`

**Body**

```json
{ "status": "CONFIRMED" }
```

`status` must be a valid `OrderStatus`. **Allowed transitions:**

| From | To |
|------|-----|
| `PENDING` | `CONFIRMED` or `CANCELLED` |
| `CONFIRMED` | `CANCELLED` or `PENDING` (backward — restocks) |
| `CANCELLED` | *(none — terminal)* |

- **`PENDING` → `CONFIRMED`**: decrements inventory for each line. **409** with `itemId` if stock is insufficient.
- **`PENDING` → `CANCELLED`**: no inventory change.
- **`CONFIRMED` → `CANCELLED`**: **returns stock** to inventory (increments `quantity` per line).
- **`CONFIRMED` → `PENDING`**: same restock as cancel (inventory returned; order queued again).

**400** — illegal transition or same status as current  
**200** — full order object (same shape as `GET /admin/orders/:id`)

---

## Catalogue (public)

No `Authorization` header required. Anyone can browse available products.

### `GET /items`

Available catalogue: `isAvailable === true` and `(inventory.quantity - inventory.reservedQty) > 0`.

Does **not** expose raw stock fields—only a computed **`availableStock`** per item.

**Query** — same pagination as admin list (`page`, `limit`).

**200** — `{ data: [...], meta: { total, page, limit, totalPages } }`

---

### `GET /items/:id`

Single item if available and in stock; includes **`availableStock`**.

**200** — item object  
**404** — not found or not sellable

---

## Orders

Requires **USER** only (admins browsing as admin should use a shopper account for orders).

### `POST /orders`

**Body**

```json
{
  "items": [
    { "itemId": "<uuid>", "quantity": 2 }
  ]
}
```

Rules: at least one line; **no duplicate `itemId`** in the array; quantities ≥ 1.

Flow: validates items exist and are available; in a **transaction**, decrements inventory per line, then creates the order as **`CONFIRMED`** with `unitPrice` snapshots.

**201**

```json
{
  "order": {
    "id": "...",
    "status": "CONFIRMED",
    "totalAmount": 12.34,
    "createdAt": "...",
    "items": [
      { "name": "...", "quantity": 2, "unitPrice": 1.99 }
    ]
  }
}
```

**404** — `{ error: "One or more items not found" }`  
**409** — insufficient stock (includes `itemId`)

---

### `GET /orders`

Current user’s orders only.

**Query**

| Param | Default |
|-------|---------|
| page | 1 |
| limit | 20 |

**200** — `{ data: [...], meta: { total, page, limit, totalPages } }`  
Each order summary includes line items with names and prices.

---

### `GET /orders/:id`

Order detail for **your** `userId` only.

**200** — full order with items  
**404** — missing or not owned by you (same message)

---

## Demo accounts (after seed)

Run `npm run db:seed` after migrations.

| Email | Password | Role |
|-------|----------|------|
| admin@grocery.demo | DemoPass123 | ADMIN |
| shopper@grocery.demo | DemoPass123 | USER |

Use the admin token for `/admin/*` and the shopper token for `/orders` (and any other protected routes). The catalogue `GET /items` and `GET /items/:id` are public.
