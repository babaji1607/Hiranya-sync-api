import { Router } from 'express';
import { getSalesInvoice, getSalesInvoices, confirmInvoice } from '../controllers/sales_invoice.controller.js';
import { validateResource } from '../../../utils/validation.js';
import { getSalesInvoiceParamsSchema } from '../schemas/sales_invoice.schema.js';

const router = Router();

/**
 * HTTP Adapter: Routes
 * 
 * This defines the REST endpoints and binds them to the shared validation schemas
 * and controller adapters.
 */
router.get('/', getSalesInvoices);

router.get(
  '/:id', 
  validateResource(getSalesInvoiceParamsSchema), 
  getSalesInvoice
);

router.post(
  '/:id/confirm',
  validateResource(getSalesInvoiceParamsSchema),
  confirmInvoice
);

export default router;
