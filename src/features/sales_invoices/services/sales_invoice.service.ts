import { db } from '../../../db/index.js';
import { salesInvoices, salesInvoiceItems, purchaseVoucherItems, openingStockRows, ledgers, voucherTypes, payments } from '../../../db/schema/schema.js';
import { eq, sql, or } from 'drizzle-orm';
import { BaseError } from '../../../utils/baseError.js';
import { HTTP_STATUS } from '../../../utils/statusCodes.js';
import { logger } from '../../../utils/logger.js';
import { postingService } from '../../accounts/services/posting.service.js';
import { voucherService } from '../../vouchers/services/voucher.service.js';

export class SalesInvoiceService {
  /**
   * Core Reusable Function: Read a Bill (Sales Invoice)
   */
  public async getInvoiceById(id: string) {
    logger.debug({ invoiceId: id }, "SalesInvoiceService.getInvoiceById called");

    const invoiceRows = await db
      .select()
      .from(salesInvoices)
      .where(eq(salesInvoices.id, id))
      .limit(1);
    
    const invoice = invoiceRows[0];

    if (!invoice) {
      throw new BaseError(`Sales invoice with ID ${id} not found`, HTTP_STATUS.NOT_FOUND);
    }

    const items = await db
      .select()
      .from(salesInvoiceItems)
      .where(eq(salesInvoiceItems.salesInvoiceId, id));

    return {
      ...invoice,
      items,
    };
  }

  /**
   * Finalize a sales invoice, update stock, and post accounting entries.
   */
  public async confirmInvoice(id: string) {
    logger.info({ invoiceId: id }, "SalesInvoiceService.confirmInvoice starting");

    return await db.transaction(async (tx: any) => {
      // 1. Get Invoice and validate
      const invoice = await this.getInvoiceById(id);
      if (invoice.status === 'confirmed') {
        throw new BaseError("Invoice is already confirmed.", HTTP_STATUS.BAD_REQUEST);
      }

      // 2. Update status to confirmed
      await tx
        .update(salesInvoices)
        .set({ status: 'confirmed', updatedAt: new Date().toISOString() })
        .where(eq(salesInvoices.id, id));

      // 3. Mark inventory items as sold
      for (const item of invoice.items) {
        if (item.tagId) {
          if (item.tagSource === 'PURCHASE') {
             await tx.update(purchaseVoucherItems).set({ isSold: true }).where(eq(purchaseVoucherItems.id, item.tagId));
          } else if (item.tagSource === 'OPENING') {
             await tx.update(openingStockRows).set({ isSold: true }).where(eq(openingStockRows.id, item.tagId));
          }
        }
      }

      // 4. Auto-Post Journal Entry
      // 4a. Find Sales Ledger and GST Ledger
      const salesLedgerRows = await tx.select().from(ledgers).where(or(eq(ledgers.name, 'Sales'), eq(ledgers.name, 'Sales Account'))).limit(1);
      const gstLedgerRows = await tx.select().from(ledgers).where(or(eq(ledgers.name, 'GST'), eq(ledgers.name, 'GST Output'))).limit(1);
      
      const salesLedgerId = salesLedgerRows[0]?.id;
      const gstLedgerId = gstLedgerRows[0]?.id;

      if (!salesLedgerId) {
        throw new BaseError("Sales ledger not found. Please ensure a ledger named 'Sales' exists.", HTTP_STATUS.INTERNAL_SERVER_ERROR);
      }

      const entries = [
        {
          ledgerId: invoice.partyLedgerId!, // Customer
          debit: invoice.totalAmount,
          credit: 0,
        },
        {
          ledgerId: salesLedgerId,
          debit: 0,
          credit: invoice.taxableAmount,
        }
      ];

      if (invoice.gstAmount > 0) {
        if (!gstLedgerId) {
            throw new BaseError("GST ledger not found. Please ensure a ledger named 'GST' exists.", HTTP_STATUS.INTERNAL_SERVER_ERROR);
        }
        entries.push({
          ledgerId: gstLedgerId,
          debit: 0,
          credit: invoice.gstAmount,
        });
      }

      // 4b. Find/Create Voucher Type for SALES
      const vtRows = await tx.select().from(voucherTypes).where(eq(voucherTypes.code, 'SALES')).limit(1);
      const vt = vtRows[0] || (await tx.select().from(voucherTypes).where(eq(voucherTypes.code, 'JOURNAL')).limit(1))[0];

      await postingService.postVoucher(tx, {
        date: invoice.date,
        narration: invoice.narration || `Sales Invoice ${invoice.voucherNumber}`,
        voucherTypeId: vt.id,
        voucherNumber: invoice.voucherNumber,
        billId: invoice.id,
        billType: 'SALE',
        entries
      });

      // 5. Auto-Post Receipt Voucher if payments were made
      if (invoice.amountReceived > 0) {
        const invoicePayments = await tx.select().from(payments).where(eq(payments.salesInvoiceId, id));
        
        for (const payment of invoicePayments) {
            await voucherService.createReceiptVoucher({
                date: payment.paymentDate,
                partyLedgerId: invoice.partyLedgerId,
                amount: payment.amount,
                narration: `Receipt against Bill ${invoice.voucherNumber} (${payment.mode})`,
                billId: invoice.id,
                billType: 'SALE',
            }, tx);
        }
      }

      logger.info({ invoiceId: id }, "SalesInvoiceService.confirmInvoice success");
      return { id, status: 'confirmed' };
    });
  }

  /**
   * Fetch all sales invoices (List view)
   */
  public async getAllInvoices() {
    logger.debug("SalesInvoiceService.getAllInvoices called");
    return await db.select().from(salesInvoices);
  }

  // Example of another core function
  public async createInvoice(input: any) {
     // validation
     // business logic
     // db logic
     // return invoice
     return {};
  }
}

// Export a singleton instance
export const salesInvoiceService = new SalesInvoiceService();
