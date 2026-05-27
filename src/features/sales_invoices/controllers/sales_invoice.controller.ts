import { logger } from './../../../utils/logger.js';
import type { Request, Response } from 'express';
import { salesInvoiceService } from '../services/sales_invoice.service.js';
import { HTTP_STATUS } from '../../../utils/statusCodes.js';
import { asyncHandler } from '../../../middleware/asyncHandler.js';

/**
 * HTTP Adapter: Controller
 * 
 * This layer is ONLY responsible for:
 * 1. Extracting data from the HTTP Request (req.params, req.body)
 * 2. Calling the Application Service
 * 3. Formatting the HTTP Response (res.json, res.status)
 */
export const getSalesInvoice = asyncHandler(async (req: Request, res: Response) => {
  // 1. Extract params
  const { id } = req.params;
  
  // 2. Call the core service (same function an AI tool or CLI would use)
  const invoice = await salesInvoiceService.getInvoiceById(id as string);

  // 3. Format response
  res.status(HTTP_STATUS.OK).json({
    success: true,
    data: invoice
  });
});

/**
 * HTTP Adapter: List Controller
 */
export const getSalesInvoices = asyncHandler(async (req: Request, res: Response) => {
  logger.info("Controller: getSalesInvoices hit");
  const invoices = await salesInvoiceService.getAllInvoices();
  logger.info({ count: invoices.length }, "Controller: getSalesInvoices success");

  res.status(HTTP_STATUS.OK).json({
    success: true,
    data: invoices
  });
});

/**
 * HTTP Adapter: Confirm Invoice Controller
 */
export const confirmInvoice = asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;
  const result = await salesInvoiceService.confirmInvoice(id as string);
  res.status(HTTP_STATUS.OK).json({
    success: true,
    data: result
  });
});
