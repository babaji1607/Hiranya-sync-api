import { Router } from 'express';
import * as PaymentController from '../controllers/payment.controller.js';
import { validateResource } from '../../../utils/validation.js';
import { getPaymentParamsSchema, getPaymentsByInvoiceSchema } from '../schemas/payments.schema.js';

const router = Router();

router.get('/', PaymentController.getAllPayments);
router.get('/:id', validateResource(getPaymentParamsSchema), PaymentController.getPaymentById);
router.get('/invoice/:invoiceId', validateResource(getPaymentsByInvoiceSchema), PaymentController.getPaymentsByInvoiceId);

export default router;
