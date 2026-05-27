import type { Request, Response } from 'express';
import { asyncHandler } from '../../../middleware/asyncHandler.js';
import { accountsService } from '../services/accounts.service.js';
import { HTTP_STATUS } from '../../../utils/statusCodes.js';

export const getAllGroups = asyncHandler(async (req: Request, res: Response) => {
  const groups = await accountsService.getAllGroups();
  res.status(HTTP_STATUS.OK).json({ success: true, data: groups });
});

export const getAllLedgers = asyncHandler(async (req: Request, res: Response) => {
  const ledgers = await accountsService.getAllLedgers();
  res.status(HTTP_STATUS.OK).json({ success: true, data: ledgers });
});

export const getLedgerById = asyncHandler(async (req: Request, res: Response) => {
  const ledger = await accountsService.getLedgerById(req.params.id as string);
  res.status(HTTP_STATUS.OK).json({ success: true, data: ledger });
});

export const getAccountLedger = asyncHandler(async (req: Request, res: Response) => {
  const { dateFrom, dateTo } = req.query as { dateFrom?: string; dateTo?: string };
  const entries = await accountsService.getAccountLedger(req.params.id as string, dateFrom, dateTo);
  res.status(HTTP_STATUS.OK).json({ success: true, data: entries });
});

export const createAccount = asyncHandler(async (req: Request, res: Response) => {
  const account = await accountsService.createLedger(req.body);
  res.status(HTTP_STATUS.CREATED).json({ success: true, data: account });
});

export const updateAccount = asyncHandler(async (req: Request, res: Response) => {
  const account = await accountsService.updateLedger(req.params.id as string, req.body);
  res.status(HTTP_STATUS.OK).json({ success: true, data: account });
});

export const deleteAccount = asyncHandler(async (req: Request, res: Response) => {
  const result = await accountsService.softDeleteLedger(req.params.id as string);
  res.status(HTTP_STATUS.OK).json({ success: true, data: result });
});

