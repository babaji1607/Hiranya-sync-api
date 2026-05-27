import { db } from '../../../db/index.js';
import { payments } from '../../../db/schema/schema.js';
import { eq } from 'drizzle-orm';
import { BaseError } from '../../../utils/baseError.js';
import { HTTP_STATUS } from '../../../utils/statusCodes.js';
import { logger } from '../../../utils/logger.js';

export class PaymentService {
  /**
   * Get a single payment by ID
   */
  public async getPaymentById(id: string) {
    logger.debug({ paymentId: id }, "PaymentService.getPaymentById called");

    const rows = await db
      .select()
      .from(payments)
      .where(eq(payments.id, id))
      .limit(1);

    const payment = rows[0];
    if (!payment) {
      throw new BaseError(`Payment with ID ${id} not found`, HTTP_STATUS.NOT_FOUND);
    }

    return payment;
  }

  /**
   * Get all payments
   */
  public async getAllPayments(limit: number = 100, offset: number = 0) {
    logger.debug({ limit, offset }, "PaymentService.getAllPayments called");
    return await db
      .select()
      .from(payments)
      .limit(limit)
      .offset(offset);
  }

  /**
   * Get payments for a specific sales invoice
   */
  public async getPaymentsByInvoiceId(invoiceId: string) {
    logger.debug({ invoiceId }, "PaymentService.getPaymentsByInvoiceId called");
    return await db
      .select()
      .from(payments)
      .where(eq(payments.salesInvoiceId, invoiceId));
  }
}

export const paymentService = new PaymentService();
