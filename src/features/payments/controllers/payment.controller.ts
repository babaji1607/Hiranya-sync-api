import type { Request, Response } from 'express';
import { asyncHandler } from '../../../middleware/asyncHandler.js';
import { paymentService } from '../services/payment.service.js';
import { HTTP_STATUS } from '../../../utils/statusCodes.js';

export const getPaymentById = asyncHandler(async (req: Request, res: Response) => {
  const payment = await paymentService.getPaymentById(req.params.id as string);
  res.status(HTTP_STATUS.OK).json({ success: true, data: payment });
});

export const getPaymentsByInvoiceId = asyncHandler(async (req: Request, res: Response) => {
  const payments = await paymentService.getPaymentsByInvoiceId(req.params.invoiceId as string);
  res.status(HTTP_STATUS.OK).json({ success: true, data: payments });
});

export const getAllPayments = asyncHandler(async (req: Request, res: Response) => {
  const payments = await paymentService.getAllPayments();
  res.status(HTTP_STATUS.OK).json({ success: true, data: payments });
});
