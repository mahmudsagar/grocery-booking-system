import express from 'express';
import { authRouter } from './modules/auth/auth.routes';
import { adminItemsRouter } from './modules/items/items.routes';
import { inventoryRouter } from './modules/inventory/inventory.routes';
import { userItemsRouter } from './modules/items/user-items.routes';
import { adminOrdersRouter } from './modules/orders/admin-orders.routes';
import { ordersRouter } from './modules/orders/orders.routes';
import { errorHandler } from './middleware/errorHandler';

const app = express();
app.use(express.json());

app.use('/api/v1/auth', authRouter);
app.use('/api/v1/admin/items', adminItemsRouter);
app.use('/api/v1/admin/inventory', inventoryRouter);
app.use('/api/v1/admin/orders', adminOrdersRouter);
app.use('/api/v1/items', userItemsRouter);
app.use('/api/v1/orders', ordersRouter);

app.use(errorHandler);

export { app };
