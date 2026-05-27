import type { Request, Response } from 'express';
import { asyncHandler } from '../../../middleware/asyncHandler.js';
import { inventoryService } from '../services/inventory.service.js';
import { HTTP_STATUS } from '../../../utils/statusCodes.js';

export const getAvailableStock = asyncHandler(async (req: Request, res: Response) => {
  const stock = await inventoryService.getAvailableStock();
  res.status(HTTP_STATUS.OK).json({ success: true, data: stock });
});

export const getItemsSummary = asyncHandler(async (req: Request, res: Response) => {
  const summary = await inventoryService.getItemsSummary();
  res.status(HTTP_STATUS.OK).json({ success: true, data: summary });
});

export const getTagDetails = asyncHandler(async (req: Request, res: Response) => {
  const tag = await inventoryService.getTagDetails(req.params.id as string);
  res.status(HTTP_STATUS.OK).json({ success: true, data: tag });
});
