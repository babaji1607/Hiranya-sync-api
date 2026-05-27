import { Router } from 'express';
import * as InventoryController from '../controllers/inventory.controller.js';
import { validateResource } from '../../../utils/validation.js';
import { getTagParamsSchema } from '../schemas/inventory.schema.js';

const router = Router();

router.get('/stock/available', InventoryController.getAvailableStock);
router.get('/items/summary', InventoryController.getItemsSummary);
router.get('/tags/:id', validateResource(getTagParamsSchema), InventoryController.getTagDetails);

export default router;
