import { Router } from 'express';
import * as controller from './items.controller';

export const userItemsRouter = Router();

userItemsRouter.get('/', controller.listCatalogItems);
userItemsRouter.get('/:id', controller.getCatalogItem);
