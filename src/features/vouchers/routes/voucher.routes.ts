import { Router } from 'express';
import * as VoucherController from '../controllers/voucher.controller.js';
import { validateResource } from '../../../utils/validation.js';
import { getVoucherParamsSchema, getBookQuerySchema, createVoucherSchema } from '../schemas/vouchers.schema.js';

const router = Router();

// RESTful pattern aligned with Swagger
router.get('/', VoucherController.getAllVouchers);
router.get('/receipts', VoucherController.getReceipts);
router.post('/receipts', validateResource(createVoucherSchema), VoucherController.createReceiptVoucher);
router.post('/payments', validateResource(createVoucherSchema), VoucherController.createPaymentVoucher);
router.get('/cashbook', validateResource(getBookQuerySchema), VoucherController.getCashbook);
router.get('/goldbook', validateResource(getBookQuerySchema), VoucherController.getGoldbook);
router.get('/silverbook', validateResource(getBookQuerySchema), VoucherController.getSilverbook);
router.get('/:id', validateResource(getVoucherParamsSchema), VoucherController.getVoucherById);
router.delete('/:id', validateResource(getVoucherParamsSchema), VoucherController.cancelVoucher);

export default router;

