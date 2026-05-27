import type { Request, Response } from 'express';
import { asyncHandler } from '../../../middleware/asyncHandler.js';
import { voucherService } from '../services/voucher.service.js';
import { HTTP_STATUS } from '../../../utils/statusCodes.js';

export const getAllVouchers = asyncHandler(async (req: Request, res: Response) => {
  const vouchers = await voucherService.getAllVouchers();
  res.status(HTTP_STATUS.OK).json({ success: true, data: vouchers });
});

export const getVoucherById = asyncHandler(async (req: Request, res: Response) => {
  const voucher = await voucherService.getVoucherById(req.params.id as string);
  res.status(HTTP_STATUS.OK).json({ success: true, data: voucher });
});

export const getReceipts = asyncHandler(async (req: Request, res: Response) => {
  const receipts = await voucherService.getReceipts();
  res.status(HTTP_STATUS.OK).json({ success: true, data: receipts });
});

export const getCashbook = asyncHandler(async (req: Request, res: Response) => {
  const { dateFrom, dateTo } = req.query as { dateFrom?: string; dateTo?: string };
  const entries = await voucherService.getCashbook(dateFrom, dateTo);
  res.status(HTTP_STATUS.OK).json({ success: true, data: entries });
});

export const getGoldbook = asyncHandler(async (req: Request, res: Response) => {
  const { dateFrom, dateTo } = req.query as { dateFrom?: string; dateTo?: string };
  const entries = await voucherService.getGoldbook(dateFrom, dateTo);
  res.status(HTTP_STATUS.OK).json({ success: true, data: entries });
});

export const getSilverbook = asyncHandler(async (req: Request, res: Response) => {
  const { dateFrom, dateTo } = req.query as { dateFrom?: string; dateTo?: string };
  const entries = await voucherService.getSilverbook(dateFrom, dateTo);
  res.status(HTTP_STATUS.OK).json({ success: true, data: entries });
});

export const createReceiptVoucher = asyncHandler(async (req: Request, res: Response) => {
  const voucher = await voucherService.createReceiptVoucher(req.body);
  res.status(HTTP_STATUS.CREATED).json({ success: true, data: voucher });
});

export const createPaymentVoucher = asyncHandler(async (req: Request, res: Response) => {
  const voucher = await voucherService.createPaymentVoucher(req.body);
  res.status(HTTP_STATUS.CREATED).json({ success: true, data: voucher });
});

export const cancelVoucher = asyncHandler(async (req: Request, res: Response) => {
  const result = await voucherService.cancelVoucher(req.params.id as string);
  res.status(HTTP_STATUS.OK).json({ success: true, data: result });
});

